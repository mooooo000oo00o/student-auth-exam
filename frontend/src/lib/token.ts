import { deleteSecureValue, getSecureValue, setSecureValue } from "@/lib/session";

const TOKEN_KEY = "student-auth-token";
const USER_KEY = "student-auth-user";

export function readToken(): Promise<string | null> {
  return getSecureValue(TOKEN_KEY);
}

export function readUser(): Promise<string | null> {
  return getSecureValue(USER_KEY);
}

export function saveToken(token: string): Promise<void> {
  return setSecureValue(TOKEN_KEY, token);
}

export function saveUser(userJson: string): Promise<void> {
  return setSecureValue(USER_KEY, userJson);
}

export function clearSessionStorage(): Promise<void[]> {
  return Promise.all([deleteSecureValue(TOKEN_KEY), deleteSecureValue(USER_KEY)]);
}
