"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { useAuth } from "@/lib/AuthContext";

export default function Login() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false); // Toggle between Sign In / Sign Up
  const [email, setEmail] = useState("");

  // Prevent flash of login screen when already authenticated and about to be redirected
  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <div className="flex flex-col items-center gap-4">
          <span className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] animate-spin" />
          <p className="text-small text-[var(--text-secondary)]">Redirecting to console...</p>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate authentication process
    setTimeout(() => {
      login(email || "user@agency.gov");
    }, 1500);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: "var(--bg)", color: "var(--text-primary)" }}
    >
      {/* ── Background Elements (Flat styling, no neon) ────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          opacity: 0.15,
        }}
      />
      
      {/* ── Login Card ───────────────────────────────────────── */}
      <main
        className="z-10 w-full max-w-md p-8 sm:p-10 rounded-2xl"
        style={{
          background: "var(--surface)",
          border: "0.5px solid var(--border)",
        }}
      >
        <div className="flex flex-col items-center mb-8">
          <Link href="/" className="flex items-center gap-2.5 mb-6 group outline-none">
            <Logo className="w-9 h-9 transition-transform duration-300 group-hover:scale-110" />
            <span
              className="text-h2 font-black tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              Isotherm OS
            </span>
          </Link>
          <h1 className="text-h2 mb-2 text-center" style={{ color: "var(--text-primary)" }}>
            {isSignUp ? "Create Account" : "Access Console"}
          </h1>
          <p className="text-small text-center" style={{ color: "var(--text-secondary)" }}>
            {isSignUp ? "Register to deploy thermal intervention models." : "Authentication required for remote simulation instances."}
          </p>
        </div>

        {/* ── Toggle Sign In / Sign Up ─────────────────────────── */}
        <div className="flex bg-[var(--surface-alt)] p-1 rounded-lg mb-8 border border-[var(--border)]">
          <button 
            type="button"
            onClick={() => setIsSignUp(false)}
            className={`flex-1 py-1.5 text-small font-medium rounded-md transition-colors ${!isSignUp ? 'bg-[var(--surface)] border border-[var(--border)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
          >
            Sign In
          </button>
          <button 
            type="button"
            onClick={() => setIsSignUp(true)}
            className={`flex-1 py-1.5 text-small font-medium rounded-md transition-colors ${isSignUp ? 'bg-[var(--surface)] border border-[var(--border)] shadow-sm' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {isSignUp && (
            <div>
              <label
                htmlFor="name"
                className="block text-micro uppercase tracking-widest mb-2"
                style={{ color: "var(--text-tertiary)" }}
              >
                Full Name
              </label>
              <input
                id="name"
                type="text"
                placeholder="Dr. Jane Doe"
                required={isSignUp}
                className="input-base"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-micro uppercase tracking-widest mb-2"
              style={{ color: "var(--text-tertiary)" }}
            >
              Operator Identification
            </label>
            <input
              id="email"
              type="email"
              placeholder="user@agency.gov"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-base"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-micro uppercase tracking-widest mb-2 flex justify-between"
              style={{ color: "var(--text-tertiary)" }}
            >
              <span>Security Clearance</span>
              {!isSignUp && (
                <a href="#" className="hover:text-[var(--accent)] transition-colors duration-150">
                  Recover Access
                </a>
              )}
            </label>
            <input
              id="password"
              type="password"
              placeholder="••••••••••••"
              required
              className="input-base"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-accent w-full py-3.5 rounded-xl text-small font-bold uppercase tracking-wider flex items-center justify-center gap-2 mt-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                Authenticating
                <span
                  className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
                  style={{ borderColor: "var(--accent-fg)", borderTopColor: "transparent" }}
                />
              </>
            ) : (
              <>
                {isSignUp ? "Register Identity" : "Initialize Link"}
                <span className="material-symbols-outlined text-[18px]">
                  {isSignUp ? "person_add" : "arrow_forward"}
                </span>
              </>
            )}
          </button>
        </form>

        {/* ── SSO Options ──────────────────────────────────────── */}
        <div className="mt-8">
          <div className="relative flex items-center mb-6">
            <div className="flex-grow border-t" style={{ borderColor: "var(--border)" }}></div>
            <span
              className="px-3 text-micro uppercase tracking-widest"
              style={{ color: "var(--text-tertiary)", background: "transparent" }}
            >
              Or connect via
            </span>
            <div className="flex-grow border-t" style={{ borderColor: "var(--border)" }}></div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => login("github-user@agency.gov")}
              className="btn-accent-outline py-2.5 rounded-lg flex items-center justify-center gap-2 text-small font-medium"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.203 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.161 22 16.416 22 12c0-5.523-4.477-10-10-10Z"/>
              </svg>
              GitHub
            </button>
            <button
              type="button"
              onClick={() => login("google-user@agency.gov")}
              className="btn-accent-outline py-2.5 rounded-lg flex items-center justify-center gap-2 text-small font-medium"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="18" height="18">
                <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
                <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
                <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
                <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
              </svg>
              Google
            </button>
          </div>
        </div>
      </main>

      <div className="absolute bottom-6 left-0 right-0 text-center">
        <p className="text-micro" style={{ color: "var(--text-tertiary)" }}>
          © {new Date().getFullYear()} Isotherm OS Geospatial Systems
        </p>
      </div>
    </div>
  );
}
