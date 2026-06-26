"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  TreeDeciduous,
  Home,
  Sun,
  Droplet,
  ArrowDown,
  Thermometer,
  MapPin,
  ChevronDown,
  Trees,
  Car,
  IndianRupee,
  Sparkles,
  RefreshCcw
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
  purple: "#8B5CF6", // for AI accents
  purpleLight: "var(--accent-subtle, #F3E8FF)", // reuse subtle accent background for dark mode compatibility
};

const ROWS = 9;
const COLS = 11;

// ---------- Logic ----------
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



// Read-only progress bar for AI parameters
function AIParamBar({ icon: Icon, label, value, unit = "%" }: any) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="flex justify-between text-sm mb-1.5">
        <span className="flex items-center gap-2" style={{ color: c.text }}>
          <Icon size={14} style={{ color: c.purple }} />
          {label}
        </span>
        <span className="font-mono text-xs font-medium" style={{ color: c.purple }}>
          {value}{unit}
        </span>
      </div>
      <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: c.border }}>
        <div 
          className="h-full rounded-full transition-all duration-1000 ease-out" 
          style={{ width: `${value}%`, background: c.purple }} 
        />
      </div>
    </div>
  );
}

export default function AIAdvisor() {
  const { cityData, activeHotspot, selectedHotspotId, setSelectedHotspotId } = useLocation();

  const [isGenerating, setIsGenerating] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [rationale, setRationale] = useState("");

  const [params, setParams] = useState({
    treeCanopy: 0,
    greenRoof: 0,
    coolRoof: 0,
    albedo: 0,
    waterBody: 0,
    trafficReduction: 0,
  });

  const ambient = cityData.ambient;
  const beforePeak = activeHotspot.peak;
  
  const estimatedDelta = useMemo(() => computeDeltaT(params), [params]);
  const estimatedCost = useMemo(() => computeCost(params), [params]);
  
  const afterPeak = hasGenerated ? Math.round((beforePeak - estimatedDelta) * 10) / 10 : beforePeak;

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

  // Reset when hotspot changes
  useEffect(() => {
    setHasGenerated(false);
    setParams({ treeCanopy: 0, greenRoof: 0, coolRoof: 0, albedo: 0, waterBody: 0, trafficReduction: 0 });
    setRationale("");
  }, [selectedHotspotId, cityData]);

  function handleGenerate() {
    setIsGenerating(true);
    setHasGenerated(false);

    // Mock AI generation delay
    setTimeout(() => {
      let optimal: any = {};
      let text = "";

      const type = activeHotspot.type.toLowerCase();
      
      if (type === "industrial") {
        optimal = { treeCanopy: 5, greenRoof: 15, coolRoof: 85, albedo: 60, waterBody: 2, trafficReduction: 30 };
        text = `As an Industrial zone, ${activeHotspot.name} features large flat factory roofs and heavy heat-trapping machinery. The AI strongly recommends maximizing Cool Roof coverage (85%) and Albedo change (60%) because highly reflective industrial paint is extremely cost-effective at scale. Extensive Tree Canopy (5%) is generally unfeasible due to space constraints and soil toxicity, but a modest Traffic Reduction (30%) regarding heavy freight routing is advised.`;
      } else if (type === "commercial") {
        optimal = { treeCanopy: 45, greenRoof: 35, coolRoof: 40, albedo: 30, waterBody: 5, trafficReduction: 50 };
        text = `For ${activeHotspot.name}, a dense Commercial district, the AI balances aesthetic and functional cooling. It recommends a 50% Traffic Reduction (pedestrianization) which drastically cuts combustion heat. This opens up space for a 45% Tree Canopy expansion along walkways. A mixed approach of Green Roofs (35%) and Cool Roofs (40%) on office buildings provides optimal cooling per rupee spent.`;
      } else if (type === "residential") {
        optimal = { treeCanopy: 65, greenRoof: 20, coolRoof: 25, albedo: 15, waterBody: 10, trafficReduction: 20 };
        text = `In a Residential zone like ${activeHotspot.name}, the most impactful and socially beneficial intervention is aggressive urban afforestation. The AI recommends a 65% Tree Canopy coverage along streets and local parks, supplemented by small community Water Bodies (10%). Roof interventions are kept moderate (20-25%) due to the fragmented nature of residential ownership which complicates large-scale mandates.`;
      } else if (type === "landfill") {
        optimal = { treeCanopy: 10, greenRoof: 5, coolRoof: 10, albedo: 80, waterBody: 0, trafficReduction: 10 };
        text = `The ${activeHotspot.name} Landfill generates massive methane and decomposition heat. Traditional vegetation (Tree Canopy/Green Roofs) will not survive on active dumping grounds. The AI strictly recommends a massive 80% Albedo increase through capping finished sections with highly reflective, non-permeable geo-textiles, avoiding water bodies entirely to prevent toxic leachate.`;
      } else {
        optimal = { treeCanopy: 30, greenRoof: 25, coolRoof: 30, albedo: 25, waterBody: 5, trafficReduction: 25 };
        text = `The AI has generated a balanced, multi-faceted approach for ${activeHotspot.name}, distributing interventions evenly across canopy expansion, reflective surfaces, and traffic management to achieve a stable baseline temperature reduction without over-indexing on any single capital expenditure.`;
      }

      setParams(optimal);
      setRationale(text);
      setIsGenerating(false);
      setHasGenerated(true);
    }, 1800);
  }

  return (
    <div style={{ background: c.page, minHeight: "100vh", fontFamily: "Inter, sans-serif" }}>

      <main className="pt-24 pb-16 px-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-1">
          <Sparkles size={24} style={{ color: c.purple }} />
          <h1 className="text-2xl font-bold" style={{ color: c.text }}>
            AI Cooling Advisor
          </h1>
        </div>

        <div
          className="flex items-center justify-between rounded-lg px-4 py-2.5 mb-5 mt-4"
          style={{ background: c.purpleLight, border: `1px solid ${c.purple}` }}
        >
          <span className="text-sm flex items-center gap-2" style={{ color: c.purple }}>
            <MapPin size={14} />
            Analyzing <strong>{cityData.label}</strong> &middot; <strong>{activeHotspot.name}</strong> ({activeHotspot.type}) &middot; Live Ambient: <strong>{cityData.ambient}°C</strong>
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
          {/* AI Panel */}
          <div className="flex flex-col gap-4">
            <div className="rounded-xl p-5" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
              {!hasGenerated && !isGenerating ? (
                <div className="text-center py-6">
                  <div className="mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: c.purpleLight }}>
                    <Sparkles size={20} style={{ color: c.purple }} />
                  </div>
                  <p className="text-sm mb-5" style={{ color: c.textMuted }}>
                    Ready to analyze the {activeHotspot.type.toLowerCase()} layout of {activeHotspot.name}. The AI will recommend an optimal, cost-effective intervention strategy.
                  </p>
                  <button
                    onClick={handleGenerate}
                    className="w-full rounded-lg py-2.5 text-sm font-medium flex items-center justify-center gap-2 text-white hover:opacity-90 transition-opacity shadow-md"
                    style={{ background: c.purple }}
                  >
                    <Sparkles size={14} fill="currentColor" /> Generate Strategy
                  </button>
                </div>
              ) : isGenerating ? (
                <div className="text-center py-10">
                  <RefreshCcw size={28} className="mx-auto animate-spin mb-3" style={{ color: c.purple }} />
                  <p className="text-sm font-medium" style={{ color: c.purple }}>Analyzing spatial topology...</p>
                  <p className="text-xs mt-1" style={{ color: c.textMuted }}>Running cost-benefit heuristics</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-bold" style={{ color: c.text }}>
                      AI Recommended Strategy
                    </p>
                    <button onClick={handleGenerate} className="text-xs flex items-center gap-1 hover:underline" style={{ color: c.purple }}>
                      <RefreshCcw size={10} /> Regenerate
                    </button>
                  </div>
                  
                  <AIParamBar icon={Trees} label="Tree canopy coverage" value={params.treeCanopy} />
                  <AIParamBar icon={TreeDeciduous} label="Green roof coverage" value={params.greenRoof} />
                  <AIParamBar icon={Home} label="Cool roof coverage" value={params.coolRoof} />
                  <AIParamBar icon={Sun} label="Albedo change" value={params.albedo} />
                  <AIParamBar icon={Droplet} label="Added water body" value={params.waterBody} />
                  <AIParamBar icon={Car} label="Traffic reduction" value={params.trafficReduction} />
                </div>
              )}
            </div>

            {hasGenerated && (
              <div className="rounded-xl p-5" style={{ background: c.purpleLight, border: `1px solid ${c.purple}40` }}>
                <p className="text-xs font-bold mb-2 flex items-center gap-1.5" style={{ color: c.purple }}>
                  <Sparkles size={12} /> AI RATIONALE
                </p>
                <p className="text-sm leading-relaxed" style={{ color: c.text }}>
                  {rationale}
                </p>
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
                <p className="text-2xl font-bold mt-1" style={{ color: hasGenerated ? c.teal : c.textMuted }}>
                  {hasGenerated ? afterMean : "—"}°C
                </p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>
                  Peak {hasGenerated ? afterPeak : "—"}°C
                </p>
              </div>

              <div
                className="rounded-xl p-4 flex flex-col justify-between transition-colors duration-500"
                style={{ background: hasGenerated ? "#ECFDF8" : c.bg, border: `1px solid ${hasGenerated ? c.teal : c.border}` }}
              >
                <p className="text-xs flex items-center gap-1.5" style={{ color: c.textMuted }}>
                  <ArrowDown size={13} /> ESTIMATED ΔT
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: hasGenerated ? c.teal : c.textMuted }}>
                  {hasGenerated ? `−${estimatedDelta}°C` : "—"}
                </p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>
                  {hasGenerated ? "vs. baseline scenario" : "Awaiting generation"}
                </p>
              </div>

              <div
                className="rounded-xl p-4 flex flex-col justify-between transition-colors duration-500"
                style={{ background: hasGenerated ? c.purpleLight : c.bg, border: `1px solid ${hasGenerated ? c.purple : c.border}` }}
              >
                <p className="text-xs flex items-center gap-1.5" style={{ color: c.textMuted }}>
                  <IndianRupee size={13} /> ESTIMATED COST
                </p>
                <p className="text-2xl font-bold mt-1" style={{ color: hasGenerated ? c.purple : c.textMuted }}>
                  {hasGenerated ? `₹${estimatedCost} Cr` : "—"}
                </p>
                <p className="text-xs mt-0.5" style={{ color: c.textMuted }}>
                  {hasGenerated ? "Capital expenditure" : "Awaiting generation"}
                </p>
              </div>
            </div>

            {/* Mini-map preview */}
            <div className="rounded-xl p-4" style={{ background: c.bg, border: `1px solid ${c.border}` }}>
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm font-bold" style={{ color: c.text }}>Simulated zone preview</p>
                <span className="text-xs" style={{ color: c.textMuted }}>
                  {hasGenerated ? "AI Recommended State" : "Current state"}
                </span>
              </div>
              <div
                className="grid gap-0.5 rounded-lg overflow-hidden"
                style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
              >
                {(hasGenerated ? afterGrid : beforeGrid).map((row, r) =>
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
      </main>
    </div>
  );
}
