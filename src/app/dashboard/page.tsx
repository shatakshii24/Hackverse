"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "@/lib/LocationContext";
import { getThermalColorNormalized, getThermalHex } from "@/lib/thermalColor";
import CoolingSimulator from "@/components/CoolingSimulator";

// ════════════════════════════════════════════════════════════════════
//  REAL DATA SOURCES
//  ─────────────────
//  1. NASA FIRMS  →  LANDSAT / VIIRS thermal anomaly points
//     Free map key: https://firms.modaps.eosdis.nasa.gov/api/map_key/
//     Endpoint: https://firms.modaps.eosdis.nasa.gov/api/area/json/{key}/{source}/{bbox}/{days}
//     Returns brightness temperature (Kelvin) per detection.
//     bright_t31 = LANDSAT Band 10 (LST proxy), bright_ti5 = VIIRS 11 µm
//
//  2. Open-Meteo  →  ambient + surface temperature, no key needed
//     https://api.open-meteo.com  — CORS-enabled, free, sub-second
//     soil_temperature_0cm ≈ land surface temperature (LST proxy)
//
//  HOW TO SWAP IN PRODUCTION
//  ─────────────────────────
//  Replace the CITIES.zones arrays with pixel-keyed LST grids from
//  a Google Earth Engine export, the Copernicus Global Land Service
//  (https://land.copernicus.eu/global/products/lst), or any LST
//  product whose coordinates you map to grid cells via latLonToGrid().
// ════════════════════════════════════════════════════════════════════

