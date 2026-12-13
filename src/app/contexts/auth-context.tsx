import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authAPI } from "../lib/api";

export interface User {
  id?: number;
  name: string;
  email: string;
  location?: string;
}

export interface RecentDest {
  name: string;
  lat: number;
  lon: number;
  image?: string;
  timestamp: number;
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (name: string, email: string, password: string) => Promise<AuthResult>;
  demoLogin: () => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateProfile: (data: { name?: string; location?: string }) => Promise<boolean>;
  addRecentDestination: (dest: RecentDest) => void;
  clearRecentDestinations: () => void;
  recentDestinations: RecentDest[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const OFFLINE_DEMO_USER_KEY = "manzil_offline_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem(OFFLINE_DEMO_USER_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [recentDestinations, setRecentDestinations] = useState<RecentDest[]>(() => {
    try {
      const saved = localStorage.getItem("manzil_recent");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    authAPI
      .me()
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(data.user));
      })
      .catch(() => {
        if (!active) return;
        // Keep local demo user only if offline; otherwise clear invalid session
        if (navigator.onLine) {
          localStorage.removeItem("authToken");
          localStorage.removeItem(OFFLINE_DEMO_USER_KEY);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    try {
      const data = await authAPI.login(email, password);
      setUser(data.user);
      localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(data.user));
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Invalid email or password" };
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<AuthResult> => {
    try {
      const data = await authAPI.signup(name, email, password);
      setUser(data.user);
      localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(data.user));
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || "Could not create account" };
    }
  };

  const demoLogin = async (): Promise<AuthResult> => {
    try {
      const data = await authAPI.demoLogin();
      setUser(data.user);
      localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(data.user));
      return { ok: true };
    } catch {
      // Fallback for static/frontend-only preview without backend running
      const fallbackUser: User = {
        name: "Demo Traveler",
        email: "demo@manzilmaps.com",
        location: "Mumbai, India",
      };
      setUser(fallbackUser);
      localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(fallbackUser));
      return { ok: true };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await authAPI.logout();
    } catch {
      // ignore offline logout error
    } finally {
      localStorage.removeItem(OFFLINE_DEMO_USER_KEY);
      setUser(null);
    }
  };

  const updateProfile = async (data: { name?: string; location?: string }): Promise<boolean> => {
    try {
      const res = await authAPI.updateProfile(data);
      setUser(res.user);
      localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(res.user));
      return true;
    } catch {
      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, ...data };
        localStorage.setItem(OFFLINE_DEMO_USER_KEY, JSON.stringify(next));
        return next;
      });
      return true;
    }
  };

  const addRecentDestination = (dest: RecentDest) => {
    setRecentDestinations((prev) => {
      const filtered = prev.filter((d) => d.name.toLowerCase() !== dest.name.toLowerCase());
      const updated = [{ ...dest, timestamp: Date.now() }, ...filtered].slice(0, 8);
      localStorage.setItem("manzil_recent", JSON.stringify(updated));
      return updated;
    });
  };

  const clearRecentDestinations = () => {
    localStorage.removeItem("manzil_recent");
    setRecentDestinations([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        authLoading,
        login,
        signup,
        demoLogin,
        logout,
        updateProfile,
        addRecentDestination,
        clearRecentDestinations,
        recentDestinations,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
