"use client";

import React, { useState, useEffect, useRef } from "react";
import Script from "next/script";

const DASH_KEY = "isotherm_dashboard_state";
const SIM_KEY  = "isotherm_simulation_runs";

const ICONS: Record<string, any> = {
  "Tree Canopy":   { cls:"tree",      icon:"🌳" },
  "Green Roof":    { cls:"green-roof",icon:"🌿" },
  "Cool Roof":     { cls:"cool-roof", icon:"🏠" },
  "Added Water Body": { cls:"water",  icon:"💧" },
  "Albedo Change": { cls:"albedo",    icon:"☀️" },
  "Traffic Reduction": { cls:"traffic", icon:"🚦" },
  "Custom Scenario": { cls:"custom",  icon:"⚙️" }
};

const PARAM_MAPPING: Record<string, string> = {
  treeCanopy: "Tree Canopy",
  greenRoof: "Green Roof",
  coolRoof: "Cool Roof",
  albedoChange: "Albedo Change",
  waterBody: "Added Water Body",
  trafficReduction: "Traffic Reduction"
};

function tierFor(lst: number, deltaT: number){
  if (lst >= 45 || deltaT <= -2.5) return "critical";
  if (lst >= 42 || deltaT <= -1.2) return "high";
  return "moderate";
}

function fmt1(n: number){ return (Math.round(n*10)/10).toFixed(1); }

function loadState(){
  let dash = null, sims = [];
  try { dash = JSON.parse(localStorage.getItem(DASH_KEY) || "null"); } catch(e){}
  try { sims = JSON.parse(localStorage.getItem(SIM_KEY) || "[]"); } catch(e){}
  return { dash, sims };
}

function dominantIntervention(params: any){
  if (!params) return { type:"Tree Canopy" };
  const entries = [
    ["Tree Canopy", params.treeCanopy],
    ["Green Roof", params.greenRoof],
    ["Cool Roof", params.coolRoof],
    ["Albedo Change", params.albedoChange],
    ["Added Water Body", params.waterBody],
    ["Traffic Reduction", params.trafficReduction]
  ];
  entries.sort((a: any, b: any) => (b[1]||0)-(a[1]||0));
  return { type: entries[0][0] };
}

function suggestFor(lst: number){
  if (lst >= 46) return { type:"Added Water Body", zoneType:"Industrial", estDeltaT:-3.1, estCost:88 };
  if (lst >= 44) return { type:"Green Roof", zoneType:"Industrial/Mixed", estDeltaT:-2.2, estCost:64 };
  if (lst >= 42) return { type:"Tree Canopy", zoneType:"Mixed Use", estDeltaT:-1.6, estCost:38 };
  return { type:"Cool Roof", zoneType:"Residential", estDeltaT:-0.9, estCost:21 };
}

