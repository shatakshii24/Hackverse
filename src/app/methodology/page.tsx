import Footer from "@/components/Footer";

const tocItems = [
  { href: "#core-equation", label: "Core Equation", active: true },
  { href: "#data-sources", label: "Data Sources", active: false },
  { href: "#model-architecture", label: "Architecture", active: false },
];

const weights = [
  {
    symbol: "α",
    label: "α Weight",
    desc: "Data term calibration. Typically set to 0.4.",
    color: "var(--accent)",
  },
  {
    symbol: "β",
    label: "β Weight",
    desc: "Physics enforcement. High weight (0.5) ensures physical realism.",
    color: "var(--warning)",
  },
  {
    symbol: "γ",
    label: "γ Weight",
    desc: "Boundary conditions. Critical for spatial edges (0.1).",
    color: "var(--danger)",
  },
];

const sources = [
  {
    icon: "air",
    label: "ERA5 Atmospheric",
    tag: "0.25° RES",
    desc: "ECMWF reanalysis data providing hourly estimates of atmospheric, land, and oceanic climate variables.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDAFUO8PgogZ1wWKysGkstAjC6SE_43_fpiW_RBR0ZqVy0V-z1S1Lmg2opLsC1LBtoJequ2-pQAa_RBCxMwiS2jKwQX6sz-cSbpncOVL56idgIJ-WtjG3nW6tmCq1A89aG7AJNojBLMaLdi1okux9TXj9sU4AO1mSpnOD9pJNoDgGRFJqAF7zxSe5IqVWfV4Rg3iX0Diq2na7JCmLwLvZF0qiKv3X5q5YeBkccG2h18fg_WVYciFPV43FMC3ogCZvGE7JChp8b2oUHz",
    accent: "var(--accent)",
  },
  {
    icon: "map",
    label: "OSM Morphology",
    tag: "VECTOR",
    desc: "OpenStreetMap data extracted for building footprints, road networks, and land-use classifications.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDFCA9_vuDP6drgRcbVN9ag1RLPSO1YGDjTGAyhMnQ9_6CAKVrF9qRMzKORJCTYgGas1Rg4ufmn1wXbaExYJfmjrRhv--nt05Y-90e8oqfRQo2xQ1obluDUjqUX434TWk7kSaXHQGMvGTEotii9dTda9pvsbbWgxOF6WfOcvWBsNmDl_e8al7zfg3MVoEY-CvnOqo62T1z4nJHbmSI5ueQsBBbPMirIfVBa1CM65kfXyHmU-HRcVtw-PYU_-digcT6UNlGwjEFJMeyu",
    accent: "var(--text-secondary)",
  },
  {
    icon: "satellite_alt",
    label: "Sentinel-2",
    tag: "10m MULTI",
    desc: "High-resolution multispectral imagery used for calculating NDVI, surface albedo, and temporal land cover changes.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDlwR9ODvKQncG8uOFWtEYx6FTVAPAxu7XyILltVoBHq0PztPGZFIbupuDMnFku9Qa_ewR3SchDw9CUxYykjH2AV_NULyGeDyPZsGtqVH2C0AhUXRLgJBrwnP706M3-zgNUx9GuB3MgziYwatXy3Lt2X9O8tUMhmEKR84EHnTtFu2spkQyz2eIIsvQaa5v7dmiL79kyQYCjCFkJ58FyiORQ0f7bn9yuE6YZI6eO67C4I6i0GiItI8_iRaz-12o6izjEoCGAHchLG55x",
    accent: "var(--warning)",
  },
];

