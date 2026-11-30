// Stockage persistant local : défis personnalisés, historique, records et bibliothèque musicale locale (IndexedDB)

const STORAGE_KEYS = {
  CUSTOM_CHALLENGES: 'cadence_custom_challenges_v1',
  HISTORY: 'cadence_history_v1',
  FAVORITES: 'cadence_favorites_v1',
  SETTINGS: 'cadence_settings_v1',
  CHALLENGE_MUSIC_MAP: 'cadence_challenge_music_map_v1',
};

export const DEFAULT_SETTINGS = {
  theme: 'dark', // 'dark' | 'light' | 'oled'
  soundMode: 'both', // 'both' | 'beeps' | 'voice' | 'silent'
  vibration: true,
  musicDucking: true,
  musicVolume: 0.85,
  rhythmPulse: true,
  countdownSec: 5,
  defaultTrackId: null,
};

function safeReadJson(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore quota errors
  }
}

export function loadSettings() {
  return { ...DEFAULT_SETTINGS, ...safeReadJson(STORAGE_KEYS.SETTINGS, {}) };
}

export function saveSettings(next) {
  const merged = { ...DEFAULT_SETTINGS, ...next };
  safeWriteJson(STORAGE_KEYS.SETTINGS, merged);
  return merged;
}

export function loadCustomChallenges() {
  const list = safeReadJson(STORAGE_KEYS.CUSTOM_CHALLENGES, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomChallenge(challenge) {
  const list = loadCustomChallenges();
  const id = challenge.id || `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    ...challenge,
    id,
    isCustom: true,
    updatedAt: Date.now(),
  };
  const idx = list.findIndex((c) => c.id === id);
  const next = idx >= 0 ? list.map((c, i) => (i === idx ? entry : c)) : [entry, ...list];
  safeWriteJson(STORAGE_KEYS.CUSTOM_CHALLENGES, next);
  return next;
}

export function deleteCustomChallenge(id) {
  const next = loadCustomChallenges().filter((c) => c.id !== id);
  safeWriteJson(STORAGE_KEYS.CUSTOM_CHALLENGES, next);
  return next;
}

export function loadFavorites() {
  const list = safeReadJson(STORAGE_KEYS.FAVORITES, ['sally_pushups', 'tabata_pushups', 'plank_5min_wall']);
  return Array.isArray(list) ? list : [];
}

export function toggleFavoriteChallenge(id) {
  const list = loadFavorites();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];
  safeWriteJson(STORAGE_KEYS.FAVORITES, next);
  return next;
}

export function loadChallengeMusicMap() {
  const obj = safeReadJson(STORAGE_KEYS.CHALLENGE_MUSIC_MAP, {});
  return obj && typeof obj === 'object' ? obj : {};
}

export function bindMusicToChallenge(challengeId, trackId, startOffsetSec = 0) {
  const map = loadChallengeMusicMap();
  if (!trackId) {
    delete map[challengeId];
  } else {
    map[challengeId] = { trackId, startOffsetSec: Number(startOffsetSec) || 0 };
  }
  safeWriteJson(STORAGE_KEYS.CHALLENGE_MUSIC_MAP, map);
  return map;
}

export function loadHistory() {
  const list = safeReadJson(STORAGE_KEYS.HISTORY, []);
  return Array.isArray(list) ? list : [];
}

export function appendHistoryEntry(entry) {
  const list = loadHistory();
  const record = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: getTodayIsoDate(),
    timestamp: Date.now(),
    ...entry,
  };
  const next = [record, ...list].slice(0, 400);
  safeWriteJson(STORAGE_KEYS.HISTORY, next);
  return next;
}

export function deleteHistoryEntry(id) {
  const next = loadHistory().filter((x) => x.id !== id);
  safeWriteJson(STORAGE_KEYS.HISTORY, next);
  return next;
}

export function getTodayIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computePersonalRecords(history = []) {
  let bestPlankSec = 0;
  let bestSallySec = 0;
  let maxPushupsSession = 0;
  let maxPullupsSession = 0;
  let totalPushups = 0;
  let totalPullups = 0;
  let totalPlankSec = 0;
  let totalMinutes = 0;

  for (const h of history) {
    const dur = Number(h.durationSec) || 0;
    const reps = Number(h.repsCompleted) || 0;
    totalMinutes += dur / 60;

    if (h.discipline === 'gainage') {
      totalPlankSec += dur;
      if (dur > bestPlankSec) bestPlankSec = dur;
    }
    if (h.discipline === 'pompes') {
      totalPushups += reps;
      if (reps > maxPushupsSession) maxPushupsSession = reps;
    }
    if (h.discipline === 'tractions') {
      totalPullups += reps;
      if (reps > maxPullupsSession) maxPullupsSession = reps;
    }
    if (String(h.challengeId || '').startsWith('sally') || h.mode === 'music_cues') {
      if (dur > bestSallySec) bestSallySec = dur;
    }
  }

  // Calcul de la série de jours actifs (streak)
  const activeDates = new Set(history.map((h) => h.date));
  let streak = 0;
  const today = getTodayIsoDate(0);
  const yesterday = getTodayIsoDate(-1);
  let cursor = activeDates.has(today) ? 0 : activeDates.has(yesterday) ? -1 : null;
  if (cursor !== null) {
    while (activeDates.has(getTodayIsoDate(cursor))) {
      streak += 1;
      cursor -= 1;
    }
  }

  return {
    bestPlankSec,
    bestSallySec,
    maxPushupsSession,
    maxPullupsSession,
    totalPushups,
    totalPullups,
    totalPlankSec,
    totalMinutes: Math.round(totalMinutes),
    sessionsCount: history.length,
    streak,
  };
}

// ============================================================================
// BIBLIOTHÈQUE MUSICALE LOCALE PERSISTANTE (INDEXEDDB)
// Permet d'importer des MP3 / M4A / WAV / OGG locaux et de les conserver hors-ligne
// ============================================================================

const MEDIA_DB_NAME = 'cadence_local_music_v1';
const MEDIA_STORE = 'tracks';
const objectUrlCache = new Map();

function openMediaDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(MEDIA_DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE)) {
        db.createObjectStore(MEDIA_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readAudioDurationFromBlob(blob) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      resolve(0);
      return;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const finish = (sec) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(sec) ? Math.round(sec) : 0);
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => finish(audio.duration);
    audio.onerror = () => finish(0);
    audio.src = url;
  });
}

export async function listLocalTracks() {
  try {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const store = tx.objectStore(MEDIA_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const tracks = (req.result || [])
          .map(({ id, name, durationSec, sizeBytes, mimeType, addedAt }) => ({
            id,
            name,
            durationSec: durationSec || 0,
            sizeBytes: sizeBytes || 0,
            mimeType: mimeType || 'audio/mpeg',
            addedAt: addedAt || 0,
          }))
          .sort((a, b) => b.addedAt - a.addedAt);
        resolve(tracks);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveLocalAudioFile(file) {
  if (!file) return null;
  const cleanName = String(file.name || 'Piste audio')
    .replace(/\.(mp3|wav|m4a|ogg|aac|flac|opus|webm)$/i, '')
    .trim();
  const durationSec = await readAudioDurationFromBlob(file);
  const arrayBuffer = await file.arrayBuffer();
  const record = {
    id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName || 'Piste locale',
    durationSec,
    sizeBytes: file.size || arrayBuffer.byteLength,
    mimeType: file.type || 'audio/mpeg',
    data: arrayBuffer,
    addedAt: Date.now(),
  };

  const db = await openMediaDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(MEDIA_STORE, 'readwrite');
    tx.objectStore(MEDIA_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  const { data: _omit, ...meta } = record;
  return meta;
}

export async function getTrackObjectUrl(trackId) {
  if (!trackId) return null;
  if (objectUrlCache.has(trackId)) return objectUrlCache.get(trackId);
  try {
    const db = await openMediaDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readonly');
      const req = tx.objectStore(MEDIA_STORE).get(trackId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (!record || !record.data) return null;
    const blob = new Blob([record.data], { type: record.mimeType || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(trackId, url);
    return url;
  } catch {
    return null;
  }
}

export async function deleteLocalTrack(trackId) {
  if (!trackId) return;
  if (objectUrlCache.has(trackId)) {
    URL.revokeObjectURL(objectUrlCache.get(trackId));
    objectUrlCache.delete(trackId);
  }
  try {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(MEDIA_STORE, 'readwrite');
      tx.objectStore(MEDIA_STORE).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}
