import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { router } from "expo-router";
import { endpoints, onSessionEvent, session, type LoginResponse, type Me } from "./api";
import { storage } from "./storage";

type User = Me & { roles: string[] };
type Status = "loading" | "guest" | "authed";

type AuthContextValue = {
  status: Status;
  user: User | null;
  /** Store a fresh login and load the profile. Returns whether the profile still needs a phone number. */
  completeLogin: (res: LoginResponse) => Promise<{ incomplete: boolean }>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const TOKEN_KEY = "hridyam.token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<User | null>(null);

  const load = useCallback(async () => {
    if (!session.get()) session.set(await storage.get(TOKEN_KEY));
    if (!session.get()) {
      setUser(null);
      setStatus("guest");
      return;
    }
    try {
      const me = await endpoints.me();
      setUser({ ...me, roles: me.roles ?? ["ROLE_USER"] });
      setStatus("authed");
    } catch (e) {
      // Offline or server asleep: keep the saved session, but show the app as signed out until it answers.
      if ((e as { status?: number }).status === 401) {
        session.set(null);
        await storage.remove(TOKEN_KEY);
      }
      setUser(null);
      setStatus("guest");
    }
  }, []);

  useEffect(() => {
    // Restore the saved session once on start (async, so state changes land after the effect).
    void Promise.resolve().then(load);
  }, [load]);

  const logout = useCallback(async () => {
    session.set(null);
    await storage.remove(TOKEN_KEY);
    setUser(null);
    setStatus("guest");
  }, []);

  useEffect(
    () =>
      onSessionEvent((e) => {
        if (e === "unauthorized") {
          void logout();
          router.push({ pathname: "/login", params: { expired: "1" } });
        } else if (e === "profile-required") {
          router.push("/onboarding");
        }
      }),
    [logout],
  );

  const completeLogin = useCallback(async (res: LoginResponse) => {
    session.set(res.jwt);
    await storage.set(TOKEN_KEY, res.jwt);
    const me = await endpoints.me();
    setUser({ ...me, roles: me.roles ?? res.roles ?? ["ROLE_USER"] });
    setStatus("authed");
    return { incomplete: me.incomplete };
  }, []);

  const value = useMemo(() => ({ status, user, completeLogin, refresh: load, logout }), [status, user, completeLogin, load, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export type StaffRole = "admin" | "receptionist" | "doctor";

export function staffRoles(user: { roles?: string[] } | null | undefined): Set<StaffRole> {
  const out = new Set<StaffRole>();
  for (const r of user?.roles ?? []) {
    if (r === "ROLE_ADMIN") out.add("admin");
    if (r === "ROLE_RECEPTIONIST") out.add("receptionist");
    if (r === "ROLE_DOCTOR") out.add("doctor");
  }
  return out;
}

/** Admin and reception work the front desk; a doctor only sees their own list. */
export function isDesk(roles: Set<StaffRole>) {
  return roles.has("admin") || roles.has("receptionist");
}
