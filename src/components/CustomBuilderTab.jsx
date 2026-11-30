import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  Play,
  Square,
  Check,
  Music,
  Upload,
  Radio,
  RotateCcw,
} from 'lucide-react';
import {
  CHALLENGE_MODES,
  BRING_SALLY_UP_CUES,
  ROXANNE_CUES,
} from '../data/challengesData';
import { formatCueTimestamp, parseCueTimestamp } from '../utils/timeFormat';
import { getTrackObjectUrl } from '../storage/cadenceStore';
import { playDownCue, playUpCue, unlockAudioEngine } from '../audio/soundEngine';

function createInitialDraft(seed) {
  if (seed) {
    return {
      id: seed.isCustom ? seed.id : null,
      title: seed.isCustom ? seed.title : `${seed.title} (Perso)`,
      subtitle: seed.subtitle || '',
      discipline: seed.discipline || 'pompes',
      mode: seed.mode || 'intervals',
      instructions: seed.instructions || '',
      defaultTrackId: seed.defaultTrackId || '',
      musicStartOffsetSec: Number(seed.musicStartOffsetSec) || 0,
      // music_cues
      bpm: Number(seed.bpm) || 104,
      totalDurationSec: Number(seed.totalDurationSec) || 180,
      cues: Array.isArray(seed.cues)
        ? seed.cues.map((c) => ({ ...c }))
        : [
            { at: 0, state: 'up', label: 'PRÊT', voice: 'En position' },
            { at: 10, state: 'down', label: 'BAS', voice: 'Bas' },
            { at: 14, state: 'up', label: 'HAUT', voice: 'Haut' },
          ],
      // intervals
      workSec: Number(seed.workSec) || 20,
      restSec: Number(seed.restSec) ?? 10,
      rounds: Number(seed.rounds) || 8,
      cycles: Number(seed.cycles) || 1,
      cycleRestSec: Number(seed.cycleRestSec) || 60,
      roundExercisesText: (seed.roundExercises || ['Pompes strictes']).join('\n'),
      // emom
      intervalSec: Number(seed.intervalSec) || 60,
      repsPerRound: Number(seed.repsPerRound) || 10,
      repIncrement: Number(seed.repIncrement) || 1,
      progressive: Boolean(seed.progressive),
      exerciseName: seed.exerciseName || 'Pompes',
      // sequence
      steps: Array.isArray(seed.steps)
        ? seed.steps.map((s) => ({ ...s }))
        : [
            { label: 'Planche classique', durationSec: 60, kind: 'work' },
            { label: 'Planche latérale gauche', durationSec: 45, kind: 'work' },
            { label: 'Planche latérale droite', durationSec: 45, kind: 'work' },
          ],
      // pyramid
      rungsText: (seed.rungs || [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]).join(', '),
      restMode: seed.restMode || 'per_rep',
      restPerRepSec: Number(seed.restPerRepSec) || 3,
      fixedRestSec: Number(seed.fixedRestSec) || 20,
      // for_time
      targetReps: Number(seed.targetReps) || 100,
      // tempo
      downSec: Number(seed.downSec) || 3,
      holdBottomSec: Number(seed.holdBottomSec) ?? 1,
      upSec: Number(seed.upSec) || 1,
      holdTopSec: Number(seed.holdTopSec) ?? 0,
      sets: Number(seed.sets) || 4,
      // stopwatch
      milestoneEverySec: Number(seed.milestoneEverySec) || 60,
    };
  }

  return {
    id: null,
    title: '',
    subtitle: '',
    discipline: 'pompes',
    mode: 'music_cues',
    instructions: '',
    defaultTrackId: '',
    musicStartOffsetSec: 0,
    bpm: 104,
    totalDurationSec: 180,
    cues: [
      { at: 0, state: 'up', label: 'PRÊT', voice: 'En position' },
      { at: 10, state: 'down', label: 'BAS', voice: 'Bas' },
      { at: 13.5, state: 'up', label: 'HAUT', voice: 'Haut' },
      { at: 17, state: 'down', label: 'BAS', voice: 'Bas' },
      { at: 20.5, state: 'up', label: 'HAUT', voice: 'Haut' },
    ],
    workSec: 20,
    restSec: 10,
    rounds: 8,
    cycles: 1,
    cycleRestSec: 60,
    roundExercisesText: 'Pompes strictes',
    intervalSec: 60,
    repsPerRound: 10,
    repIncrement: 1,
    progressive: false,
    exerciseName: 'Pompes',
    steps: [
      { label: 'Planche classique', durationSec: 60, kind: 'work' },
      { label: 'Planche latérale gauche', durationSec: 45, kind: 'work' },
      { label: 'Planche latérale droite', durationSec: 45, kind: 'work' },
      { label: 'Planche commando', durationSec: 45, kind: 'work' },
    ],
    rungsText: '1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1',
    restMode: 'per_rep',
    restPerRepSec: 3,
    fixedRestSec: 20,
    targetReps: 100,
    downSec: 3,
    holdBottomSec: 1,
    upSec: 1,
    holdTopSec: 0,
    sets: 4,
    milestoneEverySec: 60,
  };
}

