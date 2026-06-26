/**
 * GET /api/cpcb?city=mumbai
 *
 * Returns ambient temperature and AQI from the nearest CPCB monitoring station.
 * Used as a cross-check on the Dashboard's "Ambient air" reading from Open-Meteo.
 *
 * CPCB CCR public API: https://app.cpcbccr.com/ccr/
 *
 * Strategy:
 *   1. Query CPCB CCR endpoint for stations near the city
 *   2. Extract ambient temperature (AT parameter) from the latest hourly reading
 *   3. Return { ambientTemp, aqi, station, source }
 *   4. Graceful fallback: return null values — the calling code handles this silently
 *
 * Cache TTL: 30 minutes (CPCB updates hourly)
 */

import { NextRequest, NextResponse } from "next/server";
import { getCache, setCache } from "@/lib/apiCache";

// CPCB station IDs for nearest urban monitoring station per city
// Source: https://cpcb.nic.in/automatic-monitoring-data/
const CPCB_STATIONS: Record<string, { stationId: string; stationName: string }> = {
  mumbai:    { stationId: "1443", stationName: "Bandra, Mumbai" },
  delhi:     { stationId: "1401", stationName: "Anand Vihar, Delhi" },
  bangalore: { stationId: "1550", stationName: "Silk Board, Bangalore" },
  chennai:   { stationId: "1601", stationName: "Manali, Chennai" },
  kolkata:   { stationId: "1501", stationName: "Rabindra Sarani, Kolkata" },
  hyderabad: { stationId: "1651", stationName: "Bollaram, Hyderabad" },
};

// ---------- CPCB CCR API fetch ----------------------------------------------
async function fetchCPCBStation(stationId: string): Promise<any | null> {
  try {
    // CPCB CCR public endpoint — returns last 24h of station data
    const url = `https://app.cpcbccr.com/ccr-rest/rest/v1/getStationDataLastHour?stationId=${stationId}`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "IsothermOS/1.0 (Urban Heat Island Research)",
      },
      signal: AbortSignal.timeout(5000), // 5s timeout
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data;
  } catch {
    return null;
  }
}

function parseAmbientTemp(data: any): number | null {
  try {
    // CPCB CCR response has stationData array with parameter readings
    const readings = data?.stationData ?? data?.data ?? [];
    for (const r of readings) {
      const param = (r.parameter || r.pollutant_id || "").toLowerCase();
      if (param === "at" || param === "ambient temperature" || param === "temp") {
        const val = parseFloat(r.avg ?? r.value ?? r.concentration);
        if (!isNaN(val) && val > -10 && val < 60) return val;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function parseAQI(data: any): number | null {
  try {
    const aqi = data?.aqi ?? data?.stationData?.find((r: any) =>
      (r.parameter || "").toLowerCase() === "aqi"
    )?.avg;
    if (aqi != null) {
      const val = parseFloat(aqi);
      if (!isNaN(val) && val >= 0) return Math.round(val);
    }
    return null;
  } catch {
    return null;
  }
}

// ---------- Route handler ---------------------------------------------------
export async function GET(req: NextRequest) {
  const city = (req.nextUrl.searchParams.get("city") ?? "mumbai").toLowerCase();
  const stationInfo = CPCB_STATIONS[city];

  if (!stationInfo) {
    return NextResponse.json({ error: "Unknown city" }, { status: 400 });
  }

  const cacheKey = `cpcb:${city}`;
  const cached = getCache<any>(cacheKey);
  if (cached) return NextResponse.json({ ...cached, cached: true });

  const raw = await fetchCPCBStation(stationInfo.stationId);

  const ambientTemp = raw ? parseAmbientTemp(raw) : null;
  const aqi = raw ? parseAQI(raw) : null;

  const result = {
    ambientTemp,
    aqi,
    station: stationInfo.stationName,
    stationId: stationInfo.stationId,
    source: "CPCB CCR",
    liveData: ambientTemp !== null,
  };

  // Cache 30 min (CPCB updates hourly)
  setCache(cacheKey, result, 30 * 60);
  return NextResponse.json(result);
}
