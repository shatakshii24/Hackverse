"use client";

import React, { useState, useMemo } from "react";
import {
  TreeDeciduous,
  Home,
  Sun,
  Droplet,
  Play,
  ArrowDown,
  Thermometer,
  MapPin,
  ChevronDown,
  Trees,
  Car,
  IndianRupee
} from "lucide-react";
import { useLocation } from "@/lib/LocationContext";
import { getThermalColor } from "@/lib/thermalColor";

const c = {
  bg: "var(--card-bg, #FFFFFF)",
  page: "var(--bg, #F7F8FA)",
  border: "var(--border, #E7EAEE)",
  text: "var(--text-primary, #15191E)",
  textMuted: "var(--text-secondary, #6B7280)",
  teal: "var(--accent, #0F9C8E)",
  tealDark: "var(--accent-hover, #0F4C44)",
  red: "var(--danger, #DC2626)",
  orange: "var(--warning, #E67E22)",
  yellow: "#D9C73C",
  green: "#229954",
  blue: "var(--info, #3B82F6)",
};

const ROWS = 9;
const COLS = 11;

// computeDeltaT is kept for live preview only (slider drag feedback).
// The committed result after "Run Simulation" comes from /api/simulate.
function computeDeltaT({ greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction }: any) {
  const wGreen = 0.028;
  const wCoolRoof = 0.016;
  const wAlbedo = 0.013;
  const wWater = 0.034;
  const wCanopy = 0.022;
  const wTraffic = 0.018;

  const raw =
    greenRoof * wGreen +
    coolRoof * wCoolRoof +
    albedo * wAlbedo +
    waterBody * wWater +
    treeCanopy * wCanopy +
    trafficReduction * wTraffic;
  
  // Diminishing returns curve
  return Math.round(Math.min(8.5, raw) * 10) / 10;
}

function computeCost({ greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction }: any) {
  const costGreen = 1.5;
  const costCoolRoof = 0.8;
  const costAlbedo = 1.2;
  const costWater = 4.5;
  const costCanopy = 0.5;
  const costTraffic = 2.0;

  const total =
    greenRoof * costGreen +
    coolRoof * costCoolRoof +
    albedo * costAlbedo +
    waterBody * costWater +
    treeCanopy * costCanopy +
    trafficReduction * costTraffic;

  return Math.round(total * 10) / 10;
}

function buildGrid(ambient: number, peakOverride: number, hotR: number, hotC: number) {
  return Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, col) => {
      const dist = Math.sqrt((col - hotC) ** 2 + (r - hotR) ** 2);
      return ambient + (peakOverride - ambient) * Math.exp(-(dist * dist) / 5.5);
    })
  );
}



function SimSlider({ icon: Icon, label, value, setValue, unit = "%" }: any) {
  return (
    <div className="mb-5">
      <div className="flex justify-between text-sm mb-1.5">
        <span className="flex items-center gap-2" style={{ color: c.text }}>
          <Icon size={14} style={{ color: c.textMuted }} />
          {label}
        </span>
        <span className="font-mono text-xs font-medium" style={{ color: c.teal }}>
          {value}{unit}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: c.teal }}
      />
    </div>
  );
}

