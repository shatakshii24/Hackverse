"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Thermometer, Droplets, Leaf, Home, Grid3X3, Layers } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// 12x12 Grid configuration
const GRID_SIZE = 12;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

// Base grid temps (randomized roughly between 38 and 42 for a hot day in a city)
// Use a fixed seed for consistency in rendering
const generateBaseGrid = () => {
  const grid = [];
  for (let i = 0; i < TOTAL_CELLS; i++) {
    const val = (Math.sin(i * 0.5) + Math.cos(i * 1.2) + 2) / 4; // 0 to 1
    grid.push(38 + val * 5); // 38 to 43 C
  }
  return grid;
};

const baseGrid = generateBaseGrid();

export default function Dashboard() {
  const [treeCanopy, setTreeCanopy] = useState(0); // 0-50
  const [coolRoof, setCoolRoof] = useState(0); // 0-100
  const [permeablePavement, setPermeablePavement] = useState(0); // 0-40
  const [viewMode, setViewMode] = useState<'thermal' | 'albedo'>('thermal');
  
  // Calculate Cooling Impact based on sliders
  const coolingImpact = (treeCanopy / 50) * 1.5 + (coolRoof / 100) * 2.0 + (permeablePavement / 40) * 1.0;
  
  const baseAvgTemp = baseGrid.reduce((a, b) => a + b, 0) / TOTAL_CELLS;
  const currentAvgTemp = baseAvgTemp - coolingImpact;
  
  // Heat Vulnerability Index logic
  let vulnerabilityStatus = 'High Risk';
  let vulnerabilityColor = 'text-red-500';
  if (coolingImpact > 3) {
    vulnerabilityStatus = 'Low Risk';
    vulnerabilityColor = 'text-green-400';
  } else if (coolingImpact > 1.5) {
    vulnerabilityStatus = 'Moderate Risk';
    vulnerabilityColor = 'text-yellow-400';
  }

  // Calculate colors for each grid cell
  const getCellColor = (baseTemp: number, impact: number) => {
    if (viewMode === 'albedo') {
      const albedoFactor = impact / 4.5;
      const intensity = Math.floor(albedoFactor * 255);
      return `rgb(${255 - intensity}, ${255 - intensity}, 255)`;
    }
    
    const temp = baseTemp - impact;
    let t = (temp - 35) / 8;
    t = Math.max(0, Math.min(1, t));
    
    const hue = (1 - t) * 220; 
    return `hsl(${hue}, 90%, 50%)`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 overflow-hidden flex flex-col">
      {/* Top Panel - KPI Cards */}
      <header className="p-6 pb-2 border-b border-slate-800/50 bg-slate-900/50 backdrop-blur-md z-10 flex gap-6 shadow-2xl">
        {/* KPI 1 */}
        <div className="flex-1 bg-slate-900/40 border border-slate-700/50 p-6 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5)] backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <h3 className="text-slate-400 text-sm font-medium tracking-wide uppercase mb-1 flex items-center gap-2">
            <Thermometer className="w-4 h-4 text-orange-400" /> Average Surface Temp
          </h3>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold tracking-tight text-white">{currentAvgTemp.toFixed(1)}°C</span>
            <span className={cn("flex items-center text-sm font-medium", coolingImpact > 0 ? "text-emerald-400" : "text-slate-500")}>
              {coolingImpact > 0 ? '↓' : '-'} {(coolingImpact > 0 ? coolingImpact : 0).toFixed(1)}°C
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="flex-1 bg-slate-900/40 border border-slate-700/50 p-6 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5)] backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <h3 className="text-slate-400 text-sm font-medium tracking-wide uppercase mb-1 flex items-center gap-2">
            <Droplets className="w-4 h-4 text-cyan-400" /> Cooling Impact
          </h3>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold tracking-tight text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]">
              -{coolingImpact.toFixed(1)}°C
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="flex-1 bg-slate-900/40 border border-slate-700/50 p-6 rounded-xl shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5)] backdrop-blur-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <h3 className="text-slate-400 text-sm font-medium tracking-wide uppercase mb-1 flex items-center gap-2">
            <AlertTriangle className={cn("w-4 h-4", vulnerabilityColor)} /> Heat Vulnerability Index
          </h3>
          <div className="flex items-baseline gap-3">
            <span className={cn("text-3xl font-bold tracking-tight", vulnerabilityColor)}>
              {vulnerabilityStatus}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-80 border-r border-slate-800/50 bg-slate-900/30 backdrop-blur-md p-6 flex flex-col gap-8 shadow-2xl z-10 overflow-y-auto">
          <div>
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" /> Simulation Parameters
            </h2>
            
            {/* Slider 1 */}
            <div className="mb-8 group">
              <label className="flex justify-between text-sm font-medium text-slate-300 mb-3 group-hover:text-emerald-400 transition-colors">
                <span className="flex items-center gap-2"><Leaf className="w-4 h-4" /> Increase Tree Canopy</span>
                <span>{treeCanopy}%</span>
              </label>
              <input 
                type="range" 
                min="0" max="50" value={treeCanopy} 
                onChange={(e) => setTreeCanopy(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:accent-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>

            {/* Slider 2 */}
            <div className="mb-8 group">
              <label className="flex justify-between text-sm font-medium text-slate-300 mb-3 group-hover:text-sky-400 transition-colors">
                <span className="flex items-center gap-2"><Home className="w-4 h-4" /> Cool Roof Adoption</span>
                <span>{coolRoof}%</span>
              </label>
              <input 
                type="range" 
                min="0" max="100" value={coolRoof} 
                onChange={(e) => setCoolRoof(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-500 hover:accent-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>

            {/* Slider 3 */}
            <div className="mb-8 group">
              <label className="flex justify-between text-sm font-medium text-slate-300 mb-3 group-hover:text-slate-200 transition-colors">
                <span className="flex items-center gap-2"><Grid3X3 className="w-4 h-4" /> Permeable Pavement</span>
                <span>{permeablePavement}%</span>
              </label>
              <input 
                type="range" 
                min="0" max="40" value={permeablePavement} 
                onChange={(e) => setPermeablePavement(Number(e.target.value))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-slate-400 hover:accent-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-400/50"
              />
            </div>
          </div>
          
          <div className="mt-auto">
            <button 
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.4)] hover:shadow-[0_0_30px_rgba(79,70,229,0.6)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 flex justify-center items-center gap-2"
              onClick={() => {
                setTreeCanopy(Math.floor(Math.random() * 50));
                setCoolRoof(Math.floor(Math.random() * 100));
                setPermeablePavement(Math.floor(Math.random() * 40));
              }}
            >
              Run Simulation
            </button>
            <p className="text-xs text-center text-slate-500 mt-4">Move sliders to see real-time impact.</p>
          </div>
        </aside>

        {/* Central Canvas */}
        <section className="flex-1 relative bg-slate-950 p-8 flex flex-col items-center justify-center">
          
          {/* Toggle Button */}
          <div className="absolute top-6 right-6 bg-slate-900/80 p-1 rounded-lg flex border border-slate-700/50 backdrop-blur-sm z-20 shadow-lg">
            <button 
              onClick={() => setViewMode('thermal')}
              className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200", viewMode === 'thermal' ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-slate-200")}
            >
              Thermal LST
            </button>
            <button 
              onClick={() => setViewMode('albedo')}
              className={cn("px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200", viewMode === 'albedo' ? "bg-slate-700 text-white shadow-sm" : "text-slate-400 hover:text-slate-200")}
            >
              Albedo Overlay
            </button>
          </div>

          <div className="w-full max-w-2xl aspect-square relative z-10 flex flex-col justify-center">
            {/* Grid Map */}
            <div className="w-full aspect-square grid grid-cols-12 grid-rows-12 gap-1 p-2 bg-slate-900/50 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-xl">
              {baseGrid.map((baseTemp, i) => {
                const row = Math.floor(i / GRID_SIZE);
                const col = i % GRID_SIZE;
                const distanceToCenter = Math.sqrt(Math.pow(row - 6, 2) + Math.pow(col - 6, 2));
                const spatialMultiplier = 0.5 + (distanceToCenter / 10); 
                
                const localImpact = coolingImpact * spatialMultiplier;

                return (
                  <motion.div
                    key={i}
                    layout
                    initial={false}
                    animate={{
                      backgroundColor: getCellColor(baseTemp, localImpact)
                    }}
                    transition={{
                      duration: 0.5,
                      ease: "easeInOut",
                    }}
                    className="rounded-[2px] shadow-sm relative group w-full h-full"
                  >
                    {/* Tooltip on hover */}
                    <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-xs p-2 rounded -top-8 left-1/2 -translate-x-1/2 pointer-events-none whitespace-nowrap z-30 shadow-xl border border-slate-700">
                      {(baseTemp - localImpact).toFixed(1)}°C
                    </div>
                  </motion.div>
                );
              })}
            </div>
            
            {/* Soft glow behind the grid */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[110%] h-[110%] bg-blue-500/5 rounded-full blur-[100px] -z-10 pointer-events-none mix-blend-screen" />
          </div>
          
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-slate-500 text-sm font-medium flex items-center gap-3 bg-slate-900/80 px-4 py-2 rounded-full border border-slate-800 backdrop-blur-md">
             <span className="w-4 h-4 rounded bg-red-500"></span> Hot (40°C+)
             <span className="w-4 h-4 rounded bg-yellow-500 ml-4"></span> Warm (38°C)
             <span className="w-4 h-4 rounded bg-blue-500 ml-4"></span> Cool (&lt;35°C)
          </div>

        </section>
      </main>
    </div>
  );
}