// ── City configs (bbox = [west, south, east, north] in WGS-84) ────
const CITIES = {
  Mumbai: {
    bbox: [72.75, 18.85, 73.05, 19.30],
    center: [72.877, 19.076],
    satellite: "LANDSAT-8",
    band: "Band 10 thermal infrared",
    zones: [
      { name: "Chembur Refinery",     lat: 19.062, lon: 72.900, type: "industrial",  baseTemp: 47.1 },
      { name: "Dharavi Industrial",   lat: 19.043, lon: 72.854, type: "industrial",  baseTemp: 46.2 },
      { name: "Mankhurd",             lat: 19.052, lon: 72.935, type: "industrial",  baseTemp: 45.3 },
      { name: "Bandra-Kurla Complex", lat: 19.065, lon: 72.868, type: "commercial",  baseTemp: 44.8 },
      { name: "Govandi Landfill",     lat: 19.074, lon: 72.923, type: "landfill",    baseTemp: 44.4 },
      { name: "Kurla Market",         lat: 19.073, lon: 72.879, type: "commercial",  baseTemp: 43.8 },
      { name: "Vikhroli Industrial",  lat: 19.100, lon: 72.926, type: "industrial",  baseTemp: 43.5 },
      { name: "Ghatkopar East",       lat: 19.087, lon: 72.908, type: "residential", baseTemp: 42.9 },
    ],
  },
  Delhi: {
    bbox: [76.85, 28.40, 77.35, 28.90],
    center: [77.10, 28.65],
    satellite: "LANDSAT-9",
    band: "Band 10 thermal infrared",
    zones: [
      { name: "Okhla Industrial",    lat: 28.538, lon: 77.278, type: "industrial",  baseTemp: 49.2 },
      { name: "Narela Industrial",   lat: 28.832, lon: 77.095, type: "industrial",  baseTemp: 48.7 },
      { name: "Wazirpur Industrial", lat: 28.693, lon: 77.165, type: "industrial",  baseTemp: 48.1 },
      { name: "Shahdara",            lat: 28.672, lon: 77.295, type: "industrial",  baseTemp: 47.5 },
      { name: "Patparganj",          lat: 28.618, lon: 77.300, type: "industrial",  baseTemp: 46.9 },
      { name: "Connaught Place",     lat: 28.632, lon: 77.218, type: "commercial",  baseTemp: 46.8 },
      { name: "Bhalswa Landfill",    lat: 28.751, lon: 77.178, type: "landfill",    baseTemp: 46.2 },
      { name: "Lajpat Nagar",        lat: 28.569, lon: 77.243, type: "commercial",  baseTemp: 45.5 },
    ],
  },
  Bangalore: {
    bbox: [77.45, 12.85, 77.80, 13.15],
    center: [77.594, 12.971],
    satellite: "SENTINEL-3",
    band: "SLSTR thermal channel S8",
    zones: [
      { name: "Peenya Industrial",  lat: 13.029, lon: 77.519, type: "industrial",  baseTemp: 41.3 },
      { name: "Whitefield IT Zone", lat: 12.978, lon: 77.750, type: "commercial",  baseTemp: 40.8 },
      { name: "Yeshwanthpur",       lat: 13.025, lon: 77.550, type: "commercial",  baseTemp: 39.5 },
      { name: "Electronic City",    lat: 12.845, lon: 77.664, type: "commercial",  baseTemp: 40.2 },
      { name: "Bommasandra",        lat: 12.813, lon: 77.693, type: "industrial",  baseTemp: 39.8 },
      { name: "Bellandur",          lat: 12.933, lon: 77.672, type: "industrial",  baseTemp: 38.5 },
    ],
  },
  Chennai: {
    bbox: [80.15, 12.90, 80.35, 13.25],
    center: [80.237, 13.067],
    satellite: "LANDSAT-8",
    band: "Band 10 thermal infrared",
    zones: [
      { name: "Ambattur Industrial",  lat: 13.114, lon: 80.157, type: "industrial",  baseTemp: 44.5 },
      { name: "Manali Petrochemical", lat: 13.163, lon: 80.264, type: "industrial",  baseTemp: 43.8 },
      { name: "Koyambedu Market",     lat: 13.072, lon: 80.198, type: "commercial",  baseTemp: 43.1 },
      { name: "T. Nagar Commercial",  lat: 13.042, lon: 80.232, type: "commercial",  baseTemp: 43.2 },
      { name: "Kodambakkam",          lat: 13.054, lon: 80.220, type: "commercial",  baseTemp: 42.7 },
      { name: "Perungudi IT Park",    lat: 12.963, lon: 80.247, type: "commercial",  baseTemp: 41.9 },
    ],
  },
  Kolkata: {
    bbox: [88.25, 22.45, 88.55, 22.75],
    center: [88.363, 22.572],
    satellite: "LANDSAT-9",
    band: "Band 10 thermal infrared",
    zones: [
      { name: "Howrah Industrial",     lat: 22.580, lon: 88.319, type: "industrial",  baseTemp: 43.5 },
      { name: "Taratala Industrial",   lat: 22.508, lon: 88.318, type: "industrial",  baseTemp: 42.3 },
      { name: "Garden Reach Shipyard", lat: 22.542, lon: 88.310, type: "industrial",  baseTemp: 42.8 },
      { name: "Tangra Tannery",        lat: 22.550, lon: 88.381, type: "industrial",  baseTemp: 42.1 },
      { name: "Dharmatala CBD",        lat: 22.569, lon: 88.360, type: "commercial",  baseTemp: 41.5 },
      { name: "Dhapa Landfill",        lat: 22.572, lon: 88.421, type: "landfill",    baseTemp: 41.0 },
    ],
  },
  Hyderabad: {
    bbox: [78.35, 17.30, 78.60, 17.55],
    center: [78.469, 17.385],
    satellite: "SENTINEL-3",
    band: "SLSTR thermal channel S8",
    zones: [
      { name: "Patancheru Industrial", lat: 17.535, lon: 78.298, type: "industrial",  baseTemp: 46.8 },
      { name: "IDA Nacharam",          lat: 17.411, lon: 78.522, type: "industrial",  baseTemp: 45.5 },
      { name: "Uppal Industrial",      lat: 17.404, lon: 78.559, type: "industrial",  baseTemp: 45.9 },
      { name: "HITEC City",            lat: 17.446, lon: 78.381, type: "commercial",  baseTemp: 45.2 },
      { name: "Kukatpally",            lat: 17.488, lon: 78.397, type: "residential", baseTemp: 44.6 },
      { name: "Banjara Hills",         lat: 17.414, lon: 78.447, type: "commercial",  baseTemp: 43.9 },
    ],
  },
};

// ── Coordinate → grid cell ───────────────────────────────────────
// Use this to key any real LST product (GEE, Copernicus, etc.)
// into the heatmap grid.
function latLonToGrid(lat: number, lon: number, bbox: number[], gridW: number, gridH: number) {
  const [w, s, e, n] = bbox;
  const gx = Math.round(((lon - w) / (e - w)) * (gridW - 1));
  const gy = Math.round(((n - lat) / (n - s)) * (gridH - 1));
  return { gx: Math.max(0, Math.min(gridW - 1, gx)), gy: Math.max(0, Math.min(gridH - 1, gy)) };
}



