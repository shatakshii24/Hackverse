"use client";

import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { CITY_DATA } from "./cityData";

const LocationContext = createContext<any>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [selectedCity, setSelectedCity] = useState("mumbai");
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [liveAmbient, setLiveAmbient] = useState<number | null>(null);

  useEffect(() => {
    const city = CITY_DATA[selectedCity];
    if (city && city.lat && city.lon) {
      setLiveAmbient(null); // Reset while fetching

      // 1. Open-Meteo (primary) — CORS-safe, free, fast
      const omUrl = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m&timezone=auto`;

      fetch(omUrl)
        .then((res) => res.json())
        .then(async (data) => {
          const omTemp: number | null = data?.current?.temperature_2m ?? null;

          // 2. CPCB cross-check (secondary, server-side) — silent fallback
          let finalTemp = omTemp;
          try {
            const cpcbRes = await fetch(`/api/cpcb?city=${selectedCity}`);
            if (cpcbRes.ok) {
              const cpcbData = await cpcbRes.json();
              const cpcbTemp: number | null = cpcbData?.ambientTemp ?? null;
              // Only use CPCB if reading is plausible (within ±5°C of Open-Meteo)
              if (
                cpcbTemp !== null &&
                omTemp !== null &&
                Math.abs(cpcbTemp - omTemp) <= 5
              ) {
                // Blend: 60% Open-Meteo (more reliable grid) + 40% CPCB (station point)
                finalTemp = parseFloat((omTemp * 0.6 + cpcbTemp * 0.4).toFixed(1));
              } else if (cpcbTemp !== null && omTemp === null) {
                finalTemp = cpcbTemp;
              }
            }
          } catch {
            // CPCB unavailable — stick with Open-Meteo only
          }

          if (finalTemp !== null) {
            setLiveAmbient(finalTemp);
          }
        })
        .catch((err) => console.error("Failed to fetch live weather", err));
    }
  }, [selectedCity]);

  const dynamicCityData = useMemo(() => {
    const base = CITY_DATA[selectedCity];
    if (!base) return null;
    
    const currentAmbient = liveAmbient !== null ? liveAmbient : base.ambient;
    const delta = currentAmbient - base.ambient;
    
    return {
      ...base,
      ambient: currentAmbient,
      hotspots: base.hotspots.map((h: any) => ({
        ...h,
        peak: Math.round((h.peak + delta) * 10) / 10
      }))
    };
  }, [selectedCity, liveAmbient]);

  const activeHotspot = useMemo(() => {
    if (!dynamicCityData) return null;
    return (
      dynamicCityData.hotspots.find((h: any) => h.id === selectedHotspotId) ||
      dynamicCityData.hotspots.reduce((best: any, h: any) => (h.peak > best.peak ? h : best), dynamicCityData.hotspots[0])
    );
  }, [dynamicCityData, selectedHotspotId]);

  function selectCity(cityKey: string) {
    setSelectedCity(cityKey);
    setSelectedHotspotId(null); // reset to that city's peak hotspot
  }

  const value = {
    selectedCity,
    setSelectedCity: selectCity,
    selectedHotspotId,
    setSelectedHotspotId,
    activeHotspot,
    cityData: dynamicCityData,
  };

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used inside a LocationProvider");
  return ctx;
}
