export function formatClock(totalSeconds, showTenths = false) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  if (showTenths) {
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const tenths = Math.floor((safe * 10) % 10);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  const rounded = Math.ceil(safe - 0.001);
  const mins = Math.floor(rounded / 60);
  const secs = Math.floor(rounded % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationCompact(totalSeconds) {
  const safe = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (safe < 60) return `${safe}s`;
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return s === 0 ? `${m} min` : `${m}m ${String(s).padStart(2, '0')}s`;
}

export function formatElapsedClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCueTimestamp(sec) {
  const safe = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const t = Math.round((safe - Math.floor(safe)) * 10) % 10;
  return `${m}:${String(s).padStart(2, '0')}.${t}`;
}

export function parseCueTimestamp(raw) {
  const str = String(raw || '').trim().replace(',', '.');
  if (!str) return 0;
  if (str.includes(':')) {
    const [mPart, sPart] = str.split(':');
    const mins = Number(mPart) || 0;
    const secs = Number(sPart) || 0;
    return Math.max(0, Math.round((mins * 60 + secs) * 10) / 10);
  }
  const num = Number(str);
  return Number.isFinite(num) ? Math.max(0, Math.round(num * 10) / 10) : 0;
}

export function estimateChallengeDurationSec(ch) {
  if (!ch) return 0;
  if (ch.mode === 'music_cues') {
    return Number(ch.totalDurationSec) || Math.ceil((ch.cues?.[ch.cues.length - 1]?.at || 180) + 4);
  }
  if (ch.mode === 'intervals') {
    const rounds = Number(ch.rounds) || 8;
    const cycles = Number(ch.cycles) || 1;
    const work = Number(ch.workSec) || 20;
    const rest = Number(ch.restSec) || 10;
    const cycleRest = Number(ch.cycleRestSec) || 60;
    return cycles * (rounds * (work + rest) - rest) + Math.max(0, cycles - 1) * cycleRest;
  }
  if (ch.mode === 'emom') {
    return (Number(ch.rounds) || 10) * (Number(ch.intervalSec) || 60);
  }
  if (ch.mode === 'sequence') {
    return (ch.steps || []).reduce((acc, st) => acc + (Number(st.durationSec) || 30), 0);
  }
  if (ch.mode === 'tempo') {
    const reps = Number(ch.targetReps) || 15;
    const sets = Number(ch.sets) || 3;
    const repDur = (Number(ch.downSec) || 3) + (Number(ch.holdBottomSec) || 1) + (Number(ch.upSec) || 1) + (Number(ch.holdTopSec) || 0);
    return sets * reps * repDur + Math.max(0, sets - 1) * (Number(ch.restSec) || 60);
  }
  if (ch.mode === 'pyramid') {
    const rungs = ch.rungs || [1, 2, 3, 4, 5, 4, 3, 2, 1];
    const totalReps = rungs.reduce((a, b) => a + b, 0);
    return totalReps * 4 + rungs.length * (Number(ch.baseRestSec) || 12);
  }
  if (ch.mode === 'for_time') {
    return Number(ch.estimatedSec) || 300;
  }
  return 0;
}