export default function Methodology() {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: "var(--bg)", color: "var(--text-primary)" }}
    >


      <main className="flex-grow pt-24 pb-32 px-6 w-full max-w-[1400px] mx-auto flex flex-col xl:flex-row gap-10">
        {/* ── TOC sidebar ───────────────────────────────────── */}
        <aside className="hidden xl:block w-64 shrink-0">
          <div
            className="sticky top-24 rounded-xl p-5"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderLeft: "3px solid var(--accent)",
            }}
          >
            <h3
              className="text-micro uppercase tracking-widest mb-5"
              style={{ color: "var(--accent)" }}
            >
              Contents
            </h3>
            <ul className="flex flex-col gap-3">
              {tocItems.map(({ href, label, active }) => (
                <li key={href}>
                  <a
                    href={href}
                    className="flex items-center gap-3 text-small transition-colors duration-150"
                    style={{ color: active ? "var(--accent)" : "var(--text-secondary)" }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: active ? "var(--accent)" : "var(--border)" }}
                    />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* ── Content ───────────────────────────────────────── */}
        <div className="flex-grow space-y-14 min-w-0">

          {/* Hero */}
          <section
            className="p-8 rounded-xl"
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderTop: "3px solid var(--accent)",
            }}
          >
            <h1 className="text-h1 mb-3" style={{ color: "var(--text-primary)" }}>
              System Methodology
            </h1>
            <p className="text-body max-w-3xl" style={{ color: "var(--text-secondary)" }}>
              Isotherm OS employs a physics-informed neural network (PINN) approach to fuse
              multi-modal geospatial data, generating high-fidelity urban resilience models.
              This documentation outlines the underlying mathematics and data pipelines.
            </p>
          </section>

          {/* Loss Formulation */}
          <section id="core-equation" className="space-y-5">
            <div
              className="flex items-center gap-3 pb-3"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ color: "var(--accent)" }}
              >
                function
              </span>
              <h2 className="text-h2" style={{ color: "var(--text-primary)" }}>
                Loss Formulation
              </h2>
            </div>
            <div
              className="p-6 rounded-xl space-y-6"
              style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <p className="text-body" style={{ color: "var(--text-secondary)" }}>
                The composite loss function penalizes deviations from observed data, physical
                governing laws, and boundary constraints.
              </p>
              {/* Formula block */}
              <div
                className="font-mono text-small px-5 py-4 rounded-lg"
                style={{
                  background: "var(--code-bg)",
                  border: "1px solid var(--border)",
                  borderLeft: "3px solid var(--accent)",
                  color: "var(--accent)",
                }}
              >
                Loss_total = (α · Loss_data) + (β · Loss_physics) + (γ · Loss_boundary)
              </div>
              {/* Weight cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {weights.map(({ label, desc, color }) => (
                  <div
                    key={label}
                    className="p-4 rounded-lg card"
                  >
                    <span
                      className="block text-small font-semibold mb-1.5"
                      style={{ color }}
                    >
                      {label}
                    </span>
                    <span className="text-small" style={{ color: "var(--text-secondary)" }}>
                      {desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Data Sources */}
          <section id="data-sources" className="space-y-5">
            <div
              className="flex items-center gap-3 pb-3"
              style={{ borderBottom: "1px solid var(--border)" }}
            >
              <span
                className="material-symbols-outlined text-[20px]"
                style={{ color: "var(--accent)" }}
              >
                database
              </span>
              <h2 className="text-h2" style={{ color: "var(--text-primary)" }}>
                Ingestion Sources
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {sources.map(({ icon, label, tag, desc, img, accent }) => (
                <div
                  key={label}
                  className="card card-hover flex flex-col overflow-hidden"
                >
                  <div className="p-5 flex flex-col gap-3 flex-1">
                    <div className="flex items-start justify-between">
                      <span
                        className="material-symbols-outlined text-[28px]"
                        style={{ color: accent }}
                      >
                        {icon}
                      </span>
                      <span
                        className="badge badge-border"
                        style={{ color: accent, borderColor: accent + "40" }}
                      >
                        {tag}
                      </span>
                    </div>
                    <h3
                      className="text-h3"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {label}
                    </h3>
                    <p
                      className="text-small flex-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {desc}
                    </p>
                  </div>
                  {/* Image thumbnail */}
                  <div
                    className="h-28 bg-cover bg-center"
                    style={{
                      backgroundImage: `url('${img}')`,
                      borderTop: "1px solid var(--border)",
                    }}
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