const COST_MODEL: Record<string, any> = {
  "Green Roof": {
    unit: "sqm of rooftop",
    areaPerCr: 1800,
    costPerPct: 1.5,
    items: [
      { label: "Substrate & waterproofing membrane", pct: 0.30 },
      { label: "Vegetation & soil media",             pct: 0.25 },
      { label: "Drainage & irrigation system",        pct: 0.20 },
      { label: "Structural reinforcement (if needed)",pct: 0.15 },
      { label: "Labor & installation",                pct: 0.10 }
    ],
    annualMaintenancePct: 0.06
  },
  "Cool Roof": {
    unit: "sqm of rooftop",
    areaPerCr: 4200,
    costPerPct: 0.8,
    items: [
      { label: "Reflective coating material",  pct: 0.45 },
      { label: "Surface prep & primer",         pct: 0.20 },
      { label: "Application labor",             pct: 0.25 },
      { label: "Quality testing (SRI rating)",  pct: 0.10 }
    ],
    annualMaintenancePct: 0.04
  },
  "Added Water Body": {
    unit: "sqm of water surface",
    areaPerCr: 650,
    costPerPct: 4.5,
    items: [
      { label: "Excavation & land prep",        pct: 0.25 },
      { label: "Lining & water retention",       pct: 0.30 },
      { label: "Water source / inlet piping",    pct: 0.20 },
      { label: "Landscaping & access",           pct: 0.15 },
      { label: "Labor & machinery",              pct: 0.10 }
    ],
    annualMaintenancePct: 0.08
  },
  "Tree Canopy": {
    unit: "trees planted",
    areaPerCr: 14000,
    costPerPct: 0.5,
    items: [
      { label: "Sapling procurement",           pct: 0.20 },
      { label: "Pit digging & soil prep",       pct: 0.25 },
      { label: "Planting labor",                pct: 0.25 },
      { label: "Tree guards & staking",         pct: 0.10 },
      { label: "First-year watering contract",  pct: 0.20 }
    ],
    annualMaintenancePct: 0.10
  },
  "Albedo Change": {
    unit: "sqm of surface treated",
    areaPerCr: 5000,
    costPerPct: 1.2,
    items: [
      { label: "High-albedo paint/material",    pct: 0.50 },
      { label: "Surface prep",                  pct: 0.20 },
      { label: "Application labor",             pct: 0.30 }
    ],
    annualMaintenancePct: 0.05
  },
  "Traffic Reduction": {
    unit: "linear km of corridor",
    areaPerCr: 0.8,
    costPerPct: 2.0,
    items: [
      { label: "Signal/lane reconfiguration",   pct: 0.40 },
      { label: "Signage & enforcement infra",   pct: 0.25 },
      { label: "Public transit incentive fund", pct: 0.25 },
      { label: "Monitoring & sensors",          pct: 0.10 }
    ],
    annualMaintenancePct: 0.07
  }
};

function buildCostBreakdown(type: string, totalCostCr: number){
  const model = COST_MODEL[type] || COST_MODEL["Tree Canopy"];
  const area = totalCostCr * model.areaPerCr;
  const items = model.items.map((i: any) => ({
    label: i.label,
    cost: totalCostCr * i.pct
  }));
  const annualMaintenance = totalCostCr * model.annualMaintenancePct;
  return { unit: model.unit, area, items, annualMaintenance, totalCostCr };
}

