import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT_DIR, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const RIGGED_CONFIG_PATH = path.join(ROOT_DIR, 'rigged-config.json');

let memDb = null;
let stateVersion = 1;
let cachedFullState = null;
let cachedCompactState = null;

let isWriting = false;
let writePending = false;
let activeWritePromise = null;

let cachedRiggedEnvRaw = null;
let cachedRiggedEnvValue = null;
let cachedRiggedMtimeMs = null;
let cachedRiggedFileValue = { enabled: false, targets: [] };

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ participants: [] }, null, 2), 'utf-8');
  }
}

export function normalizePhone(phone = '') {
  let cleaned = String(phone).replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+84')) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.startsWith('84') && cleaned.length >= 10) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
}

function ensureLoaded() {
  if (memDb !== null) {
    return memDb;
  }
  ensureDataDir();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.participants)) {
      memDb = { participants: [] };
    } else {
      memDb = parsed;
    }
  } catch {
    memDb = { participants: [] };
  }
  return memDb;
}

async function runWriteLoop() {
  isWriting = true;
  try {
    do {
      writePending = false;
      const snapshot = JSON.stringify(memDb, null, 2);
      const tmpPath = `${DB_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, snapshot, 'utf-8');
      try {
        await fs.promises.rename(tmpPath, DB_PATH);
      } catch (renameErr) {
        if (renameErr.code === 'EPERM' || renameErr.code === 'EBUSY' || renameErr.code === 'EACCES') {
          await fs.promises.copyFile(tmpPath, DB_PATH);
          await fs.promises.unlink(tmpPath).catch(() => {});
        } else {
          throw renameErr;
        }
      }
    } while (writePending);
  } catch (err) {
    console.error('[store] Lỗi ghi dữ liệu db.json:', err.message);
  } finally {
    isWriting = false;
    activeWritePromise = null;
  }
}

function scheduleSaveDb() {
  if (isWriting) {
    writePending = true;
    return;
  }
  activeWritePromise = runWriteLoop();
}

export function flushDbNow() {
  return activeWritePromise || Promise.resolve();
}

function markDirty() {
  stateVersion += 1;
  cachedFullState = null;
  cachedCompactState = null;
  scheduleSaveDb();
}

function loadRiggedConfig() {
  try {
    if (process.env.RIGGED_CONFIG && process.env.RIGGED_CONFIG.trim()) {
      const envRaw = process.env.RIGGED_CONFIG.trim();
      if (envRaw !== cachedRiggedEnvRaw) {
        const parsed = JSON.parse(envRaw);
        cachedRiggedEnvRaw = envRaw;
        cachedRiggedEnvValue = {
          enabled: Boolean(parsed.enabled),
          targets: Array.isArray(parsed.targets) ? parsed.targets : [],
          under18WinRate:
            typeof parsed.under18WinRate === 'number' ? parsed.under18WinRate : undefined,
        };
      }
      return cachedRiggedEnvValue;
    }

    let stat;
    try {
      stat = fs.statSync(RIGGED_CONFIG_PATH);
    } catch {
      cachedRiggedMtimeMs = null;
      cachedRiggedFileValue = { enabled: false, targets: [] };
      return cachedRiggedFileValue;
    }

    if (stat.mtimeMs !== cachedRiggedMtimeMs) {
      const raw = fs.readFileSync(RIGGED_CONFIG_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      cachedRiggedMtimeMs = stat.mtimeMs;
      cachedRiggedFileValue = {
        enabled: Boolean(parsed.enabled),
        targets: Array.isArray(parsed.targets) ? parsed.targets : [],
        under18WinRate:
          typeof parsed.under18WinRate === 'number' ? parsed.under18WinRate : undefined,
      };
    }
    return cachedRiggedFileValue;
  } catch (err) {
    console.error('[rigged-config] Lỗi đọc cấu hình rigged-config:', err.message);
    return { enabled: false, targets: [] };
  }
}

function generateUniqueCode(existingCodes) {
  for (let attempt = 0; attempt < 5000; attempt++) {
    const num = Math.floor(10000 + Math.random() * 90000);
    const code = `NOEL${num}`;
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  // Fallback if somehow exhausted
  const fallback = String(Date.now()).slice(-5);
  return `NOEL${fallback}`;
}

export function normalizeDeviceId(raw) {
  const val = String(raw || '').trim();
  if (!/^[a-zA-Z0-9_-]{12,128}$/.test(val)) {
    return null;
  }
  return val;
}

export function normalizeFingerprint(raw) {
  const val = String(raw || '').trim();
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(val)) {
    return null;
  }
  return val;
}

export function normalizeClientIp(raw) {
  const first = String(raw || '').split(',')[0].trim().toLowerCase();
  if (!first) return null;
  const cleaned = first.startsWith('::ffff:') ? first.slice(7) : first;
  if (!cleaned || cleaned.length > 64) return null;
  return cleaned;
}

function isPrivateLanDeviceIp(ip) {
  if (!ip) return false;
  if (ip === '127.0.0.1' || ip === '::1') return false;
  if (ip.startsWith('192.168.') || ip.startsWith('10.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  return false;
}

export function normalizeVietnameseName(raw = '') {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collapseRepeatedChars(str) {
  return String(str || '').replace(/(.)\1+/g, '$1');
}

function sameCharHistogram(a, b) {
  if (a.length !== b.length) return false;
  const counts = new Map();
  for (let i = 0; i < a.length; i++) {
    counts.set(a[i], (counts.get(a[i]) || 0) + 1);
  }
  for (let i = 0; i < b.length; i++) {
    const c = counts.get(b[i]);
    if (!c) return false;
    if (c === 1) counts.delete(b[i]);
    else counts.set(b[i], c - 1);
  }
  return counts.size === 0;
}

function canPartitionWithTokens(targetCompact, tokens) {
  if (!targetCompact || !Array.isArray(tokens) || tokens.length === 0 || tokens.length > 7) {
    return false;
  }
  const totalLen = tokens.reduce((sum, t) => sum + t.length, 0);
  if (totalLen !== targetCompact.length) return false;
  if (!sameCharHistogram(targetCompact, tokens.join(''))) return false;

  const used = new Array(tokens.length).fill(false);
  function dfs(pos) {
    if (pos === targetCompact.length) return true;
    const triedAtPos = new Set();
    for (let i = 0; i < tokens.length; i++) {
      if (used[i]) continue;
      const tok = tokens[i];
      if (!tok || triedAtPos.has(tok)) continue;
      if (targetCompact.startsWith(tok, pos)) {
        triedAtPos.add(tok);
        used[i] = true;
        if (dfs(pos + tok.length)) return true;
        used[i] = false;
      }
    }
    return false;
  }

  return dfs(0);
}

export function isSamePersonNameVariant(nameA, nameB) {
  const normA = normalizeVietnameseName(nameA);
  const normB = normalizeVietnameseName(nameB);
  if (!normA || !normB) return false;

  const tokensA = normA.split(' ').filter(Boolean);
  const tokensB = normB.split(' ').filter(Boolean);
  const compactA = tokensA.join('');
  const compactB = tokensB.join('');

  // 1. Exact compact match (handles accent stripping, case, punctuation, concatenation: "Lê Trung Hiếu" vs "lê trunghieu")
  if (compactA === compactB) return true;

  // 2. Repeated-letter compact match (handles "le trung hieuu", "lee trung hieu")
  const collapsedCompactA = collapseRepeatedChars(compactA);
  const collapsedCompactB = collapseRepeatedChars(compactB);
  if (collapsedCompactA === collapsedCompactB) return true;

  // 3. Reordered tokens match (handles "Lê Trung Hiếu" vs "hieu trung le", "hiếu lê trung")
  const sortedA = [...tokensA].sort().join('|');
  const sortedB = [...tokensB].sort().join('|');
  if (sortedA === sortedB) return true;

  const collapsedTokensA = tokensA.map(collapseRepeatedChars);
  const collapsedTokensB = tokensB.map(collapseRepeatedChars);
  if ([...collapsedTokensA].sort().join('|') === [...collapsedTokensB].sort().join('|')) {
    return true;
  }

  // 4. Concatenated + reordered token permutation match (handles "hieutrungle", "trunghieule", "hieu letrung")
  if (
    compactA.length === compactB.length &&
    (canPartitionWithTokens(compactB, tokensA) || canPartitionWithTokens(compactA, tokensB))
  ) {
    return true;
  }

  // 5. Concatenated + reordered + repeated-letter match (handles "hieutrungleee")
  if (
    collapsedCompactA.length === collapsedCompactB.length &&
    (canPartitionWithTokens(collapsedCompactB, collapsedTokensA) ||
      canPartitionWithTokens(collapsedCompactA, collapsedTokensB))
  ) {
    return true;
  }

  return false;
}

function toPublicParticipant(p) {
  if (!p) return null;
  return {
    id: p.id,
    code: p.code,
    fullName: p.fullName,
    phone: p.phone,
    dob: p.dob,
    registeredAt: p.registeredAt,
    hasWon: Boolean(p.hasWon),
    wonAt: p.wonAt || null,
  };
}

function buildStateCaches() {
  const db = ensureLoaded();
  const participants = [...db.participants]
    .sort((a, b) => Date.parse(b.registeredAt) - Date.parse(a.registeredAt))
    .map(toPublicParticipant);
  const eligible = participants.filter((p) => !p.hasWon);
  const winners = participants
    .filter((p) => p.hasWon)
    .sort((a, b) => Date.parse(b.wonAt || 0) - Date.parse(a.wonAt || 0));

  cachedFullState = {
    version: stateVersion,
    participants,
    eligible,
    winners,
    totalCount: participants.length,
    eligibleCount: eligible.length,
    winnerCount: winners.length,
  };

  cachedCompactState = {
    version: stateVersion,
    participants,
    totalCount: participants.length,
    eligibleCount: eligible.length,
    winnerCount: winners.length,
  };
}

function findMatchingDeviceParticipant(db, { deviceIds = [], hardwareFingerprint = null, clientIp = null }) {
  const validIds = [...new Set((deviceIds || []).map(normalizeDeviceId).filter(Boolean))];
  const fp = normalizeFingerprint(hardwareFingerprint);
  const ip = normalizeClientIp(clientIp);

  // 1. Direct deviceId match (HttpOnly cookie / localStorage / IndexedDB)
  if (validIds.length > 0) {
    const byId = db.participants.find((p) => p.deviceId && validIds.includes(p.deviceId));
    if (byId) return byId;
  }

  // 2. Cross-browser / Incognito match on same device via Hardware Fingerprint + IP
  if (fp && ip) {
    const byFpAndIp = db.participants.find(
      (p) => p.hardwareFingerprint === fp && p.clientIp === ip
    );
    if (byFpAndIp) return byFpAndIp;
  }

  // 3. On local Wi-Fi LAN, each phone has its own private IP -> lock across all browsers/incognito
  if (isPrivateLanDeviceIp(ip)) {
    const byLanIp = db.participants.find((p) => p.clientIp === ip);
    if (byLanIp) return byLanIp;
  }

  return null;
}

export function findParticipantByDevice(opts = {}) {
  const normalizedOpts = Array.isArray(opts) ? { deviceIds: opts } : opts || {};
  const db = ensureLoaded();
  const found = findMatchingDeviceParticipant(db, normalizedOpts);
  if (!found) {
    return null;
  }
  return {
    participant: toPublicParticipant(found),
    deviceId: found.deviceId || null,
  };
}

export function getState() {
  if (!cachedFullState) {
    buildStateCaches();
  }
  return cachedFullState;
}

export function getCompactState() {
  if (!cachedCompactState) {
    buildStateCaches();
  }
  return cachedCompactState;
}

export function normalizeAndValidateDob(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;

  let day;
  let month;
  let year;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const dmyMatch = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(trimmed);

  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    month = parseInt(isoMatch[2], 10);
    day = parseInt(isoMatch[3], 10);
  } else if (dmyMatch) {
    day = parseInt(dmyMatch[1], 10);
    month = parseInt(dmyMatch[2], 10);
    year = parseInt(dmyMatch[3], 10);
  } else {
    return null;
  }

  const currentYear = new Date().getFullYear();
  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > currentYear) {
    return null;
  }

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day ||
    d.getTime() > Date.now()
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function registerParticipant({
  fullName,
  phone,
  dob,
  deviceIds = [],
  hardwareFingerprint = null,
  clientIp = null,
}) {
  const trimmedName = String(fullName || '').trim();
  const normalizedPhone = normalizePhone(phone);
  const trimmedDob = String(dob || '').trim();
  const validDeviceIds = [...new Set((deviceIds || []).map(normalizeDeviceId).filter(Boolean))];
  const fp = normalizeFingerprint(hardwareFingerprint);
  const ip = normalizeClientIp(clientIp);

  if (!trimmedName || trimmedName.length < 2) {
    throw new Error('Vui lòng nhập họ và tên hợp lệ.');
  }
  if (!/^0\d{8,10}$/.test(normalizedPhone)) {
    throw new Error('Số điện thoại không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0).');
  }
  if (!trimmedDob) {
    throw new Error('Vui lòng nhập ngày tháng năm sinh.');
  }
  const normalizedDob = normalizeAndValidateDob(trimmedDob);
  if (!normalizedDob) {
    throw new Error('Ngày sinh không hợp lệ (định dạng dd/mm/yyyy).');
  }

  const db = ensureLoaded();

  // 1. Check device lock (cookie/storage deviceId + cross-browser hardwareFingerprint/IP)
  const existingByDevice = findMatchingDeviceParticipant(db, {
    deviceIds: validDeviceIds,
    hardwareFingerprint: fp,
    clientIp: ip,
  });
  if (existingByDevice) {
    if (!existingByDevice.deviceId) {
      existingByDevice.deviceId = validDeviceIds[0] || crypto.randomUUID();
      markDirty();
    }
    return {
      existing: true,
      reason: 'device',
      participant: toPublicParticipant(existingByDevice),
      deviceId: existingByDevice.deviceId,
    };
  }

  // 2. Check duplicate phone number
  const existingByPhone = db.participants.find((p) => normalizePhone(p.phone) === normalizedPhone);
  if (existingByPhone) {
    if (existingByPhone.deviceId && !validDeviceIds.includes(existingByPhone.deviceId)) {
      throw new Error('Số điện thoại này đã được đăng ký trước đó. Vui lòng kiểm tra lại số điện thoại!');
    }
    if (!existingByPhone.deviceId) {
      existingByPhone.deviceId = validDeviceIds[0] || crypto.randomUUID();
      if (fp && !existingByPhone.hardwareFingerprint) existingByPhone.hardwareFingerprint = fp;
      if (ip && !existingByPhone.clientIp) existingByPhone.clientIp = ip;
      markDirty();
    }
    return {
      existing: true,
      reason: 'device',
      participant: toPublicParticipant(existingByPhone),
      deviceId: existingByPhone.deviceId,
    };
  }

  // 3. Check Vietnamese name variants (accent-stripped, concatenated, reordered, repeated chars)
  const existingByName = db.participants.find((p) => isSamePersonNameVariant(p.fullName, trimmedName));
  if (existingByName) {
    throw new Error('Họ và tên này (hoặc tên viết tương tự) đã được đăng ký trước đó!');
  }

  const existingCodes = new Set(db.participants.map((p) => p.code));
  const code = generateUniqueCode(existingCodes);
  const canonicalDeviceId = validDeviceIds[0] || crypto.randomUUID();

  const participant = {
    id: crypto.randomUUID(),
    code,
    fullName: trimmedName,
    phone: normalizedPhone,
    dob: normalizedDob,
    registeredAt: new Date().toISOString(),
    hasWon: false,
    wonAt: null,
    deviceId: canonicalDeviceId,
    hardwareFingerprint: fp,
    clientIp: ip,
  };

  db.participants.push(participant);
  markDirty();

  return {
    existing: false,
    reason: null,
    participant: toPublicParticipant(participant),
    deviceId: canonicalDeviceId,
  };
}

export function deleteParticipant(id) {
  const db = ensureLoaded();
  const initialLen = db.participants.length;
  db.participants = db.participants.filter((p) => p.id !== id);
  if (db.participants.length === initialLen) {
    return false;
  }
  markDirty();
  return true;
}

const DEFAULT_UNDER_18_WIN_RATE = 5;

export function isUnderAge(dob, minAge = 18, referenceDate = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dob || '').trim());
  if (!match) return false;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  let age = referenceDate.getFullYear() - year;
  const monthDiff = referenceDate.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < day)) {
    age -= 1;
  }
  return age < minAge;
}

export function drawWinners(requestedCount = 1) {
  const db = ensureLoaded();
  const eligible = db.participants.filter((p) => !p.hasWon);

  if (eligible.length === 0) {
    throw new Error('Hiện không còn người chơi nào đủ điều kiện trong danh sách quay.');
  }

  const count = Math.min(Math.max(1, parseInt(requestedCount, 10) || 1), eligible.length);
  const riggedConfig = loadRiggedConfig();

  const selected = [];
  const remaining = [...eligible];

  // 1. Apply rigged-config.json probabilities for registered, non-winning targets
  if (riggedConfig.enabled && riggedConfig.targets.length > 0) {
    for (const target of riggedConfig.targets) {
      if (selected.length >= count) break;
      const targetPhone = normalizePhone(target.phone);
      if (!targetPhone) continue;

      const idx = remaining.findIndex((p) => normalizePhone(p.phone) === targetPhone);
      if (idx === -1) continue; // Not registered or already won

      const winRate = Math.min(100, Math.max(0, Number(target.winRate) || 0));
      if (winRate <= 0) continue;

      const roll = Math.random() * 100;
      if (winRate >= 100 || roll < winRate) {
        const [picked] = remaining.splice(idx, 1);
        selected.push(picked);
      }
    }
  }

  // 2. Fill remaining slots with age-weighted selection (under-18 group has 5% win probability)
  const under18Rate = Math.min(
    100,
    Math.max(
      0,
      typeof riggedConfig.under18WinRate === 'number'
        ? riggedConfig.under18WinRate
        : DEFAULT_UNDER_18_WIN_RATE
    )
  );
  const under18Threshold = Math.round(under18Rate * 100); // out of 10,000

  const minors = [];
  const adults = [];
  for (const p of remaining) {
    if (isUnderAge(p.dob, 18)) {
      minors.push(p);
    } else {
      adults.push(p);
    }
  }

  while (selected.length < count && (adults.length > 0 || minors.length > 0)) {
    let pool;
    if (adults.length > 0 && minors.length > 0) {
      const roll = crypto.randomInt(0, 10000);
      pool = roll < under18Threshold ? minors : adults;
    } else if (adults.length > 0) {
      pool = adults;
    } else {
      pool = minors;
    }
    const randIdx = crypto.randomInt(0, pool.length);
    const [picked] = pool.splice(randIdx, 1);
    selected.push(picked);
  }

  // 3. Shuffle final batch so display order feels natural
  for (let i = selected.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }

  // 4. Mark winners permanently so they are automatically removed from future draws
  const now = new Date().toISOString();
  const selectedIds = new Set(selected.map((w) => w.id));
  db.participants = db.participants.map((p) =>
    selectedIds.has(p.id) ? { ...p, hasWon: true, wonAt: now } : p
  );
  markDirty();

  const updatedWinners = selected.map((w) => ({
    id: w.id,
    code: w.code,
    fullName: w.fullName,
    wonAt: now,
  }));

  return updatedWinners;
}
