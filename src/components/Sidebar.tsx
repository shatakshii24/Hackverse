"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { 
  LayoutDashboard, 
  BarChart3, 
  ThermometerSnowflake, 
  FileText, 
  Bot, 
  LogOut 
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const { logout } = useAuth();

  // Hide sidebar on landing/login pages
  if (pathname === '/' || pathname === '/sign-in' || pathname === '/sign-up' || pathname === '/login') {
    return null;
  }

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/driver-analysis", label: "Driver Analysis", icon: BarChart3 },
    { href: "/recommendation-report", label: "Recommendation Report", icon: FileText },
    { href: "/ai-advisor", label: "AI Advisor", icon: Bot },
  ];

  return (
    <aside className="w-64 flex-shrink-0 h-screen border-r flex flex-col justify-between p-4" style={{ background: "var(--surface-alt)", borderColor: "var(--border)" }}>
      <div>
        <div className="flex items-center gap-2.5 font-bold text-lg mb-8 px-2 text-white">
          <div className="w-[28px] h-[28px] border-2 rounded-lg flex items-center justify-center text-[15px] font-mono" style={{ borderColor: "var(--accent)", color: "var(--accent)" }}>
            ⊗
          </div>
          Isotherm OS
        </div>

        <nav className="flex flex-col gap-1.5">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (pathname === '/' && link.href === '/dashboard');
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors ${
                  isActive 
                    ? "bg-[var(--accent-subtle)] text-[var(--accent)] border border-[var(--accent-glow)]" 
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)] border border-transparent"
                }`}
              >
                <Icon size={16} />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t" style={{ borderColor: "var(--border)" }}>
        <button
          onClick={logout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors w-full text-left text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[var(--danger)]"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
