// cityData.ts
// Single source of truth for per-city heat data. Both the Dashboard and the
// Cooling Simulator import from here instead of each hardcoding their own
// numbers — this is what makes "Mumbai" mean the same 35°C / 47.1°C
// everywhere in the app.

export const CITY_DATA: Record<string, any> = {
  mumbai: {
    label: "Mumbai",
    lat: 19.076,
    lon: 72.877,
    ambient: 27.3,
    meanLST: 35,
    hotspots: [
      { id: "chembur", name: "Chembur Refinery", type: "Industrial", peak: 47.1, row: 4, col: 6 },
      { id: "dharavi", name: "Dharavi Industrial", type: "Industrial", peak: 46.2, row: 4, col: 8 },
      { id: "mankhurd", name: "Mankhurd", type: "Industrial", peak: 45.3, row: 3, col: 9 },
      { id: "bandra", name: "Bandra-Kurla Complex", type: "Commercial", peak: 44.8, row: 5, col: 5 },
      { id: "govandi", name: "Govandi Landfill", type: "Landfill", peak: 44.4, row: 5, col: 3 },
      { id: "kurla", name: "Kurla Market", type: "Commercial", peak: 43.8, row: 3, col: 4 },
      { id: "vikhroli", name: "Vikhroli Industrial", type: "Industrial", peak: 43.5, row: 2, col: 5 },
      { id: "ghatkopar", name: "Ghatkopar East", type: "Residential", peak: 42.9, row: 6, col: 7 },
    ],
  },
  delhi: {
    label: "Delhi",
    lat: 28.65,
    lon: 77.10,
    ambient: 29.1,
    meanLST: 38.4,
    hotspots: [
      { id: "okhla", name: "Okhla Industrial", type: "Industrial", peak: 49.2, row: 4, col: 6 },
      { id: "narela", name: "Narela Industrial", type: "Industrial", peak: 48.7, row: 3, col: 8 },
      { id: "wazirpur", name: "Wazirpur Industrial", type: "Industrial", peak: 48.1, row: 5, col: 5 },
      { id: "shahdara", name: "Shahdara", type: "Industrial", peak: 47.5, row: 4, col: 4 },
      { id: "patparganj", name: "Patparganj", type: "Industrial", peak: 46.9, row: 2, col: 7 },
      { id: "connaught", name: "Connaught Place", type: "Commercial", peak: 46.8, row: 5, col: 6 },
      { id: "bhalswa", name: "Bhalswa Landfill", type: "Landfill", peak: 46.2, row: 3, col: 3 },
      { id: "lajpat", name: "Lajpat Nagar", type: "Commercial", peak: 45.5, row: 6, col: 5 },
    ],
  },
  bangalore: {
    label: "Bangalore",
    lat: 12.971,
    lon: 77.594,
    ambient: 24.8,
    meanLST: 31.2,
    hotspots: [
      { id: "peenya", name: "Peenya Industrial", type: "Industrial", peak: 41.3, row: 4, col: 5 },
      { id: "whitefield", name: "Whitefield IT Zone", type: "Commercial", peak: 40.8, row: 5, col: 7 },
      { id: "electronic", name: "Electronic City", type: "Commercial", peak: 40.2, row: 6, col: 6 },
      { id: "bommasandra", name: "Bommasandra", type: "Industrial", peak: 39.8, row: 3, col: 8 },
      { id: "yeshwanthpur", name: "Yeshwanthpur", type: "Commercial", peak: 39.5, row: 2, col: 5 },
      { id: "bellandur", name: "Bellandur", type: "Industrial", peak: 38.5, row: 5, col: 4 },
    ],
  },
  chennai: {
    label: "Chennai",
    lat: 13.067,
    lon: 80.237,
    ambient: 29.6,
    meanLST: 37.1,
    hotspots: [
      { id: "ambattur", name: "Ambattur Industrial", type: "Industrial", peak: 44.5, row: 3, col: 5 },
      { id: "manali", name: "Manali Petrochemical", type: "Industrial", peak: 43.8, row: 4, col: 7 },
      { id: "tnagar", name: "T. Nagar Commercial", type: "Commercial", peak: 43.2, row: 5, col: 5 },
      { id: "koyambedu", name: "Koyambedu Market", type: "Commercial", peak: 43.1, row: 4, col: 4 },
      { id: "kodambakkam", name: "Kodambakkam", type: "Commercial", peak: 42.7, row: 6, col: 6 },
      { id: "perungudi", name: "Perungudi IT Park", type: "Commercial", peak: 41.9, row: 2, col: 6 },
    ],
  },
  kolkata: {
    label: "Kolkata",
    lat: 22.572,
    lon: 88.363,
    ambient: 28.4,
    meanLST: 36.0,
    hotspots: [
      { id: "howrah", name: "Howrah Industrial", type: "Industrial", peak: 43.5, row: 4, col: 4 },
      { id: "garden", name: "Garden Reach Shipyard", type: "Industrial", peak: 42.8, row: 5, col: 3 },
      { id: "taratala", name: "Taratala Industrial", type: "Industrial", peak: 42.3, row: 6, col: 5 },
      { id: "tangra", name: "Tangra Tannery", type: "Industrial", peak: 42.1, row: 3, col: 7 },
      { id: "dharmatala", name: "Dharmatala CBD", type: "Commercial", peak: 41.5, row: 4, col: 6 },
      { id: "dhapa", name: "Dhapa Landfill", type: "Landfill", peak: 41.0, row: 5, col: 8 },
    ],
  },
  hyderabad: {
    label: "Hyderabad",
    lat: 17.385,
    lon: 78.469,
    ambient: 26.9,
    meanLST: 34.5,
    hotspots: [
      { id: "patancheru", name: "Patancheru Industrial", type: "Industrial", peak: 46.8, row: 4, col: 3 },
      { id: "uppal", name: "Uppal Industrial", type: "Industrial", peak: 45.9, row: 5, col: 7 },
      { id: "nacharam", name: "IDA Nacharam", type: "Industrial", peak: 45.5, row: 3, col: 8 },
      { id: "hitec", name: "HITEC City", type: "Commercial", peak: 45.2, row: 4, col: 5 },
      { id: "kukatpally", name: "Kukatpally", type: "Residential", peak: 44.6, row: 2, col: 6 },
      { id: "banjara", name: "Banjara Hills", type: "Commercial", peak: 43.9, row: 5, col: 5 },
    ],
  },
};

export const CITY_LIST = Object.keys(CITY_DATA);

export function getHotspot(cityKey: string, hotspotId: string) {
  const city = CITY_DATA[cityKey];
  if (!city) return null;
  return city.hotspots.find((h: any) => h.id === hotspotId) || city.hotspots[0];
}

export function getPeakHotspot(cityKey: string) {
  const city = CITY_DATA[cityKey];
  if (!city) return null;
  return city.hotspots.reduce((best: any, h: any) => (h.peak > best.peak ? h : best), city.hotspots[0]);
}
