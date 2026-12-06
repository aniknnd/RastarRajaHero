/**
 * Google Identity Services (GIS) helpers for the one-click sign-in gate.
 *
 * The app is a browser-only game, so the ID token returned by Google is
 * decoded here purely to display the rider's name/avatar and to persist a
 * lightweight session. For a server-backed / security-critical app you must
 * verify the token's signature on a backend (or via Google's tokeninfo
 * endpoint) before trusting its claims.
 */

const SESSION_KEY = 'dta_google_user_v1';
const GIS_SCRIPT_ID = 'dta-gis-script';

export interface GoogleUser {
  /** Google's stable account id (`sub` claim). */
  id: string;
  name: string;
  email: string;
  picture?: string;
  /** Phone number, when the rider signed in with one (Niloymotors login). */
  phone?: string;
  /** Niloymotors JWT from the server proxy (phone login only). */
  token?: string;
}

interface IdTokenClaims {
  aud?: string;
  sub?: string;
  name?: string;
  email?: string;
  picture?: string;
  exp?: number;
}

interface GisIdApi {
  initialize: (options: {
    client_id: string;
    callback: (response: { credential: string; select_by?: string }) => void;
    ux_mode?: 'popup' | 'redirect';
    /** Returning users with one Google session are signed in without the chooser. */
    auto_select?: boolean;
    use_fedcm_for_button?: boolean;
    button_auto_select?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
  /** One Tap / automatic sign-in — must be called on page load, not on a click. */
  prompt: (callback?: (notification: unknown) => void) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GisIdApi } };
  }
}

/** Client ID from Vite env. Empty string means "demo mode" (no real sign-in). */
export function getGoogleClientId(): string {
  const raw = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  return typeof raw === 'string' ? raw.trim() : '';
}

/** Load the official GIS script once, resolving when `window.google` is ready. */
export function loadGoogleIdentityScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    let script = document.getElementById(GIS_SCRIPT_ID) as HTMLScriptElement | null;

    if (!script) {
      script = document.createElement('script');
      script.id = GIS_SCRIPT_ID;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    if (script.dataset.ready === 'true') {
      if (window.google?.accounts?.id) resolve();
      else reject(new Error('Google login is unavailable'));
      return;
    }

    script.addEventListener(
      'load',
      () => {
        script!.dataset.ready = 'true';
        if (window.google?.accounts?.id) resolve();
        else reject(new Error('Google login is unavailable'));
      },
      { once: true },
    );
    script.addEventListener('error', () => reject(new Error('Could not load Google login')), { once: true });
  });
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Turn Google's JWT credential into a displayable user. Also checks that the
 * token was issued for this site's Client ID and has not expired.
 */
export function parseGoogleCredential(credential: string, clientId: string): GoogleUser {
  const parts = credential.split('.');
  if (parts.length !== 3) throw new Error('Invalid Google sign-in response');

  let claims: IdTokenClaims;
  try {
    claims = JSON.parse(decodeBase64Url(parts[1])) as IdTokenClaims;
  } catch {
    throw new Error('Invalid Google sign-in response');
  }

  if (!claims.sub || !claims.email) throw new Error('Google account details were incomplete');
  if (claims.aud && claims.aud !== clientId) throw new Error('This Google login is for a different website');
  if (claims.exp && claims.exp * 1000 <= Date.now()) throw new Error('Google sign-in expired — please try again');

  return {
    id: claims.sub,
    name: claims.name || claims.email.split('@')[0],
    email: claims.email,
    picture: claims.picture,
  };
}

export function loadStoredUser(): GoogleUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GoogleUser;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.email !== 'string') return null;
    // Demo sessions are no longer supported — drop any that were persisted.
    if (parsed.id === 'demo-rider' || parsed.email === 'demo@rastaraja.local') {
      clearStoredUser();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function storeUser(user: GoogleUser): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } catch {
    // Private browsing / blocked storage — session just won't persist.
  }
}

export function clearStoredUser(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing to do.
  }
}

/**
 * Dev-only: mirror the rider's Google identifiers into the `npm run dev`
 * terminal (via a tiny Vite middleware). No-ops in production builds.
 */
export function logUserToDevTerminal(
  user: GoogleUser,
  event: 'sign-in' | 'session-restored' | 'demo'
): void {
  if (!import.meta.env.DEV || typeof fetch === 'undefined') return;
  void fetch(`${import.meta.env.BASE_URL}__dta_user_log`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event,
      name: user.name,
      email: user.email,
      id: user.id,
      phone: user.phone ?? null,
      picture: user.picture ?? null,
    }),
  }).catch(() => {
    // Dev logging is best-effort; never block the game on it.
  });
}
