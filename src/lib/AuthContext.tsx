"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";

interface AuthContextType {
  isAuthenticated: boolean;
  login: (email: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check local storage for auth state on mount
    const authStatus = localStorage.getItem("isotherm-auth");
    if (authStatus === "true") {
      setIsAuthenticated(true);
    }
    setMounted(true);
  }, []);

  // Handle protected routes
  useEffect(() => {
    if (!mounted) return;
    
    const isProtectedRoute = pathname.startsWith("/dashboard") || pathname.startsWith("/driver-analysis") || pathname.startsWith("/recommendation-report") || pathname.startsWith("/ai-advisor");
    if (isProtectedRoute && !isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, pathname, mounted, router]);

  // Handle user requested routing: Redirect root to dashboard if authenticated
  useEffect(() => {
    if (!mounted) return;
    if (pathname === "/" && isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, pathname, mounted, router]);


  const login = (email: string) => {
    localStorage.setItem("isotherm-auth", "true");
    localStorage.setItem("isotherm-user", email);
    setIsAuthenticated(true);
    router.push("/dashboard");
  };

  const logout = () => {
    localStorage.removeItem("isotherm-auth");
    localStorage.removeItem("isotherm-user");
    setIsAuthenticated(false);
    router.push("/");
  };

  if (!mounted) {
    return null; // Avoid hydration mismatch
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