export default function RecommendationReport() {
  const [dash, setDash] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState<string>("");
  const reportRef = useRef<HTMLDivElement>(null);

  const toggleRow = (idx: number) => {
    setExpandedRows(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const refreshAll = () => {
    const { dash: loadedDash, sims } = loadState();
    setDash(loadedDash);

    const newRows: any[] = [];
    const simmedZones = new Set();

      sims.forEach((s: any) => {
        simmedZones.add(s.zone);
        newRows.push({
          type: "Custom Scenario",
          zone: s.zone,
          zoneType: s.zoneType || "—",
          deltaT: s.deltaT,
          cost: s.cost,
          lst: s.before,
          tier: tierFor(s.before, s.deltaT),
          source: "Simulated",
          timestamp: s.timestamp,
          params: s.params
        });
      });

    if (loadedDash && Array.isArray(loadedDash.hotspots)){
      loadedDash.hotspots.forEach((h: any) => {
        if (simmedZones.has(h.name)) return;
        const suggestion = suggestFor(h.lst);
        newRows.push({
          type: suggestion.type,
          zone: h.name,
          zoneType: suggestion.zoneType,
          deltaT: suggestion.estDeltaT,
          cost: suggestion.estCost,
          lst: h.lst,
          tier: tierFor(h.lst, suggestion.estDeltaT),
          source: "Suggested",
          timestamp: loadedDash.updated
        });
      });
    }

    const tierRank: Record<string, number> = { critical:0, high:1, moderate:2 };
    newRows.sort((a,b)=> tierRank[a.tier]-tierRank[b.tier] || a.deltaT-b.deltaT);
    setRows(newRows);
  };

  useEffect(() => {
    refreshAll();
    window.addEventListener('storage', refreshAll);
    window.addEventListener('focus', refreshAll);
    const interval = setInterval(refreshAll, 15000);
    return () => {
      window.removeEventListener('storage', refreshAll);
      window.removeEventListener('focus', refreshAll);
      clearInterval(interval);
    };
  }, []);

  const handleExport = async () => {
    if (!reportRef.current || !(window as any).html2canvas || !(window as any).jspdf) return;
    setExporting(true);

    try {
      const target = reportRef.current;
      const originalStyle = target.getAttribute('style') || '';
      
      target.style.setProperty('--card-bg', '#ffffff');
      target.style.setProperty('--border', '#e2e8f0');
      target.style.setProperty('--text-primary', '#0f172a');
      target.style.setProperty('--text-secondary', '#64748b');
      target.style.setProperty('--surface', '#f8fafc');
      target.style.setProperty('--accent-subtle', '#f0fdf4');
      
      const actionCols = target.querySelectorAll('.action-col') as NodeListOf<HTMLElement>;
      const carets = target.querySelectorAll('.expand-caret') as NodeListOf<HTMLElement>;
      
      const priorActionDisplays = Array.from(actionCols).map(c => c.style.display);
      const priorCaretVis = Array.from(carets).map(c => c.style.visibility);
      
      actionCols.forEach(c => c.style.display = 'none');
      carets.forEach(c => c.style.visibility = 'hidden');

      const canvas = await (window as any).html2canvas(target, { scale: 2, backgroundColor: "#ffffff" });

      target.setAttribute('style', originalStyle);
      actionCols.forEach((c, i) => c.style.display = priorActionDisplays[i]);
      carets.forEach((c, i) => c.style.visibility = priorCaretVis[i] || 'visible');

      const imgData = canvas.toDataURL('image/png');

      const { jsPDF } = (window as any).jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 36;
      const usableWidth = pageWidth - margin * 2;
      const imgProps = { w: canvas.width, h: canvas.height };
      const imgHeight = (imgProps.h * usableWidth) / imgProps.w;

      pdf.setFontSize(16);
      pdf.text("Isotherm OS — Recommendation Report", margin, 40);
      pdf.setFontSize(10);
      pdf.setTextColor(110,110,110);
      pdf.text(`Location: ${dash?.location || "—"}   |   Generated: ${new Date().toLocaleString()}`, margin, 58);

      let y = 75;
      if (imgHeight + y > pdf.internal.pageSize.getHeight() - margin){
        const maxH = pdf.internal.pageSize.getHeight() - margin - y;
        const scaledW = (imgProps.w * maxH) / imgProps.h;
        pdf.addImage(imgData, 'PNG', margin, y, Math.min(scaledW, usableWidth), Math.min(imgHeight, maxH));
      } else {
        pdf.addImage(imgData, 'PNG', margin, y, usableWidth, imgHeight);
      }

      const stamp = new Date().toISOString().slice(0,19).replace(/[:T]/g,"-");
      pdf.save(`isotherm-recommendation-report_${stamp}.pdf`);
      setLastExport(`Last exported ${new Date().toLocaleString()}`);
    } catch (err) {
      console.error(err);
    } finally {
      setExporting(false);
    }
  };

  const isStale = dash?.updated ? ((Date.now() - new Date(dash.updated).getTime()) / 60000) > 30 : true;

  const totalReduction = rows.reduce((s,r)=> s + Math.abs(r.deltaT), 0);
  const avgReduction = rows.length ? totalReduction/rows.length : 0;
  const critCount = rows.filter(r=>r.tier==="critical").length;
  const zones = new Set(rows.map(r=>r.zone));

  return (
    <div style={{ background: "var(--bg)", minHeight: "100vh", color: "var(--text-primary)" }}>
      
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js" strategy="lazyOnload" />
      <Script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" strategy="lazyOnload" />

      <main className="pt-24 pb-16 px-8 max-w-[1180px] mx-auto">
        <div className="flex justify-between items-start flex-wrap gap-3 mb-2">
          <div>
            <h1 className="text-2xl font-bold m-0">Recommendation Report</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>Ranked intervention plan, generated live from your Dashboard heat readings and Cooling Simulator runs.</p>
          </div>
        </div>

        <div 
          className={`flex items-center gap-2.5 text-[13px] px-3.5 py-2 rounded-lg my-4 border ${isStale ? "text-[var(--warning)] border-[var(--warning)]" : "text-[var(--accent-hover)] border-[var(--accent)]"}`}
          style={{ background: isStale ? "rgba(255, 237, 213, 0.1)" : "var(--accent-subtle)" }}
        >
          <span className={`w-[7px] h-[7px] rounded-full ${isStale ? "bg-[var(--warning)]" : "bg-[var(--accent)] shadow-[0_0_0_3px_rgba(15,157,110,0.2)]"}`}></span>
          <span>{(!dash || !dash.updated) ? "No live dashboard reading found yet." : (isStale ? `Last dashboard reading is ${Math.round((Date.now() - new Date(dash.updated).getTime()) / 60000)} min old — open Dashboard to refresh.` : `Live — ${dash.location || "Sector"} reading updated ${new Date(dash.updated).toLocaleString()}`)}</span>
          <button onClick={refreshAll} className="ml-auto text-[12.5px] px-2.5 py-1 rounded-md cursor-pointer border hover:opacity-80" style={{ borderColor: "var(--border)", background: "var(--card-bg)", color: "var(--text-primary)" }}>Refresh now</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="rounded-xl p-4 border" style={{ background: "var(--card-bg)", borderColor: "var(--border)" }}>
            <div className="text-xs uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Location</div>
            <div className="text-[23px] font-bold mt-1.5">{dash?.location || "—"}</div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>{dash?.meanLST!=null ? "Mean LST " + fmt1(dash.meanLST) + "°C" : "Awaiting dashboard data"}</div>
          </div>
          <div className="rounded-xl p-4 border" style={{ background: "var(--card-bg)", borderColor: "var(--border)" }}>
            <div className="text-xs uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Total Estimated Reduction</div>
            <div className="text-[23px] font-bold mt-1.5" style={{ color: "var(--accent-hover)" }}>-{fmt1(totalReduction)}°C</div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>summed across {rows.length} interventions</div>
          </div>
          <div className="rounded-xl p-4 border" style={{ background: "var(--card-bg)", borderColor: "var(--border)" }}>
            <div className="text-xs uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Zones Covered</div>
            <div className="text-[23px] font-bold mt-1.5">{zones.size}</div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>{rows.filter(r=>r.source==="Simulated").length} simulated · {rows.filter(r=>r.source==="Suggested").length} suggested</div>
          </div>
          <div className="rounded-xl p-4 border" style={{ background: "var(--card-bg)", borderColor: "var(--border)" }}>
            <div className="text-xs uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>Critical Priority Zones</div>
            <div className="text-[23px] font-bold mt-1.5" style={{ color: "var(--danger)" }}>{critCount}</div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>avg reduction {fmt1(avgReduction)}°C / zone</div>
          </div>
        </div>

        <div ref={reportRef} className="rounded-xl p-5 mb-5 border" style={{ background: "var(--card-bg)", borderColor: "var(--border)" }}>
          <h2 className="text-base font-bold m-0 mb-0.5">Ranked Interventions</h2>
          <p className="text-[13px] mb-4 m-0" style={{ color: "var(--text-secondary)" }}>Sorted by priority tier, then estimated °C reduction. Includes completed simulator runs and model-suggested actions for hotspots not yet simulated.</p>
          
          {!rows.length ? (
            <div className="text-center py-8 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>No data yet — open the Dashboard to load live hotspots, or run a scenario in the Cooling Simulator.</div>
          ) : (
            <table className="w-full border-collapse text-[13.5px]">
              <thead>
                <tr>
                  <th className="text-left font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Intervention</th>
                  <th className="text-left font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Zone</th>
                  <th className="text-left font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Priority</th>
                  <th className="text-left font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Est. Δ Temp</th>
                  <th className="text-left font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Est. Cost</th>
                  <th className="text-left font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Pre-LST</th>
                  <th className="text-right font-semibold text-[11.5px] uppercase tracking-wider p-2 border-b action-col" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const ic = ICONS[r.type] || { cls:"tree", icon:"🌳" };
                  const tierTextClasses: Record<string, string> = {
                    critical: "text-[var(--danger)]",
                    high: "text-[var(--warning)]",
                    moderate: "text-[var(--accent)]"
                  };
                  const tierBgStyles: Record<string, string> = {
                    critical: "rgba(248, 113, 113, 0.1)",
                    high: "rgba(249, 115, 22, 0.1)",
                    moderate: "rgba(34, 197, 94, 0.1)"
                  };
                  const iconBgStyles: Record<string, string> = {
                    "tree": "rgba(34, 197, 94, 0.1)", "green-roof": "rgba(34, 197, 94, 0.1)",
                    "cool-roof": "rgba(59, 130, 246, 0.1)", "water": "rgba(59, 130, 246, 0.1)",
                    "albedo": "rgba(249, 115, 22, 0.1)", "traffic": "rgba(248, 113, 113, 0.1)",
                    "custom": "rgba(168, 85, 247, 0.1)"
                  };
                  const bd = buildCostBreakdown(r.type, r.cost);
                  return (
                    <React.Fragment key={i}>
                      <tr 
                        className="last:border-0 border-b cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors main-row" 
                        style={{ borderColor: "var(--border)" }}
                        onClick={() => toggleRow(i)}
                      >
                        <td className="p-2.5 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span className="expand-caret inline-block w-3.5 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                              {expandedRows[i] ? '▾' : '▸'}
                            </span>
                            <span className="w-[30px] h-[30px] rounded-lg flex items-center justify-center text-[15px] shrink-0" style={{ background: iconBgStyles[ic.cls] || "rgba(156, 163, 175, 0.1)" }}>{ic.icon}</span>
                            <div>
                              <div>{r.type}</div>
                              <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{r.source}</span>
                            </div>
                          </div>
                        </td>
                        <td className="p-2.5 align-middle">
                          {r.zone}<br/>
                          <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{r.zoneType}</span>
                        </td>
                        <td className="p-2.5 align-middle">
                          <span className={`text-[11.5px] font-bold px-2.5 py-1 rounded-full inline-block ${tierTextClasses[r.tier]}`} style={{ background: tierBgStyles[r.tier] }}>{r.tier.toUpperCase()}</span>
                        </td>
                        <td className="p-2.5 align-middle font-bold" style={{ color: "var(--accent-hover)" }}>{fmt1(r.deltaT)}°C</td>
                        <td className="p-2.5 align-middle">₹{fmt1(r.cost)} Cr</td>
                        <td className="p-2.5 align-middle">
                          <span className="text-[11px]" style={{ color: "var(--text-secondary)" }}>{r.lst!=null ? fmt1(r.lst)+"°C" : "—"}</span>
                        </td>
                        <td className="p-2.5 align-middle text-right action-col">
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleExport(); }}
                            className="text-[11px] px-2 py-1 rounded border transition-opacity hover:opacity-70"
                            style={{ borderColor: "var(--border)", color: "var(--text-primary)", background: "var(--surface)" }}
                          >
                            ⬇ Download
                          </button>
                        </td>
                      </tr>
                      <tr 
                        className="detail-row" 
                        style={{ display: expandedRows[i] ? 'table-row' : 'none' }}
                      >
                        <td colSpan={7} className="p-0 border-b" style={{ borderColor: "var(--border)" }}>
                          <div className="p-4 border-l-[3px]" style={{ background: "var(--accent-subtle)", borderColor: "var(--accent)" }}>
                            
                            {r.source === "Simulated" && r.params ? (
                              <div className="flex flex-col gap-4">
                                <div className="text-[13px]" style={{ color: "var(--text-primary)" }}><strong>Manual Configuration Breakdown</strong></div>
                                {Object.entries(r.params).filter(([k, v]) => (v as number) > 0 && PARAM_MAPPING[k]).map(([k, pctValue], pIdx) => {
                                  const typeName = PARAM_MAPPING[k];
                                  const model = COST_MODEL[typeName];
                                  const pct = pctValue as number;
                                  const itemCostCr = pct * model.costPerPct;
                                  const bd = buildCostBreakdown(typeName, itemCostCr);
                                  return (
                                    <div key={pIdx} className="border rounded bg-[var(--card-bg)] p-3" style={{ borderColor: "var(--border)" }}>
                                      <div className="flex justify-between font-semibold mb-2 text-[13px]">
                                        <span style={{ color: "var(--accent)" }}>{typeName} ({pct}%)</span>
                                        <span>₹{fmt1(itemCostCr)} Cr</span>
                                      </div>
                                      <div className="flex justify-between flex-wrap gap-2 text-[12px] mb-2.5" style={{ color: "var(--text-secondary)" }}>
                                        <div><strong>Scope:</strong> ≈ {bd.area.toLocaleString('en-IN', {maximumFractionDigits:0})} {bd.unit}</div>
                                        <div><strong>Annual Maint.:</strong> ₹{fmt1(bd.annualMaintenance)} Cr/yr</div>
                                      </div>
                                    </div>
                                  );
                                })}
                                <div className="text-right text-[13px] font-bold mt-1" style={{ color: "var(--text-primary)" }}>
                                  Total Capex: ₹{fmt1(r.cost)} Cr
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex justify-between flex-wrap gap-2 text-[13px] mb-2.5" style={{ color: "var(--text-primary)" }}>
                                  <div><strong>Implementation requirement:</strong> ≈ {bd.area.toLocaleString('en-IN', {maximumFractionDigits:0})} {bd.unit}</div>
                                  <div><strong>Annual maintenance:</strong> ₹{fmt1(bd.annualMaintenance)} Cr / year</div>
                                </div>
                                <table className="w-full text-[13px]">
                                  <thead>
                                    <tr>
                                      <th colSpan={5} className="text-[10.5px] border-b py-1.5 text-left font-normal" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Line item</th>
                                      <th colSpan={2} className="text-[10.5px] border-b py-1.5 text-right font-normal" style={{ color: "var(--text-secondary)", borderColor: "var(--border)" }}>Est. cost</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {bd.items.map((item: any, idx: number) => (
                                      <tr key={idx}>
                                        <td colSpan={5} className="py-1.5 border-b border-dashed" style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}>{item.label}</td>
                                        <td colSpan={2} className="py-1.5 border-b border-dashed text-right font-semibold" style={{ borderColor: "var(--border)", color: "var(--accent-hover)" }}>₹{fmt1(item.cost)} Cr</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot>
                                    <tr>
                                      <td colSpan={5} className="pt-2 border-t" style={{ borderColor: "var(--border)" }}><strong>Total capex</strong></td>
                                      <td colSpan={2} className="pt-2 border-t text-right" style={{ borderColor: "var(--border)" }}><strong>₹{fmt1(bd.totalCostCr)} Cr</strong></td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </>
                            )}

                          </div>
                        </td>
                      </tr>
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-1.5">
          <button 
            disabled={!rows.length || exporting} 
            onClick={handleExport}
            className="flex items-center gap-2 text-white border-none px-5 py-2.5 rounded-lg text-[14.5px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90"
            style={{ background: "var(--accent-hover)" }}
          >
            {exporting ? "Generating PDF…" : "⬇ Export PDF"}
          </button>
        </div>
        {lastExport && <div className="text-[11.5px] mt-1.5 text-right" style={{ color: "var(--text-secondary)" }}>{lastExport}</div>}

      </main>
    </div>
  );
}
