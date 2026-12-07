/**
 * Tiny dependency-free JSON API for DTA rider profiles + play sessions.
 *
 *   npm run api       # starts on http://127.0.0.1:8787
 *
 * Endpoints (all under /api):
 *   POST   /api/users               upsert rider identity
 *   POST   /api/sessions/start      begin a ride
 *   POST   /api/sessions/end        finish a ride + store its stats
 *   GET    /api/users               list riders (dev inspection)
 *   GET    /api/users/details        ALL riders' full history (no id needed)
 *   GET    /api/users/:id           one rider with sessions + totals
 *   GET    /api/users/:id/details    full profile: identifiers, games played, time played
 *   GET    /api/health               simple health check
 *   POST   /api/auth/login           proxy: token -> user-login (Niloymotors)
 *
 * Records live in data/users.json (gitignored).
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.API_PORT || 8787);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'users.json');
const CORS_ORIGIN = process.env.API_CORS_ORIGIN || '*';

// Niloymotors BBAppLive auth backend (token -> user-login flow).
const AUTH_BASE =
  process.env.DTA_AUTH_BASE ||
  'https://www.niloymotors.com/BBAppLive/api/bb_app_H2D6RE2FDG58/bb_vEgRE6jR45sE676';
const AUTH_PASSKEY = process.env.DTA_AUTH_PASSKEY || '0714010';

function readDb() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' && Array.isArray(parsed.users) ? parsed : { users: [] };
  } catch {
    return { users: [] };
  }
}

function writeDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': CORS_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let text = '';
    req.on('data', (chunk) => {
      text += chunk.toString();
      if (text.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function findUser(db, id) {
  return db.users.find((u) => u.id === id);
}

function makeUser(id, body = {}) {
  return {
    id,
    name: body.name || '',
    email: body.email || '',
    picture: body.picture || null,
    phone: body.phone || null,
    provider: body.provider || 'google',
    createdAt: body.createdAt || new Date().toISOString(),
    lastSeenAt: new Date().toISOString(),
    rides: 0,
    totalTimePlayedSec: 0,
    totalScore: 0,
    lastPlayedAt: null,
    sessions: [],
  };
}

function numeric(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

/** Log an auth attempt to both the terminal and data/auth.log (gitignored). */
function authLog(message) {
  console.log(message);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(path.join(DATA_DIR, 'auth.log'), `${new Date().toISOString()} ${message}\n`);
  } catch {
    // Logging is best-effort.
  }
}

/**
 * Normalize a phone-style username to the local Bangladeshi form the Niloymotors
 * API expects: strip spaces/dashes/parentheses and a leading +, then convert a
 * `880` country code to a leading `0` (e.g. +8801540656979 -> 01540656979).
 * Non-numeric usernames are returned unchanged.
 */
function normalizeUserName(raw) {
  const trimmed = String(raw).trim().replace(/[\s\-()]/g, '');
  const digits = trimmed.replace(/^\+/, '').replace(/^00/, '');
  if (!/^\d+$/.test(digits)) return trimmed;
  if (digits.startsWith('880')) return `0${digits.slice(3)}`;
  return digits;
}

/**
 * Run the Niloymotors auth flow server-side:
 *   1. POST /login           {userName, password}      -> { Token, ... }
 *   2. POST /user-login?...  Authorization: Bearer <Token>  -> user detail payload
 * Returns { status, payload } so the caller can forward it verbatim.
 */
