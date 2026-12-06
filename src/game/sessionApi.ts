/**
 * Records play sessions for the signed-in rider against our own JSON API so
 * that `GET /api/users/:id/details` can report who played, what they played and
 * how long. A session is opened when a ride starts and closed when it ends
 * (game over, restart, or the tab being closed mid-ride).
 *
 * The rider identity comes from the stored login (Google or Niloymotors phone).
 * If nobody is signed in, recording is a no-op — the login gate guarantees a
 * user exists before the game boots.
 */

import { loadStoredUser } from '../auth/googleAuth';
import { API_BASE } from '../auth/niloyAuth';

export interface RideStats {
  score?: number;
  distanceMeters?: number;
  wrecksCount?: number;
  pedKnockCount?: number;
  nearMissCount?: number;
  ruleBreakCount?: number;
  collectiblesCount?: number;
  angerMobCount?: number;
  driftScore?: number;
  combo?: number;
  lapCount?: number;
  wantedLevel?: number;
  gameOverReason?: string | null;
  bikeId?: string | null;
  environmentPreset?: string | null;
}

let currentSessionId: string | null = null;
let runStartedAt = 0;
let unloadBound = false;

function makeSessionId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  } catch {
    // Fall through to the manual id below.
  }
  return `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function bindUnload(): void {
  if (unloadBound || typeof window === 'undefined') return;
  unloadBound = true;
  window.addEventListener('beforeunload', () => {
    if (!currentSessionId) return;
    const user = loadStoredUser();
    if (!user) return;
    const timePlayedSec = Math.max(0, (Date.now() - runStartedAt) / 1000);
    const body = JSON.stringify({ userId: user.id, sessionId: currentSessionId, timePlayedSec });
    try {
      navigator.sendBeacon?.(`${API_BASE}/sessions/end`, new Blob([body], { type: 'application/json' }));
    } catch {
      // Best-effort only.
    }
  });
}

/** Open a new play session for the current rider. Returns the session id. */
export function startRideSession(bikeId: string | null, environmentPreset: string | null): string {
  const user = loadStoredUser();
  currentSessionId = makeSessionId();
  runStartedAt = Date.now();
  bindUnload();
  if (!user) return currentSessionId;

  void fetch(`${API_BASE}/sessions/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId: user.id,
      sessionId: currentSessionId,
      name: user.name,
      email: user.email,
      bikeId,
      environmentPreset,
    }),
  }).catch(() => {
    // Recording is best-effort; never block the game.
  });
  return currentSessionId;
}

/** Close the current play session with its time + stats (no-op if none open). */
export function endRideSession(timePlayedSec: number, stats: RideStats): void {
  if (!currentSessionId) return;
  const user = loadStoredUser();
  const sessionId = currentSessionId;
  currentSessionId = null;
  if (!user) return;

  void fetch(`${API_BASE}/sessions/end`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: user.id, sessionId, timePlayedSec, stats }),
  }).catch(() => {
    // Recording is best-effort; never block the game.
  });
}