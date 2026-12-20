import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getState,
  getCompactState,
  registerParticipant,
  deleteParticipant,
  drawWinners,
  flushDbNow,
  findParticipantByDevice,
  normalizeDeviceId,
  normalizeFingerprint,
  normalizeClientIp,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PUBLIC_MUSIC_DIR = path.join(ROOT_DIR, 'public', 'music');

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'DELETE'],
  },
});

app.use(cors());
app.use(express.json());

// Serve custom music folder (e.g. public/music/christmas.mp3)
if (!fs.existsSync(PUBLIC_MUSIC_DIR)) {
  fs.mkdirSync(PUBLIC_MUSIC_DIR, { recursive: true });
}
app.use('/music', express.static(PUBLIC_MUSIC_DIR));

function getLanIps() {
  const nets = os.networkInterfaces();
  const results = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      const familyV4 = net.family === 'IPv4' || net.family === 4;
      if (familyV4 && !net.internal) {
        results.push({ name, address: net.address });
      }
    }
  }
  // Prefer Wi-Fi / 192.168.x.x first
  results.sort((a, b) => {
    const aWifi = /wi-?fi|wlan/i.test(a.name) ? 0 : 1;
    const bWifi = /wi-?fi|wlan/i.test(b.name) ? 0 : 1;
    if (aWifi !== bWifi) return aWifi - bWifi;
    const aPrivate = a.address.startsWith('192.168.') ? 0 : 1;
    const bPrivate = b.address.startsWith('192.168.') ? 0 : 1;
    return aPrivate - bPrivate;
  });
  return results;
}

const BROADCAST_THROTTLE_MS = 250;
let broadcastTimer = null;
let broadcastImmediateScheduled = false;
let lastBroadcastAt = 0;

function emitCompactStateNow() {
  if (broadcastTimer) {
    clearTimeout(broadcastTimer);
    broadcastTimer = null;
  }
  broadcastImmediateScheduled = false;
  lastBroadcastAt = Date.now();
  io.emit('state:update', getCompactState());
}

function scheduleBroadcastState() {
  if (broadcastTimer || broadcastImmediateScheduled) {
    return;
  }
  const elapsed = Date.now() - lastBroadcastAt;
  if (elapsed >= BROADCAST_THROTTLE_MS) {
    broadcastImmediateScheduled = true;
    setImmediate(emitCompactStateNow);
  } else {
    broadcastTimer = setTimeout(emitCompactStateNow, BROADCAST_THROTTLE_MS - elapsed);
  }
}

const DEVICE_COOKIE_NAME = 'noel_device_id';
const DEVICE_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function parseCookies(req) {
  const header = req.headers?.cookie;
  if (!header) return {};
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isSecureRequest(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return Boolean(req.secure || forwardedProto === 'https');
}

function setDeviceCookie(req, res, deviceId) {
  const normalized = normalizeDeviceId(deviceId);
  if (!normalized) return;
  res.cookie(DEVICE_COOKIE_NAME, normalized, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureRequest(req),
    maxAge: DEVICE_COOKIE_MAX_AGE_MS,
    path: '/',
  });
}

// API Routes
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, time: Date.now() });
});

app.get('/api/info', (req, res) => {
  const ips = getLanIps();
  const primaryIp = ips[0]?.address || 'localhost';
  // If request comes from a non-localhost host (e.g. deployed domain or tunnel), use that host
  const reqHost = req.get('host');
  const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const isLocalRequest =
    !reqHost ||
    reqHost.startsWith('localhost') ||
    reqHost.startsWith('127.0.0.1');

  const baseUrl = isLocalRequest
    ? `http://${primaryIp}:${PORT}`
    : `${protocol}://${reqHost}`;

  res.json({
    lanIp: primaryIp,
    port: PORT,
    allIps: ips,
    isCloud: !isLocalRequest,
    registerUrl: `${baseUrl}/register`,
  });
});