async function proxyLogin(body = {}) {
  const userName = normalizeUserName(typeof body.userName === 'string' ? body.userName : '');
  const password = typeof body.password === 'string' ? body.password : '';
  const passKey =
    typeof body.passKey === 'string' && body.passKey.trim() ? body.passKey.trim() : AUTH_PASSKEY;

  if (!userName || !password) {
    return { status: 400, payload: { error: 'userName and password are required' } };
  }

  authLog(`[auth] login attempt userName="${userName}" passwordLength=${password.length}`);

  let tokenData;
  try {
    const tokenRes = await fetch(`${AUTH_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName, password }),
    });
    tokenData = await tokenRes.json();
  } catch {
    return { status: 502, payload: { error: 'Token service unreachable', stage: 'token' } };
  }

  const token = tokenData && tokenData.Token;
  if (tokenData?.IsError || !token) {
    authLog(`[auth] token stage failed: ${tokenData?.Msg || tokenData?.Message || 'no token'}`);
    return {
      status: 401,
      payload: { error: tokenData?.Msg || tokenData?.Message || 'Authentication failed', stage: 'token' },
    };
  }

  const query = new URLSearchParams({ passKey, userName, password, api_key: token });
  let loginData;
  try {
    const loginRes = await fetch(`${AUTH_BASE}/user-login?${query.toString()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: '{}',
    });
    loginData = await loginRes.json();
    if (loginRes.status >= 400 || loginData?.IsError) {
      authLog(`[auth] user-login stage failed (HTTP ${loginRes.status}): ${loginData?.Msg || loginData?.Message || 'denied'}`);
      return {
        status: 502,
        payload: { error: loginData?.Msg || loginData?.Message || 'Login failed', stage: 'user-login' },
      };
    }
  } catch {
    return { status: 502, payload: { error: 'Login service unreachable', stage: 'user-login' } };
  }

  authLog(`[auth] login success userName="${userName}" name="${loginData?.Name || ''}"`);

  // Persist the rider into our own DB so /api/users/:id/details works after login.
  const localId = String(loginData?.Id ?? userName);
  const db = readDb();
  let local = findUser(db, localId);
  if (!local) {
    local = makeUser(localId, {
      name: loginData?.Name || '',
      email: loginData?.Email || '',
      picture: loginData?.ProfilePhoto || null,
      phone: loginData?.MobileNumber || userName,
      provider: 'niloy',
    });
    db.users.push(local);
  } else {
    if (loginData?.Name) local.name = loginData.Name;
    if (loginData?.Email) local.email = loginData.Email;
    if (loginData?.ProfilePhoto) local.picture = loginData.ProfilePhoto;
    if (loginData?.MobileNumber) local.phone = loginData.MobileNumber;
    local.lastSeenAt = new Date().toISOString();
  }
  writeDb(db);

  return { status: 200, payload: { token, user: loginData, localUserId: localId } };
}

function round(value, places = 2) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

/**
 * Aggregate a rider record into a full "user details" profile:
 * every identifier we store, the games they played (grouped by bike + world),
 * and how much time they spent playing (totals + per-game + per-ride stats).
 */
function buildUserDetails(user) {
  const sessions = Array.isArray(user.sessions) ? user.sessions : [];
  const finished = sessions.filter((s) => s && s.endedAt);

  const totalTimePlayedSec = finished.reduce((sum, s) => sum + numeric(s.timePlayedSec), 0);
  const totalScore = finished.reduce((sum, s) => sum + numeric(s.stats && s.stats.score), 0);

  const rideTimes = finished.map((s) => numeric(s.timePlayedSec));
  const longestRideSec = rideTimes.length ? Math.max(...rideTimes) : 0;
  const shortestRideSec = rideTimes.length ? Math.min(...rideTimes) : 0;
  const averageSecPerRide = finished.length ? totalTimePlayedSec / finished.length : 0;

  const gamesByKey = new Map();
  for (const session of finished) {
    const stats = session.stats || {};
    const bikeId = stats.bikeId || session.bikeId || null;
    const environmentPreset = stats.environmentPreset || session.environmentPreset || null;
    const key = `${bikeId || 'unknown'}::${environmentPreset || 'unknown'}`;
    let game = gamesByKey.get(key);
    if (!game) {
      game = {
        bikeId,
        environmentPreset,
        rides: 0,
        totalTimePlayedSec: 0,
        totalScore: 0,
        bestScore: 0,
        lastPlayedAt: null,
      };
      gamesByKey.set(key, game);
    }
    game.rides += 1;
    game.totalTimePlayedSec += numeric(session.timePlayedSec);
    game.totalScore += numeric(stats.score);
    game.bestScore = Math.max(game.bestScore, numeric(stats.score));
    if (!game.lastPlayedAt || session.endedAt > game.lastPlayedAt) game.lastPlayedAt = session.endedAt;
  }

  const games = [...gamesByKey.values()]
    .map((g) => ({ ...g, totalTimePlayedSec: round(g.totalTimePlayedSec) }))
    .sort((a, b) => b.totalTimePlayedSec - a.totalTimePlayedSec);

  return {
    identifiers: {
      id: user.id,
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || null,
      picture: user.picture || null,
      provider: user.provider || 'google',
    },
    account: {
      createdAt: user.createdAt || null,
      lastSeenAt: user.lastSeenAt || null,
      lastPlayedAt: user.lastPlayedAt || null,
    },
    played: {
      games,
      distinctGames: games.length,
      totalRides: finished.length,
      totalTimePlayedSec: round(totalTimePlayedSec),
      totalScore,
    },
    timePlayed: {
      totalSec: round(totalTimePlayedSec),
      totalMinutes: round(totalTimePlayedSec / 60),
      totalHours: round(totalTimePlayedSec / 3600),
      averageSecPerRide: round(averageSecPerRide),
      longestRideSec: round(longestRideSec),
      shortestRideSec: round(shortestRideSec),
    },
    sessions: finished.map((s) => ({
      sessionId: s.sessionId,
      startedAt: s.startedAt,
      endedAt: s.endedAt,
      timePlayedSec: round(numeric(s.timePlayedSec)),
      bikeId: (s.stats && s.stats.bikeId) || s.bikeId || null,
      environmentPreset: (s.stats && s.stats.environmentPreset) || s.environmentPreset || null,
      score: numeric(s.stats && s.stats.score),
    })),
  };
}

