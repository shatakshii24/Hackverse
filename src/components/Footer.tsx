import Link from "next/link";

export default function Footer() {
  return (
    <footer
      className="w-full py-6 mt-auto"
      style={{
        background: "var(--surface)",
        borderTop: "1px solid var(--border)",
      }}
    >
      <div className="flex flex-col md:flex-row justify-between items-center px-6 md:px-8 gap-3 w-full max-w-[1400px] mx-auto">
        <p className="text-micro" style={{ color: "var(--text-tertiary)" }}>
          © {new Date().getFullYear()} Isotherm OS Geospatial Systems.{" "}
          <span className="opacity-60">For scientific use only.</span>
        </p>
        <div className="flex gap-5">
          {["Terms of Service", "API Status", "Privacy Policy"].map((label) => (
            <Link
              key={label}
              href="#"
              className="footer-link text-micro transition-colors duration-150"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
