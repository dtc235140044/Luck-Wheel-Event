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

function buildStateCaches() {
  const db = ensureLoaded();
  const participants = [...db.participants].sort(
    (a, b) => Date.parse(b.registeredAt) - Date.parse(a.registeredAt)
  );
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

export function registerParticipant({ fullName, phone, dob }) {
  const trimmedName = String(fullName || '').trim();
  const normalizedPhone = normalizePhone(phone);
  const trimmedDob = String(dob || '').trim();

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
  const existing = db.participants.find((p) => normalizePhone(p.phone) === normalizedPhone);
  if (existing) {
    return { existing: true, participant: existing };
  }

  const existingCodes = new Set(db.participants.map((p) => p.code));
  const code = generateUniqueCode(existingCodes);

  const participant = {
    id: crypto.randomUUID(),
    code,
    fullName: trimmedName,
    phone: normalizedPhone,
    dob: normalizedDob,
    registeredAt: new Date().toISOString(),
    hasWon: false,
    wonAt: null,
  };

  db.participants.push(participant);
  markDirty();

  return { existing: false, participant };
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

  // 2. Fill remaining slots uniformly at random
  while (selected.length < count && remaining.length > 0) {
    const randIdx = crypto.randomInt(0, remaining.length);
    const [picked] = remaining.splice(randIdx, 1);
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