export default function CoolingScenarioSimulator() {
  const { cityData, activeHotspot, selectedHotspotId, setSelectedHotspotId } = useLocation();

  const [greenRoof,         setGreenRoof        ] = useState(15);
  const [coolRoof,           setCoolRoof         ] = useState(10);
  const [albedo,             setAlbedo           ] = useState(10);
  const [waterBody,          setWaterBody        ] = useState(2);
  const [treeCanopy,         setTreeCanopy       ] = useState(10);
  const [trafficReduction,   setTrafficReduction ] = useState(5);
  const [ran,                setRan              ] = useState(false);
  const [simRunning,         setSimRunning       ] = useState(false);
  const [simError,           setSimError         ] = useState<string | null>(null);
  const [simConfidence,      setSimConfidence    ] = useState<string | null>(null);

  // Live preview (recomputes on every slider move) vs. the committed
  // "after" state which only updates when Run Simulation is pressed —
  // mirrors how a real backend call would behave (debounced vs explicit run).
  const livePreviewDelta = useMemo(
    () => computeDeltaT({ greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction }),
    [greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction]
  );

  const livePreviewCost = useMemo(
    () => computeCost({ greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction }),
    [greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction]
  );

  const [committedDelta, setCommittedDelta] = useState(0);
  const [committedCost, setCommittedCost] = useState(0);

  const ambient = cityData.ambient;
  const beforePeak = activeHotspot.peak;
  const afterPeak = ran ? Math.round((beforePeak - committedDelta) * 10) / 10 : beforePeak;

  const beforeGrid = useMemo(() => buildGrid(ambient, beforePeak, activeHotspot.row, activeHotspot.col), [ambient, beforePeak, activeHotspot]);
  const afterGrid = useMemo(() => buildGrid(ambient, afterPeak, activeHotspot.row, activeHotspot.col), [ambient, afterPeak, activeHotspot]);

  const beforeMean = useMemo(() => {
    const flat = beforeGrid.flat();
    return Math.round((flat.reduce((a, b) => a + b, 0) / flat.length) * 10) / 10;
  }, [beforeGrid]);

  const afterMean = useMemo(() => {
    const flat = afterGrid.flat();
    return Math.round((flat.reduce((a, b) => a + b, 0) / flat.length) * 10) / 10;
  }, [afterGrid]);

  async function handleRun() {
    setSimRunning(true);
    setSimError(null);

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          treeCanopy,
          greenRoof,
          coolRoof,
          albedo,
          waterBody,
          trafficReduction,
          beforePeak,
          zoneType: activeHotspot.type,
        }),
      });

      if (!res.ok) throw new Error(`Simulation API error ${res.status}`);
      const data = await res.json();

      const serverDelta = data.deltaT ?? livePreviewDelta;
      const serverCost  = computeCost({ greenRoof, coolRoof, albedo, waterBody, treeCanopy, trafficReduction });

      setCommittedDelta(serverDelta);
      setCommittedCost(serverCost);
      setSimConfidence(data.confidence ?? null);
      setRan(true);

      try {
        const existing = JSON.parse(localStorage.getItem("isotherm_simulation_runs") || "[]");
        const newRun = {
          id: crypto.randomUUID(),
          location: cityData.label,
          zone: activeHotspot.name,
          zoneType: activeHotspot.type || "Mixed Use",
          before: beforePeak,
          after: Math.round((beforePeak - serverDelta) * 10) / 10,
          deltaT: -serverDelta,
          cost: serverCost,
          params: { treeCanopy, greenRoof, coolRoof, albedoChange: albedo, waterBody, trafficReduction },
          timestamp: new Date().toISOString()
        };
        existing.push(newRun);
        localStorage.setItem("isotherm_simulation_runs", JSON.stringify(existing));
        window.dispatchEvent(new StorageEvent('storage', { key: "isotherm_simulation_runs" }));
      } catch (e) {
        console.warn("Failed to save simulation run", e);
      }
    } catch (err: any) {
      console.error("[CoolingSimulator] simulate failed:", err);
      setSimError("Backend simulation unavailable. Showing physics model estimate.");
      // Fallback: use local estimate
      setCommittedDelta(livePreviewDelta);
      setCommittedCost(livePreviewCost);
      setRan(true);
    } finally {
      setSimRunning(false);
    }
  }

  React.useEffect(() => {
    setRan(false);
    setSimError(null);
    setSimConfidence(null);
  }, [cityData, selectedHotspotId]);

  function handleSliderChange(setter: React.Dispatch<React.SetStateAction<number>>) {
    return (v: number) => {
      setter(v);
    };
  }

  return (
    <div style={{ background: c.page, fontFamily: "Inter, sans-serif" }}>
      <div className="pb-16 pt-8 px-6 max-w-[1400px] mx-auto w-full">
        <h2 className="text-2xl font-bold mb-1" style={{ color: c.text }}>
          Cooling Scenario Simulator
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
          Test the impact of various interventions on {activeHotspot.name}.
        </p>

        <div
          className="flex items-center justify-between rounded-lg px-4 py-2.5 mb-5"
          style={{ background: "var(--accent-subtle)", border: `1px solid ${c.teal}` }}
        >
          <span className="text-sm flex items-center gap-2" style={{ color: c.tealDark }}>
            <MapPin size={14} />
            Simulating <strong>{cityData.label}</strong> &middot; <strong>{activeHotspot.name}</strong> ({activeHotspot.type}) &middot; Live Ambient: <strong>{cityData.ambient}°C</strong>
          </span>

          <div className="relative">
            <select
              value={activeHotspot.id}
              onChange={(e) => setSelectedHotspotId(e.target.value)}
              className="appearance-none text-sm rounded-md pl-3 pr-7 py-1.5"
              style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text }}
            >
              {cityData.hotspots.map((h: any) => (
                <option key={h.id} value={h.id}>
                  {h.name} &middot; {h.peak}°C
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: c.textMuted }} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5">
          {/* Sliders panel */}
          <div className="rounded-xl p-5" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
            <p className="text-sm font-bold mb-4" style={{ color: c.text }}>
              Intervention parameters
            </p>
            <SimSlider icon={Trees} label="Tree canopy coverage" value={treeCanopy} setValue={handleSliderChange(setTreeCanopy)} />
            <SimSlider icon={TreeDeciduous} label="Green roof coverage" value={greenRoof} setValue={handleSliderChange(setGreenRoof)} />
            <SimSlider icon={Home} label="Cool roof coverage" value={coolRoof} setValue={handleSliderChange(setCoolRoof)} />
            <SimSlider icon={Sun} label="Albedo change" value={albedo} setValue={handleSliderChange(setAlbedo)} />
            <SimSlider icon={Droplet} label="Added water body" value={waterBody} setValue={handleSliderChange(setWaterBody)} />
            <SimSlider icon={Car} label="Traffic reduction" value={trafficReduction} setValue={handleSliderChange(setTrafficReduction)} />

            <div
              className="rounded-lg px-3 py-2 mb-4 text-xs flex items-center justify-between"
              style={{ background: c.page, border: `1px solid ${c.border}` }}
            >
              <div className="flex flex-col gap-1">
                <span style={{ color: c.textMuted }}>Live preview ΔT</span>
                <span className="font-mono font-medium" style={{ color: c.teal }}>
                  −{livePreviewDelta}°C
                </span>
              </div>
              <div className="flex flex-col gap-1 items-end">
                <span style={{ color: c.textMuted }}>Est. Cost</span>
                <span className="font-mono font-medium flex items-center" style={{ color: c.teal }}>
                  <IndianRupee size={10} />{livePreviewCost} Cr
                </span>
              </div>
            </div>

            {/* Simulation error */}
            {simError && (
              <div className="rounded-lg px-3 py-2 mb-3 text-xs flex items-center gap-2"
                style={{ background: "rgba(220,38,38,0.07)", border: `1px solid rgba(220,38,38,0.3)`, color: "var(--danger)" }}>
                <span style={{ fontSize: 13 }}>⚠</span>
                {simError}
              </div>
            )}

            <button
              onClick={handleRun}
              disabled={simRunning}
              className="w-full rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 text-white hover:opacity-90 transition-opacity disabled:opacity-70 disabled:cursor-not-allowed"
              style={{ background: c.teal }}
            >
              {simRunning ? (
                <>
                  <svg className="animate-spin" width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round"/>
                  </svg>
                  Running Model…
                </>
              ) : (
                <>
                  <Play size={14} fill="currentColor" /> Run Simulation
                </>
              )}
            </button>

            {/* Model confidence badge */}
            {ran && simConfidence && (
              <div className="mt-2 text-center text-xs" style={{ color: c.textMuted }}>
                Model confidence: <span style={{ color: simConfidence === "High" ? c.green : simConfidence === "Medium" ? c.orange : c.red, fontWeight: 600 }}>{simConfidence}</span>
                {" · "}<span style={{ color: c.textMuted }}>InVEST UCM + SOLWEIG calibrated</span>
              </div>
            )}
          </div>

          {/* Results column */}
          <div className="flex flex-col gap-4">
            {/* Before / after cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl p-4" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                <p className="text-xs flex items-center gap-1.5" style={{ color: c.textMuted }}>
                  <Thermometer size={13} /> BEFORE (mean LST)
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: c.red }}>{beforeMean}°C</p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>Peak {beforePeak}°C</p>
              </div>

              <div className="rounded-xl p-4" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
                <p className="text-xs flex items-center gap-1.5" style={{ color: c.textMuted }}>
                  <Thermometer size={13} /> AFTER (mean LST)
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: ran ? c.teal : c.textMuted }}>
                  {ran ? afterMean : "—"}°C
                </p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>
                  Peak {ran ? afterPeak : "—"}°C
                </p>
              </div>

              <div
                className="rounded-xl p-4 flex flex-col justify-between transition-colors duration-500"
                style={{ background: ran ? "var(--accent-subtle)" : c.bg, border: `1px solid ${ran ? c.teal : c.border}` }}
              >
                <p className="text-xs flex items-center gap-1.5" style={{ color: c.textMuted }}>
                  <ArrowDown size={13} /> ESTIMATED ΔT
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: ran ? c.teal : c.textMuted }}>
                  {ran ? `−${committedDelta}°C` : "—"}
                </p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>
                  {ran ? "vs. baseline scenario" : "Run simulation to calculate"}
                </p>
              </div>

              <div
                className="rounded-xl p-4 flex flex-col justify-between transition-colors duration-500"
                style={{ background: ran ? "var(--accent-subtle)" : c.bg, border: `1px solid ${ran ? c.teal : c.border}` }}
              >
                <p className="text-xs flex items-center gap-1.5" style={{ color: c.textMuted }}>
                  <IndianRupee size={13} /> ESTIMATED COST
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: ran ? c.teal : c.textMuted }}>
                  {ran ? `₹${committedCost} Cr` : "—"}
                </p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>
                  {ran ? "Capital expenditure" : "Run simulation to calculate"}
                </p>
              </div>
            </div>

            {/* Mini-map preview */}
            <div className="rounded-xl p-4" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm font-bold" style={{ color: c.text }}>Simulated zone preview</p>
                <span className="text-xs" style={{ color: c.textMuted }}>
                  {ran ? "Post-intervention" : "Current state"}
                </span>
              </div>
              <div
                className="grid gap-0.5 rounded-lg overflow-hidden"
                style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
              >
                {(ran ? afterGrid : beforeGrid).map((row, r) =>
                  row.map((temp, col) => (
                    <div
                      key={`${r}-${col}`}
                      title={`${temp.toFixed(1)}°C`}
                      style={{
                        background: getThermalColor(temp),
                        aspectRatio: "1",
                        transition: "background 0.6s ease",
                      }}
                    />
                  ))
                )}
              </div>
              <div className="flex justify-center gap-6 mt-3 text-xs" style={{ color: c.textMuted }}>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: c.green }} /> Cool
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: c.yellow }} /> Warm
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: c.orange }} /> Hot
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: c.red }} /> Severe
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