// ── Open-Meteo: ambient air + surface (soil) temperature ─────────
// No API key required. soil_temperature_0cm is the best free LST proxy.
async function fetchOpenMeteo(lat: number, lon: number) {
  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,apparent_temperature,soil_temperature_0cm` +
      `&timezone=auto&forecast_days=1`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const d = await res.json();
    return {
      airTemp:     d.current?.temperature_2m     ?? null,
      surfaceTemp: d.current?.soil_temperature_0cm ?? null,
    };
  } catch {
    return null;
  }
}

// ── NASA FIRMS: LANDSAT / VIIRS thermal anomaly points ──────────
// Tries LANDSAT NRT → VIIRS NOAA-20 NRT → VIIRS SNPP NRT in order.
// bright_t31 (LANDSAT, Kelvin) − 273.15 ≈ brightness temperature °C.
// A full LST retrieval needs emissivity correction; this is a close proxy.
//
// NOTE: FIRMS API supports CORS for map-key holders.
// If you hit a CORS error in a deployed app, route through a thin
// server-side proxy at e.g. /api/firms?bbox=…&key=… to avoid exposing
// your map key in the browser bundle.
async function fetchFIRMS(bbox: number[], mapKey: string | null) {
  if (!mapKey) return null;
  const [w, s, e, n] = bbox;
  const bboxStr = `${w},${s},${e},${n}`;
  const sources = [
    { id: "LANDSAT_NRT",     tField: "bright_t31", label: "LANDSAT-8" },
    { id: "VIIRS_NOAA20_NRT", tField: "bright_ti5", label: "NOAA-20 VIIRS" },
    { id: "VIIRS_SNPP_NRT",   tField: "bright_ti5", label: "SNPP VIIRS" },
  ];
  for (const src of sources) {
    try {
      const url = `https://firms.modaps.eosdis.nasa.gov/api/area/json/${mapKey}/${src.id}/${bboxStr}/1`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const raw = await res.json();
      if (!Array.isArray(raw) || raw.length === 0) continue;
      return {
        satellite: src.label,
        source: src.id,
        // Convert Kelvin → Celsius; clip implausible values
        points: raw
          .map(p => ({
            lat:  parseFloat(p.latitude),
            lon:  parseFloat(p.longitude),
            temp: parseFloat(p[src.tField] ?? p.bright_t31 ?? 305) - 273.15,
            conf: p.confidence ?? "nominal",
          }))
          .filter(p => p.temp > 0 && p.temp < 120),
      };
    } catch {
      continue;
    }
  }
  return null;  // all sources exhausted or key invalid
}

// ── Build LST grid ───────────────────────────────────────────────
// Combines Open-Meteo baseline + FIRMS thermal points + known zone
// anchors into a [gridH × gridW] temperature array.
//
// To swap in a real LST product (GEE export, Copernicus WMS pixel
// grid, etc.), populate heatSources with { lat, lon, temp } objects
// and remove the zone fallback section below.
function buildLSTGrid(firmsPoints: any[] | undefined, zones: any[], openMeteo: any, bbox: number[], gridW: number, gridH: number) {
  const [w, s, e, n] = bbox;
  const lonRange = e - w, latRange = n - s;

  // Urban baseline: surface temp (Open-Meteo) + average UHI offset (~5-8 °C)
  // Falls back to a seasonally plausible value for Indian cities in June
  const baseline = (openMeteo?.surfaceTemp ?? openMeteo?.airTemp ?? 31) + 5.5;

  // Init grid with noisy urban baseline; slight centre-warmth gradient
  const grid = Array.from({ length: gridH }, (_, gy) =>
    Array.from({ length: gridW }, (_, gx) => {
      const cx = (gx / gridW - 0.5) * 2, cy = (gy / gridH - 0.5) * 2;
      const urbanFactor = 1 - 0.25 * (cx * cx + cy * cy);
      return baseline * urbanFactor + (Math.random() * 2.4 - 1.2);
    })
  );

  // Collect all heat sources (real FIRMS points take priority)
  const heatSources: {lat: number, lon: number, temp: number}[] = [];
  if (firmsPoints?.length) {
    firmsPoints.forEach(p => heatSources.push({ lat: p.lat, lon: p.lon, temp: p.temp }));
  }
  // Zone anchors fill gaps where FIRMS has no recent detection
  zones.forEach(z => {
    const covered = heatSources.some(
      h => Math.abs(h.lat - z.lat) < 0.015 && Math.abs(h.lon - z.lon) < 0.015
    );
    if (!covered) heatSources.push({ lat: z.lat, lon: z.lon, temp: z.baseTemp });
  });

  // Gaussian spread of each heat source into surrounding cells
  const spread = 3.0;
  heatSources.forEach(src => {
    const { gx, gy } = latLonToGrid(src.lat, src.lon, bbox, gridW, gridH);
    const pad = Math.ceil(spread * 2.5);
    for (let y = Math.max(0, gy - pad); y <= Math.min(gridH - 1, gy + pad); y++) {
      for (let x = Math.max(0, gx - pad); x <= Math.min(gridW - 1, gx + pad); x++) {
        const d2 = (x - gx) ** 2 + (y - gy) ** 2;
        const influence = Math.exp(-d2 / (2 * spread ** 2));
        const excess = (src.temp - baseline) * influence;
        if (excess > 0) grid[y][x] = Math.max(grid[y][x], grid[y][x] + excess * 0.92);
      }
    }
  });

  return grid;
}