export default function CustomBuilderTab({
  editingSeed = null,
  localTracks = [],
  onImportAudioFile,
  onSaveChallenge,
  onSaveAndLaunch,
  onClearSeed,
}) {
  const [draft, setDraft] = useState(() => createInitialDraft(editingSeed));
  const [newCueTime, setNewCueTime] = useState('');
  const [newCueState, setNewCueState] = useState('down');
  const [newStepLabel, setNewStepLabel] = useState('');
  const [newStepDur, setNewStepDur] = useState(45);

  // Enregistreur de repères en direct sur musique locale ("Tap-to-Sync")
  const [isRecordingCues, setIsRecordingCues] = useState(false);
  const [recElapsedSec, setRecElapsedSec] = useState(0);
  const recAudioRef = useRef(null);
  const recStartRef = useRef(0);
  const recRafRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setDraft(createInitialDraft(editingSeed));
  }, [editingSeed]);

  const stopLiveCueRecorder = () => {
    setIsRecordingCues(false);
    if (recRafRef.current) {
      cancelAnimationFrame(recRafRef.current);
      recRafRef.current = null;
    }
    if (recAudioRef.current) {
      recAudioRef.current.pause();
    }
  };

  useEffect(() => {
    return () => {
      if (recRafRef.current) cancelAnimationFrame(recRafRef.current);
      if (recAudioRef.current) {
        recAudioRef.current.pause();
        recAudioRef.current = null;
      }
    };
  }, []);

  const startLiveCueRecorder = async () => {
    unlockAudioEngine();
    setDraft((prev) => ({
      ...prev,
      cues: [{ at: 0, state: 'up', label: 'PRÊT', voice: 'En position' }],
    }));

    let audioReady = false;
    if (draft.defaultTrackId) {
      const url = await getTrackObjectUrl(draft.defaultTrackId);
      if (url) {
        if (!recAudioRef.current) recAudioRef.current = new Audio();
        recAudioRef.current.src = url;
        recAudioRef.current.currentTime = Number(draft.musicStartOffsetSec) || 0;
        try {
          await recAudioRef.current.play();
          audioReady = true;
        } catch {
          audioReady = false;
        }
      }
    }

    recStartRef.current = performance.now();
    setRecElapsedSec(0);
    setIsRecordingCues(true);

    const tick = (now) => {
      let cur = (now - recStartRef.current) / 1000;
      if (audioReady && recAudioRef.current && !recAudioRef.current.paused) {
        cur = Math.max(0, recAudioRef.current.currentTime - (Number(draft.musicStartOffsetSec) || 0));
      }
      setRecElapsedSec(cur);
      recRafRef.current = requestAnimationFrame(tick);
    };
    recRafRef.current = requestAnimationFrame(tick);
  };

  const recordCueTap = (state) => {
    if (!isRecordingCues) return;
    const at = Math.max(0.2, Math.round(recElapsedSec * 10) / 10);
    if (state === 'down') playDownCue();
    else playUpCue();

    setDraft((prev) => ({
      ...prev,
      totalDurationSec: Math.max(Number(prev.totalDurationSec) || 60, Math.ceil(at + 4)),
      cues: [
        ...prev.cues,
        {
          at,
          state,
          label: state === 'down' ? 'BAS' : 'HAUT',
          voice: state === 'down' ? 'Bas' : 'Haut',
        },
      ].sort((a, b) => a.at - b.at),
    }));
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onImportAudioFile) return;
    const meta = await onImportAudioFile(file);
    if (meta?.id) {
      setDraft((prev) => ({
        ...prev,
        defaultTrackId: meta.id,
        totalDurationSec: meta.durationSec > 10 ? meta.durationSec : prev.totalDurationSec,
      }));
    }
    e.target.value = '';
  };

  const buildPayload = () => {
    const cleanTitle =
      draft.title.trim() ||
      `Mon défi ${CHALLENGE_MODES.find((m) => m.id === draft.mode)?.short || 'Perso'}`;

    const base = {
      id: draft.id || `custom_${Date.now()}`,
      title: cleanTitle,
      subtitle: draft.subtitle.trim() || 'Défi personnalisé',
      discipline: draft.discipline,
      mode: draft.mode,
      instructions: draft.instructions.trim(),
      defaultTrackId: draft.defaultTrackId || null,
      musicStartOffsetSec: Math.max(0, Number(draft.musicStartOffsetSec) || 0),
      isCustom: true,
    };

    if (draft.mode === 'music_cues') {
      const sortedCues = [...(draft.cues || [])].sort((a, b) => a.at - b.at);
      const lastAt = sortedCues[sortedCues.length - 1]?.at || 60;
      return {
        ...base,
        bpm: Number(draft.bpm) || 104,
        totalDurationSec: Math.max(Math.ceil(lastAt + 3), Number(draft.totalDurationSec) || 120),
        cues: sortedCues,
      };
    }

    if (draft.mode === 'intervals') {
      const exLines = String(draft.roundExercisesText || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        ...base,
        workSec: Math.max(5, Number(draft.workSec) || 20),
        restSec: Math.max(0, Number(draft.restSec) ?? 10),
        rounds: Math.max(1, Number(draft.rounds) || 8),
        cycles: Math.max(1, Number(draft.cycles) || 1),
        cycleRestSec: Math.max(0, Number(draft.cycleRestSec) || 60),
        roundExercises: exLines.length > 0 ? exLines : [cleanTitle],
      };
    }

    if (draft.mode === 'emom') {
      return {
        ...base,
        intervalSec: Math.max(15, Number(draft.intervalSec) || 60),
        rounds: Math.max(1, Number(draft.rounds) || 10),
        repsPerRound: Math.max(1, Number(draft.repsPerRound) || 10),
        repIncrement: Math.max(1, Number(draft.repIncrement) || 1),
        progressive: Boolean(draft.progressive),
        exerciseName: draft.exerciseName.trim() || 'Répétitions',
      };
    }

    if (draft.mode === 'sequence') {
      return {
        ...base,
        steps:
          draft.steps.length > 0
            ? draft.steps
            : [{ label: 'Planche classique', durationSec: 60, kind: 'work' }],
      };
    }

    if (draft.mode === 'pyramid') {
      const parsedRungs = String(draft.rungsText || '')
        .split(/[\s,;→-]+/)
        .map((n) => Math.max(1, Math.round(Number(n) || 0)))
        .filter((n) => n > 0);
      return {
        ...base,
        rungs: parsedRungs.length > 0 ? parsedRungs : [1, 2, 3, 4, 5, 4, 3, 2, 1],
        restMode: draft.restMode,
        restPerRepSec: Math.max(1, Number(draft.restPerRepSec) || 3),
        fixedRestSec: Math.max(5, Number(draft.fixedRestSec) || 20),
        exerciseName: draft.exerciseName.trim() || 'Répétitions',
      };
    }

    if (draft.mode === 'for_time') {
      return {
        ...base,
        targetReps: Math.max(5, Number(draft.targetReps) || 100),
        exerciseName: draft.exerciseName.trim() || 'Répétitions',
      };
    }

    if (draft.mode === 'tempo') {
      return {
        ...base,
        downSec: Math.max(1, Number(draft.downSec) || 3),
        holdBottomSec: Math.max(0, Number(draft.holdBottomSec) ?? 1),
        upSec: Math.max(1, Number(draft.upSec) || 1),
        holdTopSec: Math.max(0, Number(draft.holdTopSec) ?? 0),
        targetReps: Math.max(1, Number(draft.targetReps) || 10),
        sets: Math.max(1, Number(draft.sets) || 4),
        restSec: Math.max(0, Number(draft.restSec) ?? 60),
        exerciseName: draft.exerciseName.trim() || 'Pompes',
      };
    }

    return {
      ...base,
      milestoneEverySec: Math.max(15, Number(draft.milestoneEverySec) || 60),
    };
  };

  return (
    <div className="space-y-4 pb-8 animate-in">
      <div className="flex items-end justify-between gap-2">
        <div>
          <span className="eyebrow block">Atelier sur-mesure</span>
          <h1 className="text-xl font-bold font-display text-[var(--ink)] mt-0.5">
            {draft.id ? 'Modifier le défi' : 'Créer un défi'}
          </h1>
        </div>
        {editingSeed && (
          <button
            type="button"
            onClick={() => {
              stopLiveCueRecorder();
              if (onClearSeed) onClearSeed();
              setDraft(createInitialDraft(null));
            }}
            className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Nouveau
          </button>
        )}
      </div>

      {/* Identité du défi */}
      <section className="surface p-4 space-y-3">
        <div className="space-y-2">
          <label className="eyebrow block">Nom du défi</label>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Ex : Mon Bring Sally Up Tractions, Tabata Maison..."
            className="field"
          />
        </div>

        <div className="space-y-2">
          <label className="eyebrow block">Discipline</label>
          <div className="grid grid-cols-4 seg-bar">
            {[
              { id: 'pompes', label: 'Pompes' },
              { id: 'tractions', label: 'Tractions' },
              { id: 'gainage', label: 'Gainage' },
              { id: 'mix', label: 'Mix' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDraft({ ...draft, discipline: d.id })}
                className={`py-1.5 seg-btn ${
                  draft.discipline === d.id ? 'seg-btn-active' : ''
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="eyebrow block">Type de chronomètre</label>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CHALLENGE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  stopLiveCueRecorder();
                  setDraft({ ...draft, mode: m.id });
                }}
                className={draft.mode === m.id ? 'tag-active' : 'tag'}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Musique locale associée */}
      <section className="surface p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="eyebrow flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5" />
            Piste audio locale associée
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-medium text-[var(--signal)] inline-flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" />
            Importer MP3
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus"
            onChange={handleFileImport}
            className="hidden"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setDraft({ ...draft, defaultTrackId: '' })}
            className={!draft.defaultTrackId ? 'tag-active !text-[11px]' : 'tag !text-[11px]'}
          >
            Aucune
          </button>
          {localTracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  defaultTrackId: tr.id,
                  totalDurationSec:
                    tr.durationSec > 15 ? tr.durationSec : draft.totalDurationSec,
                })
              }
              className={
                draft.defaultTrackId === tr.id
                  ? 'tag-active !text-[11px] max-w-[175px] truncate'
                  : 'tag !text-[11px] max-w-[175px] truncate'
              }
            >
              {tr.name}
            </button>
          ))}
        </div>

        {draft.defaultTrackId && (
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[var(--ink-secondary)]">
              Démarrer le morceau à (sec)
            </span>
            <input
              type="number"
              min="0"
              max="600"
              value={draft.musicStartOffsetSec}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                setDraft({ ...draft, musicStartOffsetSec: Math.max(0, Number(e.target.value) || 0) })
              }
              className="field !w-24 !py-1.5 text-right mono-nums"
            />
          </div>
        )}
      </section>

      {/* ÉDITEUR SPÉCIFIQUE AU MODE SÉLECTIONNÉ */}
      <section className="surface p-4 space-y-3.5">
        {/* 1. MODE MUSICAL / CUES + ENREGISTREUR TAP-TO-SYNC EN DIRECT */}
        {draft.mode === 'music_cues' && (
          <>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="eyebrow">
                Repères musicaux ({draft.cues.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      bpm: 104,
                      totalDurationSec: 205,
                      cues: BRING_SALLY_UP_CUES.map((c) => ({ ...c })),
                    })
                  }
                  className="px-2 py-1 rounded bg-[var(--bg-inset)] border border-[var(--line)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  Base Sally
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      bpm: 134,
                      totalDurationSec: 190,
                      cues: ROXANNE_CUES.map((c) => ({ ...c })),
                    })
                  }
                  className="px-2 py-1 rounded bg-[var(--bg-inset)] border border-[var(--line)] text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                >
                  Base Roxanne
                </button>
              </div>
            </div>

            {/* ENREGISTREUR EN DIRECT AU RYTHME DE LA MUSIQUE */}
            <div className="surface-inset p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5">
                    <Radio className={`w-3.5 h-3.5 ${isRecordingCues ? 'text-[var(--signal)]' : 'text-[var(--ink-muted)]'}`} />
                    Enregistrer mes repères en direct
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                    Lance ta musique et tape BAS / HAUT au tempo exact du morceau.
                  </p>
                </div>
                {isRecordingCues && (
                  <span className="mono-nums text-sm font-bold text-[var(--signal)] shrink-0">
                    {formatCueTimestamp(recElapsedSec)}
                  </span>
                )}
              </div>

              {!isRecordingCues ? (
                <button
                  type="button"
                  onClick={startLiveCueRecorder}
                  className="btn-solid w-full !py-2.5 !text-xs"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {draft.defaultTrackId
                    ? 'Lire la piste et enregistrer'
                    : 'Démarrer la capture chronométrée'}
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => recordCueTap('down')}
                      className="py-4 rounded-xl bg-[var(--signal)] text-white font-display font-bold text-sm active:scale-95 transition-transform"
                    >
                      BAS / EFFORT
                    </button>
                    <button
                      type="button"
                      onClick={() => recordCueTap('up')}
                      className="py-4 rounded-xl bg-[var(--olive)] text-white font-display font-bold text-sm active:scale-95 transition-transform"
                    >
                      HAUT / REPOS
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={stopLiveCueRecorder}
                    className="btn-ghost w-full !py-2 !text-xs"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Terminer la capture ({draft.cues.length} repères)
                  </button>
                </div>
              )}
            </div>

            {/* Durée totale & BPM */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                  Durée totale (sec)
                </label>
                <input
                  type="number"
                  min="15"
                  max="1200"
                  value={draft.totalDurationSec}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    setDraft({ ...draft, totalDurationSec: Number(e.target.value) || 60 })
                  }
                  className="field mono-nums !py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                  Rythme sans MP3 (BPM)
                </label>
                <input
                  type="number"
                  min="50"
                  max="200"
                  value={draft.bpm}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, bpm: Number(e.target.value) || 104 })}
                  className="field mono-nums !py-2"
                />
              </div>
            </div>

            {/* Ajout manuel d'un repère */}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newCueTime}
                onChange={(e) => setNewCueTime(e.target.value)}
                placeholder="Ex : 0:18.5"
                className="field !py-2 !text-xs mono-nums flex-1"
              />
              <select
                value={newCueState}
                onChange={(e) => setNewCueState(e.target.value)}
                className="field !w-24 !py-2 !text-xs"
              >
                <option value="down">BAS</option>
                <option value="up">HAUT</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const at = parseCueTimestamp(newCueTime);
                  setDraft((prev) => ({
                    ...prev,
                    cues: [
                      ...prev.cues,
                      {
                        at,
                        state: newCueState,
                        label: newCueState === 'down' ? 'BAS' : 'HAUT',
                        voice: newCueState === 'down' ? 'Bas' : 'Haut',
                      },
                    ].sort((a, b) => a.at - b.at),
                  }));
                  setNewCueTime('');
                }}
                className="btn-ghost !py-2 !px-3"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Liste scrollable des cues */}
            <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
              {draft.cues.map((c, idx) => (
                <div
                  key={`${c.at}_${idx}`}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="mono-nums font-semibold text-[var(--ink)] w-12">
                      {formatCueTimestamp(c.at)}
                    </span>
                    <span
                      className="mono-nums text-[11px] font-bold uppercase"
                      style={{
                        color: c.state === 'down' ? 'var(--signal)' : 'var(--olive)',
                      }}
                    >
                      {c.label}
                    </span>
                  </div>
                  {idx > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          cues: prev.cues.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[var(--ink-muted)] hover:text-[var(--signal)] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {/* 2. MODE TABATA / INTERVALLES */}
        {draft.mode === 'intervals' && (
          <>
            <span className="eyebrow block">Structure Tabata / Intervalles</span>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Effort (s)</label>
                <input
                  type="number"
                  min="5"
                  max="300"
                  value={draft.workSec}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, workSec: Number(e.target.value) || 20 })}
                  className="field mono-nums !py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Repos (s)</label>
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={draft.restSec}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, restSec: Number(e.target.value) || 0 })}
                  className="field mono-nums !py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Tours</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={draft.rounds}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, rounds: Number(e.target.value) || 8 })}
                  className="field mono-nums !py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Blocs / Cycles</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={draft.cycles}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, cycles: Number(e.target.value) || 1 })}
                  className="field mono-nums !py-2"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                Exercices par tour (1 par ligne — boucle automatiquement)
              </label>
              <textarea
                rows={3}
                value={draft.roundExercisesText}
                onChange={(e) => setDraft({ ...draft, roundExercisesText: e.target.value })}
                placeholder={'Pompes classiques\nTractions\nPlanche commando'}
                className="field !text-xs"
              />
            </div>
          </>
        )}

        {/* 3. MODE EMOM */}
        {draft.mode === 'emom' && (
          <>
            <span className="eyebrow block">Paramètres EMOM</span>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Intervalle (s)</label>
                <input
                  type="number"
                  min="15"
                  max="180"
                  value={draft.intervalSec}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, intervalSec: Number(e.target.value) || 60 })}
                  className="field mono-nums !py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Tours</label>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={draft.rounds}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, rounds: Number(e.target.value) || 10 })}
                  className="field mono-nums !py-2"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Reps</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={draft.repsPerRound}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setDraft({ ...draft, repsPerRound: Number(e.target.value) || 10 })}
                  className="field mono-nums !py-2"
                />
              </div>
            </div>
            <input
              type="text"
              value={draft.exerciseName}
              onChange={(e) => setDraft({ ...draft, exerciseName: e.target.value })}
              placeholder="Nom de l'exercice (ex: Pompes diamant)"
              className="field !py-2 !text-xs"
            />
            <button
              type="button"
              onClick={() => setDraft({ ...draft, progressive: !draft.progressive })}
              className="w-full p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-between text-xs"
            >
              <span>Augmenter les reps à chaque minute (Death by…)</span>
              <span className="mono-nums font-bold text-[var(--signal)]">
                {draft.progressive ? `+${draft.repIncrement}/min` : 'OFF'}
              </span>
            </button>
          </>
        )}

        {/* 4. MODE SÉQUENCE GAINAGE */}
        {draft.mode === 'sequence' && (
          <>
            <span className="eyebrow block">Étapes de la séquence ({draft.steps.length})</span>
            <div className="space-y-1.5">
              {draft.steps.map((st, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 rounded-lg bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-medium text-[var(--ink)] truncate">
                    {idx + 1}. {st.label}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="mono-nums text-[var(--signal)] font-semibold">
                      {st.durationSec}s
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          steps: prev.steps.filter((_, i) => i !== idx),
                        }))
                      }
                      className="text-[var(--ink-muted)] hover:text-[var(--signal)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newStepLabel}
                onChange={(e) => setNewStepLabel(e.target.value)}
                placeholder="Ex : Planche latérale droite"
                className="field !py-2 !text-xs flex-1"
              />
              <input
                type="number"
                min="5"
                max="300"
                value={newStepDur}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setNewStepDur(Number(e.target.value) || 30)}
                className="field !w-16 !py-2 !text-xs mono-nums text-right"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newStepLabel.trim()) return;
                  setDraft((prev) => ({
                    ...prev,
                    steps: [
                      ...prev.steps,
                      {
                        label: newStepLabel.trim(),
                        durationSec: Math.max(5, Number(newStepDur) || 30),
                        kind: newStepLabel.toLowerCase().includes('repos') ? 'rest' : 'work',
                      },
                    ],
                  }));
                  setNewStepLabel('');
                }}
                className="btn-ghost !py-2 !px-3"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* 5. MODE PYRAMIDE */}
        {draft.mode === 'pyramid' && (
          <>
            <span className="eyebrow block">Paliers de la pyramide</span>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                Suite des répétitions (séparées par des virgules)
              </label>
              <input
                type="text"
                value={draft.rungsText}
                onChange={(e) => setDraft({ ...draft, rungsText: e.target.value })}
                className="field mono-nums !text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                  Exercice
                </label>
                <input
                  type="text"
                  value={draft.exerciseName}
                  onChange={(e) => setDraft({ ...draft, exerciseName: e.target.value })}
                  className="field !py-2 !text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                  Repos / rep (s)
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={draft.restPerRepSec}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    setDraft({ ...draft, restPerRepSec: Number(e.target.value) || 3 })
                  }
                  className="field mono-nums !py-2"
                />
              </div>
            </div>
          </>
        )}

        {/* 6. MODE FOR TIME */}
        {draft.mode === 'for_time' && (
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                Objectif répétitions
              </label>
              <input
                type="number"
                min="10"
                max="1000"
                value={draft.targetReps}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, targetReps: Number(e.target.value) || 100 })}
                className="field mono-nums !py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
                Mouvement
              </label>
              <input
                type="text"
                value={draft.exerciseName}
                onChange={(e) => setDraft({ ...draft, exerciseName: e.target.value })}
                className="field !py-2 !text-xs"
              />
            </div>
          </div>
        )}

        {/* 7. MODE TEMPO */}
        {draft.mode === 'tempo' && (
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Descente (s)</label>
              <input
                type="number"
                min="1"
                max="10"
                value={draft.downSec}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, downSec: Number(e.target.value) || 3 })}
                className="field mono-nums !py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Pause bas (s)</label>
              <input
                type="number"
                min="0"
                max="10"
                value={draft.holdBottomSec}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, holdBottomSec: Number(e.target.value) || 0 })}
                className="field mono-nums !py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Montée (s)</label>
              <input
                type="number"
                min="1"
                max="6"
                value={draft.upSec}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, upSec: Number(e.target.value) || 1 })}
                className="field mono-nums !py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Reps</label>
              <input
                type="number"
                min="1"
                max="50"
                value={draft.targetReps}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, targetReps: Number(e.target.value) || 10 })}
                className="field mono-nums !py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Séries</label>
              <input
                type="number"
                min="1"
                max="10"
                value={draft.sets}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, sets: Number(e.target.value) || 3 })}
                className="field mono-nums !py-2"
              />
            </div>
            <div>
              <label className="text-[11px] text-[var(--ink-muted)] block mb-1">Repos (s)</label>
              <input
                type="number"
                min="10"
                max="180"
                value={draft.restSec}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft({ ...draft, restSec: Number(e.target.value) || 60 })}
                className="field mono-nums !py-2"
              />
            </div>
          </div>
        )}

        {/* 8. MODE CHRONO LIBRE */}
        {draft.mode === 'stopwatch' && (
          <div>
            <label className="text-[11px] text-[var(--ink-muted)] block mb-1">
              Annonce palier toutes les (secondes)
            </label>
            <input
              type="number"
              min="15"
              max="300"
              step="15"
              value={draft.milestoneEverySec}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                setDraft({ ...draft, milestoneEverySec: Number(e.target.value) || 60 })
              }
              className="field mono-nums !py-2"
            />
          </div>
        )}
      </section>

      {/* Actions enregistrer / lancer */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            stopLiveCueRecorder();
            onSaveChallenge(buildPayload());
          }}
          className="btn-ghost flex-1 py-3"
        >
          <Check className="w-4 h-4" />
          Enregistrer
        </button>

        <button
          type="button"
          onClick={() => {
            stopLiveCueRecorder();
            onSaveAndLaunch(buildPayload());
          }}
          className="btn-signal flex-1 py-3"
        >
          <Play className="w-4 h-4 fill-current" />
          Sauver & Lancer
        </button>
      </div>
    </div>
  );
}
