"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet-defaulticon-compatibility";

// Simulated hotspot data
const hotspots = [
  { id: 1, pos: [40.7128, -74.0060] as [number, number], temp: 38.4, label: "Manhattan Core" },
  { id: 2, pos: [40.7306, -73.9352] as [number, number], temp: 36.2, label: "Queens Sector" },
  { id: 3, pos: [40.6782, -73.9442] as [number, number], temp: 35.8, label: "Brooklyn Heights" },
  { id: 4, pos: [40.7608, -73.9785] as [number, number], temp: 39.1, label: "Midtown West" },
  { id: 5, pos: [40.8075, -73.9626] as [number, number], temp: 34.5, label: "Morningside" },
];

function MapController({ theme }: { theme: "dark" | "light" }) {
  const map = useMap();
  
  useEffect(() => {
    // Remove the white background of the map container if any
    const container = map.getContainer();
    container.style.backgroundColor = "transparent";
  }, [map]);

  return null;
}

export default function HeatMap() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    // Sync with HTML data-theme
    const observer = new MutationObserver(() => {
      const currentTheme = document.documentElement.getAttribute("data-theme") as "dark" | "light" || "dark";
      setTheme(currentTheme);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    
    // Initial check
    const currentTheme = document.documentElement.getAttribute("data-theme") as "dark" | "light" || "dark";
    setTheme(currentTheme);

    return () => observer.disconnect();
  }, []);

  // Use CartoDB Dark Matter for dark mode, Positron for light mode
  const tileUrl = theme === "dark" 
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

  return (
    <div className="absolute inset-0 z-0">
      <MapContainer 
        center={[40.7128, -74.0060]} 
        zoom={12} 
        scrollWheelZoom={true} 
        style={{ height: "100%", width: "100%", zIndex: 0 }}
        zoomControl={false} // We have custom zoom controls in the dashboard UI
      >
        <MapController theme={theme} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url={tileUrl}
        />
        
        {hotspots.map((spot) => (
          <CircleMarker
            key={spot.id}
            center={spot.pos}
            radius={spot.temp > 38 ? 30 : 20}
            pathOptions={{ 
              color: spot.temp > 38 ? "#FF3366" : "#FFD100", // Danger vs Warning
              fillColor: spot.temp > 38 ? "#FF3366" : "#FFD100",
              fillOpacity: 0.4,
              weight: 0
            }}
          >
            <Popup className="custom-popup">
              <div className="p-1">
                <p className="text-micro uppercase font-bold text-gray-800 m-0">{spot.label}</p>
                <p className="text-small text-red-600 m-0 font-bold">{spot.temp}°C LST</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
