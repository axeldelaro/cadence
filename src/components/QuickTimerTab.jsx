import React, { useState, useMemo, useRef } from 'react';
import {
  Play,
  Minus,
  Plus,
  Music,
  Upload,
  BookmarkPlus,
  Check,
} from 'lucide-react';
import { formatDurationCompact, estimateChallengeDurationSec } from '../utils/timeFormat';

function NumericStepper({ label, value, onChange, min = 0, max = 600, step = 1, unit = '' }) {
  return (
    <div className="surface-inset p-3 flex items-center justify-between gap-2">
      <div>
        <span className="text-xs font-medium text-[var(--ink-secondary)] block">{label}</span>
        <span className="mono-nums text-base font-bold text-[var(--ink)]">
          {value}
          {unit}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, Number(value) - step))}
          className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink)] active:scale-95"
          aria-label={`Diminuer ${label}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, Number(value) + step))}
          className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink)] active:scale-95"
          aria-label={`Augmenter ${label}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

const TIMER_TYPES = [
  { id: 'intervals', label: 'Tabata' },
  { id: 'emom', label: 'EMOM' },
  { id: 'pyramid', label: 'Pyramide' },
  { id: 'tempo', label: 'Tempo' },
  { id: 'stopwatch', label: 'Libre' },
];

export default function QuickTimerTab({
  localTracks = [],
  onImportAudioFile,
  onStartChallenge,
  onSaveQuickAsCustom,
}) {
  const [timerMode, setTimerMode] = useState('intervals');
  const [discipline, setDiscipline] = useState('pompes');
  const [selectedTrackId, setSelectedTrackId] = useState('');
  const [savedFeedback, setSavedFeedback] = useState(false);
  const fileInputRef = useRef(null);

  // Tabata / HIIT
  const [workSec, setWorkSec] = useState(20);
  const [restSec, setRestSec] = useState(10);
  const [rounds, setRounds] = useState(8);
  const [cycles, setCycles] = useState(1);
  const [cycleRestSec, setCycleRestSec] = useState(60);

  // EMOM
  const [emomIntervalSec, setEmomIntervalSec] = useState(60);
  const [emomRounds, setEmomRounds] = useState(10);
  const [emomReps, setEmomReps] = useState(10);
  const [emomProgressive, setEmomProgressive] = useState(false);

  // Pyramide
  const [pyrPeak, setPyrPeak] = useState(8);
  const [pyrDown, setPyrDown] = useState(true);
  const [pyrRestPerRep, setPyrRestPerRep] = useState(3);

  // Tempo
  const [downSec, setDownSec] = useState(3);
  const [holdBottomSec, setHoldBottomSec] = useState(1);
  const [upSec, setUpSec] = useState(1);
  const [tempoReps, setTempoReps] = useState(10);
  const [tempoSets, setTempoSets] = useState(3);
  const [tempoRestSec, setTempoRestSec] = useState(60);

  // Libre
  const [milestoneSec, setMilestoneSec] = useState(60);

  const builtChallenge = useMemo(() => {
    const discName =
      discipline === 'pompes'
        ? 'Pompes'
        : discipline === 'tractions'
        ? 'Tractions'
        : discipline === 'gainage'
        ? 'Gainage'
        : 'Circuit';

    if (timerMode === 'intervals') {
      return {
        id: `quick_tabata_${Date.now()}`,
        title: `Tabata ${discName} (${workSec}s/${restSec}s)`,
        subtitle: `${cycles > 1 ? `${cycles} blocs × ` : ''}${rounds} tours`,
        discipline,
        mode: 'intervals',
        workSec,
        restSec,
        rounds,
        cycles,
        cycleRestSec,
        roundExercises: [discName],
        defaultTrackId: selectedTrackId || null,
      };
    }

    if (timerMode === 'emom') {
      return {
        id: `quick_emom_${Date.now()}`,
        title: emomProgressive
          ? `EMOM Progressif ${discName}`
          : `EMOM ${emomRounds}’ — ${emomReps} ${discName}`,
        subtitle: emomProgressive
          ? `+1 rep chaque palier de ${emomIntervalSec}s`
          : `${emomReps} reps toutes les ${emomIntervalSec}s`,
        discipline,
        mode: 'emom',
        intervalSec: emomIntervalSec,
        rounds: emomRounds,
        repsPerRound: emomReps,
        repIncrement: 1,
        progressive: emomProgressive,
        exerciseName: discName,
        defaultTrackId: selectedTrackId || null,
      };
    }

    if (timerMode === 'pyramid') {
      const up = Array.from({ length: pyrPeak }, (_, i) => i + 1);
      const down = pyrDown ? up.slice(0, -1).reverse() : [];
      const rungs = [...up, ...down];
      return {
        id: `quick_pyr_${Date.now()}`,
        title: `Pyramide 1→${pyrPeak}${pyrDown ? '→1' : ''} ${discName}`,
        subtitle: `${rungs.reduce((a, b) => a + b, 0)} répétitions · ${pyrRestPerRep}s repos/rep`,
        discipline,
        mode: 'pyramid',
        rungs,
        restMode: 'per_rep',
        restPerRepSec: pyrRestPerRep,
        exerciseName: discName,
        defaultTrackId: selectedTrackId || null,
      };
    }

    if (timerMode === 'tempo') {
      return {
        id: `quick_tempo_${Date.now()}`,
        title: `Tempo ${downSec}-${holdBottomSec}-${upSec} · ${discName}`,
        subtitle: `${tempoSets} × ${tempoReps} reps · Repos ${tempoRestSec}s`,
        discipline,
        mode: 'tempo',
        downSec,
        holdBottomSec,
        upSec,
        holdTopSec: 0,
        targetReps: tempoReps,
        sets: tempoSets,
        restSec: tempoRestSec,
        exerciseName: discName,
        defaultTrackId: selectedTrackId || null,
      };
    }

    return {
      id: `quick_free_${Date.now()}`,
      title: `Chrono Libre · ${discName}`,
      subtitle: `Signal toutes les ${milestoneSec}s`,
      discipline,
      mode: 'stopwatch',
      milestoneEverySec: milestoneSec,
      defaultTrackId: selectedTrackId || null,
    };
  }, [
    timerMode,
    discipline,
    selectedTrackId,
    workSec,
    restSec,
    rounds,
    cycles,
    cycleRestSec,
    emomIntervalSec,
    emomRounds,
    emomReps,
    emomProgressive,
    pyrPeak,
    pyrDown,
    pyrRestPerRep,
    downSec,
    holdBottomSec,
    upSec,
    tempoReps,
    tempoSets,
    tempoRestSec,
    milestoneSec,
  ]);

  const totalEstSec = estimateChallengeDurationSec(builtChallenge);

  const handlePickLocalTrack = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onImportAudioFile) return;
    const meta = await onImportAudioFile(file);
    if (meta?.id) setSelectedTrackId(meta.id);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-8 animate-in">
      <div>
        <span className="eyebrow block">Chronomètre polyvalent</span>
        <h1 className="text-xl font-bold font-display text-[var(--ink)] mt-0.5">
          Configuration instantanée
        </h1>
      </div>

      {/* Sélecteur de mode */}
      <div className="grid grid-cols-5 seg-bar">
        {TIMER_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTimerMode(t.id)}
            className={`py-2 px-1 seg-btn truncate ${
              timerMode === t.id ? 'seg-btn-active' : ''
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Discipline cible */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {[
          { id: 'pompes', label: 'Pompes' },
          { id: 'tractions', label: 'Tractions' },
          { id: 'gainage', label: 'Gainage' },
          { id: 'mix', label: 'Mix' },
        ].map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDiscipline(d.id)}
            className={discipline === d.id ? 'tag-active' : 'tag'}
          >
            {d.label}
          </button>
        ))}
      </div>

      {/* Panneau de réglages du mode */}
      <section className="surface p-4 space-y-2.5">
        {timerMode === 'intervals' && (
          <>
            <div className="flex items-center justify-between pb-1">
              <span className="eyebrow">Paramètres Tabata / HIIT</span>
              <div className="flex items-center gap-1.5">
                {[
                  { lbl: '20/10', w: 20, r: 10, n: 8 },
                  { lbl: '30/15', w: 30, r: 15, n: 8 },
                  { lbl: '40/20', w: 40, r: 20, n: 6 },
                ].map((pr) => (
                  <button
                    key={pr.lbl}
                    type="button"
                    onClick={() => {
                      setWorkSec(pr.w);
                      setRestSec(pr.r);
                      setRounds(pr.n);
                    }}
                    className="px-2 py-0.5 rounded bg-[var(--bg-inset)] border border-[var(--line)] mono-nums text-[11px] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                  >
                    {pr.lbl}
                  </button>
                ))}
              </div>
            </div>
            <NumericStepper label="Effort" value={workSec} onChange={setWorkSec} min={5} max={300} step={5} unit="s" />
            <NumericStepper label="Repos" value={restSec} onChange={setRestSec} min={0} max={180} step={5} unit="s" />
            <NumericStepper label="Tours" value={rounds} onChange={setRounds} min={1} max={30} step={1} />
            <NumericStepper label="Blocs / Cycles" value={cycles} onChange={setCycles} min={1} max={6} step={1} />
            {cycles > 1 && (
              <NumericStepper label="Repos entre blocs" value={cycleRestSec} onChange={setCycleRestSec} min={15} max={180} step={15} unit="s" />
            )}
          </>
        )}

        {timerMode === 'emom' && (
          <>
            <NumericStepper label="Intervalle" value={emomIntervalSec} onChange={setEmomIntervalSec} min={15} max={180} step={15} unit="s" />
            <NumericStepper label="Nombre de tours" value={emomRounds} onChange={setEmomRounds} min={2} max={40} step={1} />
            <NumericStepper label={emomProgressive ? 'Reps départ (tour 1)' : 'Reps par tour'} value={emomReps} onChange={setEmomReps} min={1} max={50} step={1} />
            <button
              type="button"
              onClick={() => setEmomProgressive((v) => !v)}
              className={`w-full p-3 rounded-xl border text-left flex items-center justify-between text-xs font-medium ${
                emomProgressive
                  ? 'bg-[var(--signal-soft)] border-[var(--signal-line)] text-[var(--ink)]'
                  : 'bg-[var(--bg-inset)] border-[var(--line)] text-[var(--ink-secondary)]'
              }`}
            >
              <span>Mode progressif (+1 rep par minute)</span>
              <span className="mono-nums font-bold">
                {emomProgressive ? 'ACTIF' : 'OFF'}
              </span>
            </button>
          </>
        )}

        {timerMode === 'pyramid' && (
          <>
            <NumericStepper label="Sommet de la pyramide" value={pyrPeak} onChange={setPyrPeak} min={3} max={20} step={1} unit=" reps" />
            <NumericStepper label="Repos par répétition" value={pyrRestPerRep} onChange={setPyrRestPerRep} min={1} max={15} step={1} unit="s" />
            <button
              type="button"
              onClick={() => setPyrDown((v) => !v)}
              className={`w-full p-3 rounded-xl border text-left flex items-center justify-between text-xs font-medium ${
                pyrDown
                  ? 'bg-[var(--olive-soft)] border-[var(--olive-line)] text-[var(--ink)]'
                  : 'bg-[var(--bg-inset)] border-[var(--line)] text-[var(--ink-secondary)]'
              }`}
            >
              <span>Inclure la descente (1 → {pyrPeak} → 1)</span>
              <span className="mono-nums font-bold">{pyrDown ? 'OUI' : 'NON'}</span>
            </button>
          </>
        )}

        {timerMode === 'tempo' && (
          <>
            <NumericStepper label="Descente (excentrique)" value={downSec} onChange={setDownSec} min={1} max={10} step={1} unit="s" />
            <NumericStepper label="Pause en bas" value={holdBottomSec} onChange={setHoldBottomSec} min={0} max={10} step={1} unit="s" />
            <NumericStepper label="Montée" value={upSec} onChange={setUpSec} min={1} max={6} step={1} unit="s" />
            <NumericStepper label="Répétitions / série" value={tempoReps} onChange={setTempoReps} min={3} max={40} step={1} />
            <NumericStepper label="Séries" value={tempoSets} onChange={setTempoSets} min={1} max={8} step={1} />
            {tempoSets > 1 && (
              <NumericStepper label="Repos entre séries" value={tempoRestSec} onChange={setTempoRestSec} min={15} max={180} step={15} unit="s" />
            )}
          </>
        )}

        {timerMode === 'stopwatch' && (
          <>
            <NumericStepper label="Annonce palier toutes les" value={milestoneSec} onChange={setMilestoneSec} min={15} max={180} step={15} unit="s" />
            <p className="text-xs text-[var(--ink-muted)] px-1">
              Idéal pour battre ton record de gainage ou de suspension à la barre. L’écran reste allumé sans veille.
            </p>
          </>
        )}
      </section>

      {/* Musique locale rapide */}
      <section className="surface p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="eyebrow flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5" />
            Musique locale (optionnel)
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-medium text-[var(--signal)] inline-flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" />
            Importer
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus"
            onChange={handlePickLocalTrack}
            className="hidden"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedTrackId('')}
            className={!selectedTrackId ? 'tag-active !text-[11px]' : 'tag !text-[11px]'}
          >
            Sans musique
          </button>
          {localTracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => setSelectedTrackId(tr.id)}
              className={
                selectedTrackId === tr.id
                  ? 'tag-active !text-[11px] max-w-[175px] truncate'
                  : 'tag !text-[11px] max-w-[175px] truncate'
              }
            >
              {tr.name}
            </button>
          ))}
        </div>
      </section>

      {/* Résumé & Lancement */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1 text-xs text-[var(--ink-muted)]">
          <span>{builtChallenge.title}</span>
          {totalEstSec > 0 && (
            <span className="mono-nums font-semibold text-[var(--ink)]">
              ~{formatDurationCompact(totalEstSec)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onSaveQuickAsCustom({ ...builtChallenge, id: `custom_${Date.now()}` });
              setSavedFeedback(true);
              setTimeout(() => setSavedFeedback(false), 1800);
            }}
            className="btn-ghost py-3.5 px-3.5 shrink-0"
            title="Enregistrer dans mes défis personnalisés"
          >
            {savedFeedback ? (
              <Check className="w-4 h-4 text-[var(--olive)]" />
            ) : (
              <BookmarkPlus className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onStartChallenge(builtChallenge)}
            className="btn-signal flex-1 py-3.5 text-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            Démarrer le chronomètre
          </button>
        </div>
      </div>
    </div>
  );
}
