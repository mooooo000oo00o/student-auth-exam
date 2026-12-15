import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  getMe,
  setAuthTokenReader,
  type ApiUser,
  type LoginPayload,
  type RegisterPayload,
} from "@/lib/api";
import {
  clearAuthSession,
  currentAuthToken,
  loadStoredSession,
  loginWithApi,
  logoutWithApi,
  registerWithApi,
  saveAuthSession,
} from "@/lib/auth-session";
import * as api from "@/lib/api";

export type AuthContextValue = {
  user: ApiUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<ApiUser>;
  register: (payload: RegisterPayload) => Promise<ApiUser>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

setAuthTokenReader(async () => currentAuthToken());

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function restoreSession() {
      try {
        const storedSession = await loadStoredSession();
        if (storedSession) {
          setUser(storedSession.user);
        }

        if (currentAuthToken()) {
          try {
            const response = await getMe();
            if (isActive) {
              setUser(response.data);
              await saveAuthSession(currentAuthToken() ?? "", response.data);
            }
          } catch {
            if (isActive) {
              await clearAuthSession();
              setUser(null);
            }
          }
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      isActive = false;
    };
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const session = await loginWithApi(api, payload);
      setUser(session.user);
      return session.user;
    },
    []
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const session = await registerWithApi(api, payload);
      setUser(session.user);
      return session.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await logoutWithApi(api);
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
