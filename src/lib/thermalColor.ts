export const THERMAL_STOPS = [
  { t: 26, color: [15, 156, 142] }, // Teal (Cool)
  { t: 32, color: [217, 199, 60] }, // Yellow-Green
  { t: 38, color: [230, 126, 34] }, // Amber (Warm)
  { t: 45, color: [220, 38, 38] },  // Red (Hot)
];

/**
 * Returns an RGB string for an absolute temperature.
 * Used in Cooling Simulator, AI Advisor, etc.
 */
export function getThermalColor(temp: number): string {
  if (temp <= THERMAL_STOPS[0].t) return `rgb(${THERMAL_STOPS[0].color.join(",")})`;
  if (temp >= THERMAL_STOPS[THERMAL_STOPS.length - 1].t) return `rgb(${THERMAL_STOPS[THERMAL_STOPS.length - 1].color.join(",")})`;
  
  for (let i = 0; i < THERMAL_STOPS.length - 1; i++) {
    const a = THERMAL_STOPS[i];
    const b = THERMAL_STOPS[i + 1];
    if (temp >= a.t && temp <= b.t) {
      const f = (temp - a.t) / (b.t - a.t);
      const rgb = a.color.map((v, idx) => Math.round(v + (b.color[idx] - v) * f));
      return `rgb(${rgb.join(",")})`;
    }
  }
  return `rgb(${THERMAL_STOPS[0].color.join(",")})`;
}

/**
 * Returns an RGB string based on a normalized value between minT and maxT.
 * Useful for the dashboard canvas where the visual contrast needs to be relative to the viewport.
 */
export function getThermalColorNormalized(t: number, minT: number, maxT: number): string {
  const norm = Math.max(0, Math.min(1, (t - minT) / (maxT - minT)));
  
  // Normalize the stops to [0, 1] range based on their absolute values, or use fixed normalized stops
  const stops: [number, number[]][] = [
    [0.00, [15, 156, 142]], // Teal
    [0.28, [92, 183, 80]],  // Green
    [0.52, [208, 158, 42]], // Amber
    [0.72, [212, 72, 22]],  // Orange-Red
    [1.00, [220, 38, 38]],  // Red
  ];
  
  let lo = stops[0], hi = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (norm >= stops[i][0] && norm <= stops[i + 1][0]) { 
      lo = stops[i]; 
      hi = stops[i + 1]; 
      break; 
    }
  }
  const f = lo[0] === hi[0] ? 0 : (norm - lo[0]) / (hi[0] - lo[0]);
  const lr = (a: number, b: number) => Math.round(a + f * (b - a));
  return `rgb(${lr(lo[1][0], hi[1][0])},${lr(lo[1][1], hi[1][1])},${lr(lo[1][2], hi[1][2])})`;
}

/**
 * Utility for basic HTML elements (dots)
 */
export function getThermalHex(t: number): string {
  if (t >= 45) return "#dc2626"; // Red
  if (t >= 42) return "#f97316"; // Orange
  if (t >= 39) return "#f59e0b"; // Amber
  if (t >= 36) return "#eab308"; // Yellow
  if (t >= 32) return "#84cc16"; // Light Green
  return "#0f9d6e"; // Teal
}