app.get('/api/music-check', (_req, res) => {
  const audioExts = new Set(['.mp3', '.wav', '.ogg', '.m4a']);
  let files = [];
  if (fs.existsSync(PUBLIC_MUSIC_DIR)) {
    files = fs
      .readdirSync(PUBLIC_MUSIC_DIR)
      .filter((name) => audioExts.has(path.extname(name).toLowerCase()))
      .sort((a, b) => a.localeCompare(b));
  }
  const tracks = files.map((name) => `/music/${encodeURIComponent(name)}`);
  res.json({
    hasCustomMusic: tracks.length > 0,
    url: tracks[0] || null,
    tracks,
  });
});

app.get('/api/state', (_req, res) => {
  res.json(getState());
});

function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  const raw = forwarded || req.ip || req.socket?.remoteAddress || '';
  return normalizeClientIp(raw);
}

app.get('/api/my-registration', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const cookies = parseCookies(req);
  const cookieDeviceId = normalizeDeviceId(cookies[DEVICE_COOKIE_NAME]);
  const queryDeviceId = normalizeDeviceId(req.query?.deviceId);
  const queryFp = normalizeFingerprint(req.query?.fp);
  const clientIp = getClientIp(req);

  const match = findParticipantByDevice({
    deviceIds: [cookieDeviceId, queryDeviceId],
    hardwareFingerprint: queryFp,
    clientIp,
  });

  if (match) {
    setDeviceCookie(req, res, match.deviceId);
    return res.json({
      ok: true,
      registered: true,
      participant: match.participant,
      deviceId: match.deviceId,
    });
  }

  const activeDeviceId = cookieDeviceId || queryDeviceId || null;
  if (activeDeviceId) {
    setDeviceCookie(req, res, activeDeviceId);
  }
  return res.json({
    ok: true,
    registered: false,
    participant: null,
    deviceId: activeDeviceId,
  });
});

app.post('/api/register', (req, res) => {
  try {
    const {
      fullName,
      phone,
      dob,
      deviceId: bodyDeviceIdRaw,
      hardwareFingerprint: bodyFpRaw,
    } = req.body || {};
    const cookies = parseCookies(req);
    const cookieDeviceId = normalizeDeviceId(cookies[DEVICE_COOKIE_NAME]);
    const bodyDeviceId = normalizeDeviceId(bodyDeviceIdRaw);
    const hardwareFingerprint = normalizeFingerprint(bodyFpRaw);
    const clientIp = getClientIp(req);

    const result = registerParticipant({
      fullName,
      phone,
      dob,
      deviceIds: [cookieDeviceId, bodyDeviceId],
      hardwareFingerprint,
      clientIp,
    });
    setDeviceCookie(req, res, result.deviceId);
    res.json({
      ok: true,
      existing: result.existing,
      reason: result.reason,
      participant: result.participant,
      deviceId: result.deviceId,
    });
    if (!result.existing) {
      scheduleBroadcastState();
    }
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.delete('/api/participants/:id', (req, res) => {
  const removed = deleteParticipant(req.params.id);
  if (!removed) {
    return res.status(404).json({ ok: false, error: 'Không tìm thấy người dùng.' });
  }
  res.json({ ok: true });
  scheduleBroadcastState();
});

app.post('/api/spin', (req, res) => {
  try {
    const { count } = req.body || {};
    const winners = drawWinners(count);
    const state = getCompactState();
    res.json({ ok: true, winners, state });
    if (broadcastTimer) {
      clearTimeout(broadcastTimer);
      broadcastTimer = null;
    }
    if (!broadcastImmediateScheduled) {
      broadcastImmediateScheduled = true;
      setImmediate(emitCompactStateNow);
    }
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// Socket.IO connection
io.on('connection', (socket) => {
  socket.emit('state:update', getCompactState());
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIps();
  const lanIp = ips[0]?.address || 'localhost';
  console.log(`\n🎄 NOEL Lucky Wheel Server đang chạy!`);
  console.log(`   - Màn hình vòng quay:  http://localhost:${PORT}`);
  console.log(`   - Link QR (cùng WiFi): http://${lanIp}:${PORT}/register\n`);
});

let shuttingDown = false;
async function handleShutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  await flushDbNow();
  process.exit(0);
}
process.on('SIGINT', handleShutdown);
process.on('SIGTERM', handleShutdown);
