import type { LoginPayload, RegisterPayload } from "@/lib/api";
import {
  clearSessionStorage,
  readToken,
  readUser,
  saveToken,
  saveUser,
} from "@/lib/token";

export type AuthSession = {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
};

type AuthModule = typeof import("@/lib/api");

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function currentAuthToken(): string | null {
  return authToken;
}

export async function restoreAuthToken(): Promise<string | null> {
  authToken = await readToken();
  return authToken;
}

export async function loadStoredSession(): Promise<AuthSession | null> {
  const [token, userJson] = await Promise.all([readToken(), readUser()]);
  if (!token) {
    return null;
  }

  authToken = token;

  if (!userJson) {
    return null;
  }

  try {
    return {
      token,
      user: JSON.parse(userJson) as AuthSession["user"],
    };
  } catch {
    return null;
  }
}

export async function saveAuthSession(
  token: string,
  user: AuthSession["user"]
): Promise<void> {
  setAuthToken(token);
  await Promise.all([saveToken(token), saveUser(JSON.stringify(user))]);
}

export async function clearAuthSession(): Promise<void> {
  setAuthToken(null);
  await clearSessionStorage();
}

export async function loginWithApi(
  api: AuthModule,
  payload: LoginPayload
): Promise<AuthSession> {
  const response = await api.login(payload);
  await saveAuthSession(response.token, response.user);
  return { token: response.token, user: response.user };
}

export async function registerWithApi(
  api: AuthModule,
  payload: RegisterPayload
): Promise<AuthSession> {
  const response = await api.register(payload);
  await saveAuthSession(response.token, response.user);
  return { token: response.token, user: response.user };
}

export async function logoutWithApi(api: AuthModule): Promise<void> {
  try {
    await api.logout();
  } finally {
    await clearAuthSession();
  }
}