/**
 * Aggregate headline numbers from per-user details. `playersPlayed` counts the
 * distinct people who have actually finished at least one ride (not just signed
 * in), which is what "how many people played the game" means.
 */
function buildSummary(details) {
  let playersPlayed = 0;
  let totalRides = 0;
  let totalTimePlayedSec = 0;
  let totalScore = 0;
  for (const d of details) {
    if (d.played.totalRides > 0) playersPlayed += 1;
    totalRides += d.played.totalRides;
    totalTimePlayedSec += d.timePlayed.totalSec;
    totalScore += d.played.totalScore;
  }
  return {
    totalUsers: details.length,
    playersPlayed,
    totalRides,
    totalTimePlayedSec: round(totalTimePlayedSec),
    totalScore,
  };
}

async function handle(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/\/$/, '') || '/';

  if (req.method === 'OPTIONS') {
    send(res, 204, {});
    return;
  }

  if (req.method === 'POST' && pathname === '/api/auth/login') {
    const body = await readBody(req);
    const result = await proxyLogin(body);
    send(res, result.status, result.payload);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    send(res, 200, { ok: true, users: readDb().users.length });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/users') {
    send(res, 200, { users: readDb().users });
    return;
  }

  // No-identifier feed: every user's full history (who / what / how long) in a
  // single call, for consumers that don't know any specific user id.
  if (req.method === 'GET' && (pathname === '/api/users/details' || pathname === '/api/history')) {
    const users = readDb().users;
    const details = users.map((u) => buildUserDetails(u));
    send(res, 200, {
      summary: buildSummary(details),
      count: users.length,
      generatedAt: new Date().toISOString(),
      users: details,
    });
    return;
  }

  // Lightweight stats: how many people have actually played, plus totals.
  if (req.method === 'GET' && pathname === '/api/stats') {
    const users = readDb().users;
    send(res, 200, { ...buildSummary(users.map((u) => buildUserDetails(u))), generatedAt: new Date().toISOString() });
    return;
  }

  const userMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
  if (req.method === 'GET' && userMatch) {
    const user = findUser(readDb(), decodeURIComponent(userMatch[1]));
    if (!user) {
      send(res, 404, { error: 'User not found' });
      return;
    }
    send(res, 200, user);
    return;
  }

  const detailsMatch = pathname.match(/^\/api\/users\/([^/]+)\/details$/);
  if (req.method === 'GET' && detailsMatch) {
    const user = findUser(readDb(), decodeURIComponent(detailsMatch[1]));
    if (!user) {
      send(res, 404, { error: 'User not found' });
      return;
    }
    send(res, 200, buildUserDetails(user));
    return;
  }

  if (req.method === 'POST' && pathname === '/api/users') {
    const body = await readBody(req);
    if (typeof body.id !== 'string' || !body.id.trim()) {
      send(res, 400, { error: 'id is required' });
      return;
    }
    const db = readDb();
    let user = findUser(db, body.id);
    if (!user) {
      user = makeUser(body.id, body);
      db.users.push(user);
    } else {
      for (const key of ['name', 'email', 'picture', 'phone', 'provider']) {
        if (body[key] !== undefined && body[key] !== null && body[key] !== '') user[key] = body[key];
      }
      user.lastSeenAt = new Date().toISOString();
    }
    writeDb(db);
    send(res, 200, user);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/sessions/start') {
    const body = await readBody(req);
    if (typeof body.userId !== 'string' || !body.userId || typeof body.sessionId !== 'string' || !body.sessionId) {
      send(res, 400, { error: 'userId and sessionId are required' });
      return;
    }
    const db = readDb();
    let user = findUser(db, body.userId);
    if (!user) {
      user = makeUser(body.userId, { name: body.name, email: body.email });
      db.users.push(user);
    }
    if (user.sessions.some((s) => s.sessionId === body.sessionId)) {
      send(res, 200, { sessionId: body.sessionId });
      return;
    }
    user.sessions.push({
      sessionId: body.sessionId,
      startedAt: body.startedAt || new Date().toISOString(),
      endedAt: null,
      bikeId: body.bikeId || null,
      environmentPreset: body.environmentPreset || null,
      timePlayedSec: 0,
      stats: null,
    });
    user.lastSeenAt = new Date().toISOString();
    writeDb(db);
    send(res, 200, { sessionId: body.sessionId });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/sessions/end') {
    const body = await readBody(req);
    if (typeof body.userId !== 'string' || typeof body.sessionId !== 'string') {
      send(res, 400, { error: 'userId and sessionId are required' });
      return;
    }
    const db = readDb();
    const user = findUser(db, body.userId);
    if (!user) {
      send(res, 404, { error: 'User not found' });
      return;
    }
    const session = user.sessions.find((s) => s.sessionId === body.sessionId);
    if (!session) {
      send(res, 404, { error: 'Session not found' });
      return;
    }
    if (!session.endedAt) {
      const stats = body.stats && typeof body.stats === 'object' ? body.stats : {};
      session.endedAt = body.endedAt || new Date().toISOString();
      session.timePlayedSec = numeric(body.timePlayedSec);
      session.stats = {
        score: numeric(stats.score),
        distanceMeters: numeric(stats.distanceMeters),
        wrecksCount: numeric(stats.wrecksCount),
        pedKnockCount: numeric(stats.pedKnockCount),
        nearMissCount: numeric(stats.nearMissCount),
        ruleBreakCount: numeric(stats.ruleBreakCount),
        collectiblesCount: numeric(stats.collectiblesCount),
        angerMobCount: numeric(stats.angerMobCount),
        driftScore: numeric(stats.driftScore),
        combo: numeric(stats.combo),
        lapCount: numeric(stats.lapCount),
        wantedLevel: numeric(stats.wantedLevel),
        gameOverReason: stats.gameOverReason || null,
        bikeId: stats.bikeId || session.bikeId,
        environmentPreset: stats.environmentPreset || session.environmentPreset,
      };
      user.rides += 1;
      user.totalTimePlayedSec += session.timePlayedSec;
      user.totalScore += session.stats.score;
      user.lastPlayedAt = session.endedAt;
      user.lastSeenAt = new Date().toISOString();
      writeDb(db);
    }
    send(res, 200, session);
    return;
  }

  send(res, 404, { error: 'Not found' });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    const message = error instanceof Error ? error.message : 'Server error';
    if (!res.headersSent) send(res, message === 'Invalid JSON body' || message === 'Payload too large' ? 400 : 500, { error: message });
    else res.end();
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`DTA user API listening on http://127.0.0.1:${PORT}/api  (data: ${DATA_FILE})`);
});
