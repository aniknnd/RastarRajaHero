/**
 * Phone/password sign-in against the Niloymotors BBAppLive backend.
 *
 * The browser never talks to Niloymotors directly (the password would be
 * exposed and CORS would block it). Instead it POSTs to the standalone JSON
 * API's proxy endpoint, which runs the token -> user-login flow server-side:
 *
 *   POST /api/auth/login  { userName, password }
 *     -> { token, user }   (user = raw Niloymotors profile)
 *
 * The raw profile is mapped onto the app's `GoogleUser` shape so the rest of
 * the UI (which only needs id / name / email / picture) keeps working.
 */

import { logUserToDevTerminal, storeUser, type GoogleUser } from './googleAuth';

/** Same-origin `/api` in dev (Vite proxy) — override with VITE_API_BASE. */
export const API_BASE =
  (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '/api';

interface NiloyUser {
  Id?: number | string;
  UserName?: string;
  Name?: string;
  Email?: string;
  ProfilePhoto?: string;
  [key: string]: unknown;
}

interface AuthLoginResponse {
  token?: string;
  user?: NiloyUser;
  error?: string;
}

function mapUser(raw: NiloyUser, token: string): GoogleUser {
  const userName = raw.UserName || '';
  const phone = raw.MobileNumber ? String(raw.MobileNumber) : userName;
  return {
    id: String(raw.Id ?? userName),
    name: raw.Name || userName || 'Rider',
    email: raw.Email || '',
    phone: phone || undefined,
    picture: raw.ProfilePhoto || undefined,
    token,
  };
}

/**
 * Authenticate a rider with phone + password via the server proxy.
 * Resolves with the mapped user on success; throws with the server's message
 * on failure (bad credentials, unreachable API, etc.).
 */
export async function loginWithPhone(userName: string, password: string): Promise<GoogleUser> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName: userName.trim(), password }),
    });
  } catch (cause) {
    throw new Error(`সার্ভারে পৌঁছানো যায়নি (${API_BASE}/auth/login): ${cause instanceof Error ? cause.message : cause}`);
  }

  let data: AuthLoginResponse;
  try {
    data = (await response.json()) as AuthLoginResponse;
  } catch {
    throw new Error(`সার্ভারের উত্তর পড়া যায়নি (HTTP ${response.status})।`);
  }

  if (!response.ok || data.error || !data.token || !data.user) {
    const detail = data.error || `HTTP ${response.status}`;
    if (import.meta.env.DEV) console.error('[niloyAuth] login failed', response.status, data);
    throw new Error(`লগইন ব্যর্থ (${detail})। ইউজারনেম ও পাসওয়ার্ড যাচাই করুন।`);
  }

  const user = mapUser(data.user, data.token);
  storeUser(user);
  logUserToDevTerminal(user, 'sign-in');
  return user;
}