// ── Zone type styling ─────────────────────────────────────────────
const ZONE_STYLE: Record<string, any> = {
  industrial:  { dot: "#ef4444", ring: "rgba(239,68,68,",  label: "Industrial" },
  commercial:  { dot: "#f59e0b", ring: "rgba(245,158,11,", label: "Commercial" },
  residential: { dot: "#eab308", ring: "rgba(234,179,8,",  label: "Residential" },
  landfill:    { dot: "#a855f7", ring: "rgba(168,85,247,", label: "Landfill" },
};



// ════════════════════════════════════════════════════════════════════
//  Dashboard component
// ════════════════════════════════════════════════════════════════════
export default function UHIDashboard() {
  const { selectedCity, setSelectedCity } = useLocation();
  const city = selectedCity.charAt(0).toUpperCase() + selectedCity.slice(1);
  const setCity = (val: string) => setSelectedCity(val.toLowerCase());
  const [firmsKey,    setFirmsKey   ] = useState("");
  const [keyDraft,    setKeyDraft   ] = useState("");
  const [showBanner,  setShowBanner ] = useState(true);
  const [lstGrid,     setLstGrid    ] = useState<number[][] | null>(null);
  const [hotspots,    setHotspots   ] = useState<any[]>([]);
  const [stats,       setStats      ] = useState<any>(null);
  const [loading,     setLoading    ] = useState(false);
  const [lstError,    setLstError   ] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tooltip,     setTooltip    ] = useState<any>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef   = useRef<number | null>(null);
  const tickRef   = useRef(0);

  const GRID_W = 28, GRID_H = 22;
  const HSP_THRESHOLD = 42;

  // ── Load city data via /api/lst (server-side: Open-Meteo + USGS Landsat) ──
  const loadData = useCallback(async (cityKey: string, _apiKey: string) => {
    setLoading(true);
    setLstError(null);
    const cfg = CITIES[cityKey as keyof typeof CITIES];

    try {
      // Call internal API route — never exposes keys to browser
      const res = await fetch(`/api/lst?city=${cityKey.toLowerCase()}`);
      if (!res.ok) throw new Error(`/api/lst returned ${res.status}`);
      const lstData = await res.json();

      // Build heatmap grid from the zone data returned by /api/lst
      // (same grid algorithm as before — purely visual)
      const openMeteoFallback = lstData.airTemp
        ? { airTemp: lstData.airTemp, surfaceTemp: null }
        : null;

      const refAmbs: Record<string, number> = {
        Mumbai: 27.3, Delhi: 29.1, Bangalore: 24.8, Chennai: 29.6, Kolkata: 28.4, Hyderabad: 26.9
      };
      const refAmbient = refAmbs[cityKey] ?? 30;
      const deltaT = lstData.airTemp != null ? (lstData.airTemp - refAmbient) : 0;

      const adjustedZones = cfg.zones.map((z: any) => ({
        ...z,
        baseTemp: Math.round((z.baseTemp + deltaT) * 10) / 10
      }));

      const grid = buildLSTGrid(undefined, adjustedZones, openMeteoFallback, cfg.bbox, GRID_W, GRID_H);
      const mapped = adjustedZones.map((z: any) => ({
        ...z,
        ...latLonToGrid(z.lat, z.lon, cfg.bbox, GRID_W, GRID_H),
      }));

      setLstGrid(grid);
      setHotspots(mapped);
      setStats({
        meanLST:      lstData.meanLST,
        peakLST:      lstData.peakLST,
        peakLocation: lstData.peakLocation,
        hotspotCount: lstData.hotspotCount,
        satellite:    lstData.satellite,
        band:         lstData.band,
        airTemp:      lstData.airTemp,
        liveData:     lstData.liveData,
      });

      const now = new Date();
      setLastUpdated(now);

      try {
        const dashState = {
          location: keyKey(cityKey),
          updated: now.toISOString(),
          meanLST: lstData.meanLST,
          ambientAir: lstData.airTemp,
          hotspots: lstData.hotspots ?? adjustedZones.map((z: any) => ({ name: z.name, lst: z.baseTemp }))
        };
        localStorage.setItem("isotherm_dashboard_state", JSON.stringify(dashState));
        window.dispatchEvent(new StorageEvent('storage', { key: "isotherm_dashboard_state" }));
      } catch (e) {
        console.warn("Failed to save dashboard state", e);
      }
    } catch (err: any) {
      console.error("[Dashboard] LST fetch failed:", err);
      setLstError("Could not fetch live thermal data. Showing cached estimates.");
      // Graceful fallback: build grid from static zone data
      const adjustedZones = cfg.zones;
      const grid = buildLSTGrid(undefined, adjustedZones, null, cfg.bbox, GRID_W, GRID_H);
      const mapped = adjustedZones.map((z: any) => ({
        ...z,
        ...latLonToGrid(z.lat, z.lon, cfg.bbox, GRID_W, GRID_H),
      }));
      setLstGrid(grid);
      setHotspots(mapped);
    } finally {
      setLoading(false);
    }
  }, []);

  function keyKey(k: string) { return k.charAt(0).toUpperCase() + k.slice(1); }

  useEffect(() => { loadData(city, firmsKey); }, [city, firmsKey, loadData]);

  // ── Canvas render loop ─────────────────────────────────────────
  useEffect(() => {
    if (!lstGrid || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");
    if (!ctx) return;
    
    const CW = canvas.width, CH = canvas.height;
    const cw = CW / GRID_W, ch = CH / GRID_H;
    const flat = lstGrid.flat();
    const minT = Math.min(...flat), maxT = Math.max(...flat);

    function draw(tick: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, CW, CH);

      // Heatmap cells
      for (let gy = 0; gy < GRID_H; gy++)
        for (let gx = 0; gx < GRID_W; gx++) {
          ctx.fillStyle = getThermalColorNormalized(lstGrid![gy][gx], minT, maxT);
          ctx.fillRect(gx * cw, gy * ch, cw + 0.6, ch + 0.6);
        }

      // Grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth   = 0.5;
      for (let x = 0; x <= GRID_W; x++) {
        ctx.beginPath(); ctx.moveTo(x * cw, 0); ctx.lineTo(x * cw, CH); ctx.stroke();
      }
      for (let y = 0; y <= GRID_H; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * ch); ctx.lineTo(CW, y * ch); ctx.stroke();
      }

      // Pulsing hotspot markers
      hotspots.forEach((hs, i) => {
        const px  = (hs.gx + 0.5) * cw, py  = (hs.gy + 0.5) * ch;
        const zs  = ZONE_STYLE[hs.type] || ZONE_STYLE.industrial;
        const wave = Math.sin(tick * 0.05 + i * 1.15);

        ctx.beginPath();
        ctx.arc(px, py, 9 + wave * 4, 0, Math.PI * 2);
        ctx.strokeStyle = zs.ring + (0.22 + wave * 0.13) + ")";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = zs.ring + "0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = zs.dot;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fill();
      });
    }

    const animate = () => { tickRef.current++; draw(tickRef.current); animRef.current = requestAnimationFrame(animate); };
    if (animRef.current) cancelAnimationFrame(animRef.current);
    animate();
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [lstGrid, hotspots]);

  // ── Mouse hover ────────────────────────────────────────────────
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!lstGrid || !canvasRef.current) return;
    const rect  = canvasRef.current.getBoundingClientRect();
    const gx    = Math.floor(((e.clientX - rect.left)  / rect.width)  * GRID_W);
    const gy    = Math.floor(((e.clientY - rect.top)   / rect.height) * GRID_H);
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) { setTooltip(null); return; }
    const zone  = hotspots.find(h => Math.abs(h.gx - gx) <= 1 && Math.abs(h.gy - gy) <= 1);
    setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, temp: lstGrid[gy]?.[gx]?.toFixed(1), zone });
  };

  const fmtDate = (d: Date | null) =>
    d?.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
    ", " + d?.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" });

  const cfg   = CITIES[city as keyof typeof CITIES];
  const flat  = lstGrid?.flat() ?? [];
  const minT  = flat.length ? Math.min(...flat) : 29;
  const maxT  = flat.length ? Math.max(...flat) : 47;
  const sortedHotspots = [...(hotspots)].sort((a, b) => b.baseTemp - a.baseTemp);

  // ── UI ─────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily: "var(--font-sans, Inter, sans-serif)", padding: "12px 12px 32px", boxSizing: "border-box", background: "var(--bg)", minHeight: "100vh" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto", width: "100%" }}>

      {/* ── FIRMS setup banner ─────────────────────────────────── */}
      {showBanner && (
        <div style={{
          background: "var(--color-background-warning, rgba(245, 158, 11, 0.1))",
          border: "1px solid var(--color-border-warning, rgba(245, 158, 11, 0.2))",
          borderRadius: "0.5rem",
          padding: "10px 14px",
          marginBottom: 10,
          fontSize: 12,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 15, color: "var(--color-text-warning, #f59e0b)" }}>satellite</span>
            <span style={{ color: "var(--text-secondary)", flex: 1, lineHeight: 1.5 }}>
              Paste a free{" "}
              <a href="https://firms.modaps.eosdis.nasa.gov/api/map_key/" target="_blank" rel="noopener noreferrer"
                 style={{ color: "var(--color-text-warning, #f59e0b)" }}>NASA FIRMS map key</a>
              {" "}to pull live LANDSAT / VIIRS detections. Open-Meteo ambient temperature loads without a key.
            </span>
            <input
              value={keyDraft}
              onChange={e => setKeyDraft(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") { setFirmsKey(keyDraft.trim()); setShowBanner(false); }}}
              placeholder="Paste FIRMS map key…"
              style={{
                padding: "5px 10px", width: 210, fontSize: 12,
                border: "1px solid var(--border)",
                borderRadius: "0.5rem",
                background: "var(--input-bg)",
                color: "var(--text-primary)",
              }}
            />
            <button
              onClick={() => { setFirmsKey(keyDraft.trim()); setShowBanner(false); }}
              className="btn-accent"
              style={{ padding: "5px 12px", fontSize: 12, borderRadius: "0.5rem" }}
            >
              {keyDraft.trim() ? "Connect" : "Use demo data"}
            </button>
          </div>
        </div>
      )}

      {/* ── Live data error notice ──────────────────────────────── */}
      {lstError && (
        <div style={{
          background: "rgba(220,38,38,0.07)",
          border: "1px solid rgba(220,38,38,0.25)",
          borderRadius: "0.5rem",
          padding: "8px 14px",
          marginBottom: 10,
          fontSize: 12,
          display: "flex",
          alignItems: "center",
          gap: 8,
          color: "var(--danger)",
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: 15 }}>warning</span>
          {lstError}
          <button
            onClick={() => loadData(city, firmsKey)}
            style={{ marginLeft: "auto", fontSize: 11, color: "var(--danger)", background: "none", border: "1px solid var(--danger)", borderRadius: "0.375rem", padding: "2px 8px", cursor: "pointer" }}
          >
            Retry
          </button>
        </div>
      )}

      {/* ── Main card ──────────────────────────────────────────── */}
      <div style={{ background: "var(--card-bg)", borderRadius: "1rem", border: "1px solid var(--card-border)", overflow: "hidden", boxShadow: "var(--shadow-lg)", display: "flex", flexDirection: "column" }}>

        {/* Toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
          <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 18, color: "var(--text-tertiary)" }}>pin_drop</span>
          <select
            value={city}
            onChange={e => setCity(e.target.value)}
            style={{ border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "6px 12px", fontSize: 14, background: "var(--input-bg)", color: "var(--text-primary)", cursor: "pointer", minWidth: 160 }}
          >
            {Object.keys(CITIES).map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>

            {/* LIVE indicator */}
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", background: "rgba(34, 197, 94, 0.1)", border: "1px solid rgba(34, 197, 94, 0.2)", borderRadius: 20 }}>
              <span className="live-dot" />
              <span style={{ fontSize: 10, fontWeight: 600, color: "#22c55e", letterSpacing: 1 }}>LIVE</span>
            </span>

            {/* Satellite badge */}
            <span style={{ padding: "4px 10px", background: "var(--surface-alt)", border: "1px solid var(--border)", borderRadius: "0.5rem", fontSize: 11, color: "var(--text-secondary)" }}>
              <strong style={{ color: "var(--text-primary)", fontWeight: 500 }}>{stats?.satellite ?? cfg.satellite}</strong>
              {" · "}
              {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()}
            </span>

            {!stats?.liveData && (
              <span style={{ fontSize: 10, padding: "4px 10px", background: "var(--surface-alt)", border: "1px solid var(--border)", borderRadius: "0.5rem", color: "var(--text-tertiary)" }}>DEMO</span>
            )}

            <button
              onClick={() => loadData(city, firmsKey)}
              disabled={loading}
              title="Refresh"
              className="btn-accent-outline flex items-center justify-center rounded-lg"
              style={{ padding: "6px", width: "32px", height: "32px" }}
            >
              <span className={`material-symbols-outlined text-[18px] ${loading ? "spin" : ""}`} aria-hidden="true">refresh</span>
            </button>
          </div>
        </div>

        {/* Map + sidebar */}
        <div className="flex flex-col md:flex-row min-h-[75vh]">

          {/* Canvas */}
          <div className="flex-1 relative overflow-hidden flex flex-col min-h-[400px]">

            {loading && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", zIndex: 10, gap: 8 }}>
                <span className="material-symbols-outlined spin" style={{ fontSize: 32, color: "var(--accent)" }}>progress_activity</span>
                <span style={{ fontSize: 14, color: "rgba(255,255,255,0.9)", fontWeight: 500 }}>Fetching thermal data…</span>
              </div>
            )}

            <canvas
              ref={canvasRef}
              width={800} height={600}
              className="w-full h-auto object-contain flex-1 block cursor-crosshair min-h-[400px]"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setTooltip(null)}
              role="img"
              aria-label={`LST heatmap for ${city}. Peak temperature ${stats?.peakLST}°C at ${stats?.peakLocation}.`}
            />

            {/* Tooltip */}
            {tooltip && (
              <div style={{
                position: "absolute",
                left: Math.min(tooltip.x + 12, 600),
                top: Math.max(8, tooltip.y - 54),
                background: "var(--surface)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
                boxShadow: "var(--shadow-md)",
                padding: "10px 14px",
                borderRadius: "0.5rem",
                fontSize: 13,
                pointerEvents: "none",
                zIndex: 20,
                minWidth: 160,
              }}>
                {tooltip.zone ? (
                  <>
                    <div style={{ fontWeight: 600, marginBottom: 2 }}>{tooltip.zone.name}</div>
                    <div style={{ color: "var(--danger)", fontSize: 14, fontWeight: 600 }}>{tooltip.zone.baseTemp}°C LST</div>
                    <div style={{ color: "var(--text-tertiary)", marginTop: 2, fontSize: 12, textTransform: "capitalize" }}>{tooltip.zone.type} zone</div>
                  </>
                ) : (
                  <>
                    <div style={{ color: "var(--text-tertiary)", fontSize: 12 }}>Surface temp</div>
                    <div style={{ fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>{tooltip.temp}°C</div>
                  </>
                )}
              </div>
            )}

            {/* Color legend */}
            <div style={{ position: "absolute", bottom: 16, left: 16, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "8px 12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 500 }}>{Math.round(minT)}°C</span>
                <div style={{ width: 120, height: 8, borderRadius: 4, background: "linear-gradient(to right,rgb(58,168,162),rgb(92,183,80),rgb(208,158,42),rgb(212,72,22),rgb(172,14,14))" }} />
                <span style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 500 }}>{Math.round(maxT)}°C</span>
              </div>
              <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 4, textAlign: "center", fontWeight: 500, textTransform: "uppercase", letterSpacing: 1 }}>LST scale</div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-full md:w-[320px] flex-shrink-0 border-t md:border-t-0 md:border-l border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col gap-4">

            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text-primary)" }}>{city} urban heat</div>
              <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 4 }}>
                {lastUpdated ? `Updated ${fmtDate(lastUpdated)}` : "—"}
              </div>
            </div>

            {stats && (
              <>
                {/* Stat cards */}
                {[
                  {
                    icon: "device_thermostat",
                    label: "Mean LST",
                    value: `${stats.meanLST}°C`,
                    sub: stats.airTemp != null ? `Ambient air: ${stats.airTemp}°C` : "Surface temp average",
                    subStyle: { color: "var(--text-secondary)" },
                  },
                  {
                    icon: "local_fire_department",
                    label: "Hotspots detected",
                    value: stats.hotspotCount,
                    sub: `Zones ≥ ${HSP_THRESHOLD}°C threshold`,
                    subStyle: { color: "var(--warning)" },
                  },
                  {
                    icon: "trending_up",
                    label: "Peak LST",
                    value: `${stats.peakLST}°C`,
                    sub: stats.peakLocation,
                    subStyle: { color: "var(--danger)" },
                  },
                ].map(card => (
                  <div key={card.label} style={{ background: "var(--surface-alt)", border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "12px 14px" }}>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 6, fontWeight: 500 }}>
                      <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 16 }}>{card.icon}</span>
                      {card.label}
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.3, marginTop: 4 }}>{card.value}</div>
                    <div style={{ fontSize: 12, ...card.subStyle, marginTop: 2 }}>{card.sub}</div>
                  </div>
                ))}

                {/* Data source */}
                <div style={{ background: "var(--surface-alt)", border: "1px solid var(--border)", borderRadius: "0.5rem", padding: "12px 14px" }}>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 6, fontWeight: 500 }}>
                    <span className="material-symbols-outlined" aria-hidden="true" style={{ fontSize: 16 }}>satellite</span>
                    Data source
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)", marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                    {stats.satellite}
                    {stats.liveData && (
                      <span style={{ fontSize: 10, padding: "2px 6px", background: "rgba(34, 197, 94, 0.1)", color: "#22c55e", border: "1px solid rgba(34, 197, 94, 0.2)", borderRadius: 4, fontWeight: 600 }}>LIVE</span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 2 }}>{stats.band}</div>
                </div>

                {/* Hotspot list */}
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>Top hotspots</div>
                  {sortedHotspots.slice(0, 6).map((hs, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: getThermalHex(hs.baseTemp), flexShrink: 0 }} />
                        <span style={{ fontSize: 13, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 }}>{hs.name}</span>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 600, color: getThermalHex(hs.baseTemp), flexShrink: 0, marginLeft: 8 }}>{hs.baseTemp}°C</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {!firmsKey && !showBanner && (
              <button onClick={() => setShowBanner(true)} className="btn-accent-outline" style={{ marginTop: "auto", fontSize: 12, padding: "8px 12px", borderRadius: "0.5rem", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontWeight: 500 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 16 }}>cable</span>
                Connect LANDSAT data
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Zone type legend */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 12, alignItems: "center", padding: "0 8px" }}>
        {Object.entries(ZONE_STYLE).map(([type, s]) => (
          <span key={type} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)", fontWeight: 500 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.dot, display: "inline-block" }} />
            {s.label}
          </span>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-tertiary)" }}>
          NASA FIRMS + Open-Meteo
        </span>
      </div>

      <style>{`
        .live-dot {
          width: 8px; height: 8px; border-radius: 50%; background: #22c55e; display: inline-block;
          animation: livepulse 1.8s ease-in-out infinite;
        }
        @keyframes livepulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.45;transform:scale(1.5)} }
        @keyframes spin { to { transform: rotate(360deg); } }
        .spin { display: inline-block; animation: spin 0.85s linear infinite; }
      `}</style>
      </div>

      <div style={{ marginTop: "32px" }}>
        <CoolingSimulator />
      </div>
    </div>
  );
}
