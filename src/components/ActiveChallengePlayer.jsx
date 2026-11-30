import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Music,
  Check,
  Trophy,
  Plus,
  Minus,
  SkipForward,
  Upload,
  Flag,
  ChevronRight,
} from 'lucide-react';
import ChronoDial from './ChronoDial';
import PostureCueGraphic from './PostureCueGraphic';
import {
  unlockAudioEngine,
  triggerCueSignal,
  playRepTap,
  LocalMusicController,
} from '../audio/soundEngine';
import {
  formatClock,
  formatElapsedClock,
  formatDurationCompact,
} from '../utils/timeFormat';
import { getTrackObjectUrl } from '../storage/cadenceStore';
import { DISCIPLINE_LABELS } from '../data/challengesData';

// Construit la liste linéaire des segments temporels pour les modes intervals / sequence / tempo
function buildLinearTimeline(challenge) {
  const segs = [];

  if (challenge.mode === 'intervals') {
    const cycles = Math.max(1, Number(challenge.cycles) || 1);
    const rounds = Math.max(1, Number(challenge.rounds) || 8);
    const workSec = Math.max(3, Number(challenge.workSec) || 20);
    const restSec = Math.max(0, Number(challenge.restSec) ?? 10);
    const cycleRestSec = Math.max(0, Number(challenge.cycleRestSec) || 60);

    for (let c = 0; c < cycles; c++) {
      const cycleExList =
        challenge.cycleExercises?.[c] || challenge.roundExercises || [challenge.title];
      for (let r = 0; r < rounds; r++) {
        const exName = cycleExList[r % cycleExList.length] || challenge.title;
        segs.push({
          phase: 'work',
          phaseLabel: cycles > 1 ? `BLOC ${c + 1} · TOUR ${r + 1}/${rounds}` : `EFFORT · ${r + 1}/${rounds}`,
          exercise: exName,
          durationSec: workSec,
          voice: r === rounds - 1 && c === cycles - 1 ? `Dernier tour, ${exName}` : exName,
          roundIndex: r + 1,
          totalRounds: rounds,
          cycleIndex: c + 1,
          totalCycles: cycles,
        });

        const isLastInCycle = r === rounds - 1;
        const isLastOverall = isLastInCycle && c === cycles - 1;
        if (!isLastInCycle && restSec > 0) {
          const nextEx = cycleExList[(r + 1) % cycleExList.length] || challenge.title;
          segs.push({
            phase: 'rest',
            phaseLabel: `REPOS · ${r + 1}/${rounds}`,
            exercise: `À suivre : ${nextEx}`,
            durationSec: restSec,
            voice: 'Repos',
            roundIndex: r + 1,
            totalRounds: rounds,
            cycleIndex: c + 1,
            totalCycles: cycles,
          });
        } else if (isLastInCycle && !isLastOverall && cycleRestSec > 0) {
          const nextBlockTitle = challenge.cycleTitles?.[c + 1] || `Bloc ${c + 2}`;
          segs.push({
            phase: 'rest',
            phaseLabel: `PAUSE BLOC ${c + 1}/${cycles}`,
            exercise: `Prochain bloc : ${nextBlockTitle}`,
            durationSec: cycleRestSec,
            voice: `Pause bloc, prochain bloc ${nextBlockTitle}`,
            roundIndex: rounds,
            totalRounds: rounds,
            cycleIndex: c + 1,
            totalCycles: cycles,
          });
        }
      }
    }
    return segs;
  }

  if (challenge.mode === 'sequence') {
    const steps = challenge.steps || [];
    steps.forEach((st, idx) => {
      segs.push({
        phase: st.kind === 'rest' ? 'rest' : 'work',
        phaseLabel: st.kind === 'rest' ? `REPOS · ${idx + 1}/${steps.length}` : `POSTURE ${idx + 1}/${steps.length}`,
        exercise: st.label || `Étape ${idx + 1}`,
        durationSec: Math.max(3, Number(st.durationSec) || 30),
        voice: st.label || '',
        roundIndex: idx + 1,
        totalRounds: steps.length,
      });
    });
    return segs;
  }

  if (challenge.mode === 'tempo') {
    const sets = Math.max(1, Number(challenge.sets) || 3);
    const reps = Math.max(1, Number(challenge.targetReps) || 10);
    const downSec = Math.max(1, Number(challenge.downSec) || 3);
    const holdBottomSec = Math.max(0, Number(challenge.holdBottomSec) ?? 1);
    const upSec = Math.max(1, Number(challenge.upSec) || 1);
    const holdTopSec = Math.max(0, Number(challenge.holdTopSec) ?? 0);
    const restSec = Math.max(0, Number(challenge.restSec) ?? 60);

    for (let s = 0; s < sets; s++) {
      for (let r = 0; r < reps; r++) {
        segs.push({
          phase: 'down',
          phaseLabel: `DESCENTE · REP ${r + 1}/${reps}`,
          exercise: `Série ${s + 1}/${sets} · ${challenge.exerciseName || challenge.title}`,
          durationSec: downSec,
          voice: r === 0 ? `Série ${s + 1}, descends` : 'Bas',
          repCountAtEnd: s * reps + r,
          posture: 'down',
        });
        if (holdBottomSec > 0) {
          segs.push({
            phase: 'hold',
            phaseLabel: `PAUSE BAS · REP ${r + 1}/${reps}`,
            exercise: `Maintiens en bas`,
            durationSec: holdBottomSec,
            voice: '',
            repCountAtEnd: s * reps + r,
            posture: 'down',
          });
        }
        segs.push({
          phase: 'up',
          phaseLabel: `MONTÉE · REP ${r + 1}/${reps}`,
          exercise: `Pousse vers le haut`,
          durationSec: upSec,
          voice: 'Haut',
          repCountAtEnd: s * reps + r + 1,
          posture: 'up',
        });
        if (holdTopSec > 0) {
          segs.push({
            phase: 'rest',
            phaseLabel: `PAUSE HAUT · REP ${r + 1}/${reps}`,
            exercise: `Verrouille en haut`,
            durationSec: holdTopSec,
            voice: '',
            repCountAtEnd: s * reps + r + 1,
            posture: 'up',
          });
        }
      }
      if (s < sets - 1 && restSec > 0) {
        segs.push({
          phase: 'rest',
          phaseLabel: `REPOS SÉRIE ${s + 1}/${sets}`,
          exercise: `Prochaine série : ${reps} reps`,
          durationSec: restSec,
          voice: `Repos ${restSec} secondes`,
          repCountAtEnd: (s + 1) * reps,
          posture: 'up',
        });
      }
    }
    return segs;
  }

  return segs;
}

export default function ActiveChallengePlayer({
  challenge,
  settings,
  onUpdateSettings,
  localTracks = [],
  boundMusic = null,
  onBindMusic,
  onImportAudioFile,
  onCompleteSession,
  onClose,
}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'countdown' | 'running' | 'paused' | 'finished'
  const [countdownRem, setCountdownRem] = useState(Number(settings.countdownSec) || 5);

  // Musique locale liée à ce défi
  const [selectedTrackId, setSelectedTrackId] = useState(
    boundMusic?.trackId || challenge.defaultTrackId || settings.defaultTrackId || ''
  );
  const [musicStartOffset, setMusicStartOffset] = useState(
    Number(boundMusic?.startOffsetSec ?? challenge.musicStartOffsetSec ?? 0)
  );
  const [syncOffsetSec, setSyncOffsetSec] = useState(0); // Calage fin en direct (-/+ 0.1s ou 0.5s)
  const [musicDrawerOpen, setMusicDrawerOpen] = useState(false);

  const musicCtrlRef = useRef(null);
  const fileInputRef = useRef(null);
  const wakeLockRef = useRef(null);

  // États communs de session
  const [elapsedSec, setElapsedSec] = useState(0);
  const [repsDone, setRepsDone] = useState(0);
  const [splits, setSplits] = useState([]);

  // État modes linéaires (intervals / sequence / tempo)
  const timeline = useMemo(() => buildLinearTimeline(challenge), [challenge]);
  const [segIdx, setSegIdx] = useState(0);
  const [segRemSec, setSegRemSec] = useState(() => timeline[0]?.durationSec || 20);

  // État mode music_cues (Bring Sally Up / Roxanne / Custom)
  const cues = useMemo(() => {
    const raw = Array.isArray(challenge.cues) ? [...challenge.cues] : [];
    return raw.sort((a, b) => a.at - b.at);
  }, [challenge.cues]);
  const totalCueDuration = useMemo(
    () => Number(challenge.totalDurationSec) || Math.ceil((cues[cues.length - 1]?.at || 180) + 4),
    [challenge.totalDurationSec, cues]
  );
  const [activeCueIdx, setActiveCueIdx] = useState(0);

  // État mode EMOM
  const emomInterval = Math.max(10, Number(challenge.intervalSec) || 60);
  const emomTotalRounds = Math.max(1, Number(challenge.rounds) || 10);
  const [emomRound, setEmomRound] = useState(1);
  const [emomRemSec, setEmomRemSec] = useState(emomInterval);
  const [emomRoundDone, setEmomRoundDone] = useState(false);

  // État mode Pyramide
  const rungs = useMemo(
    () => (Array.isArray(challenge.rungs) && challenge.rungs.length > 0 ? challenge.rungs : [1, 2, 3, 4, 5, 4, 3, 2, 1]),
    [challenge.rungs]
  );
  const [rungIdx, setRungIdx] = useState(0);
  const [pyrResting, setPyrResting] = useState(false);
  const [pyrRestRem, setPyrRestRem] = useState(0);
  const [pyrRestTotal, setPyrRestTotal] = useState(15);

  // Refs haute précision pour la boucle d'horloge (aucune dérive)
  const lastFrameRef = useRef(0);
  const lastWarningSecRef = useRef(-1);
  const lastCueFiredRef = useRef(-1);
  const lastBeatIndexRef = useRef(-1);
  const lastMilestoneRef = useRef(0);
  const sessionResultSavedRef = useRef(false);

  const [completedEarly, setCompletedEarly] = useState(false);

  // Initialise le contrôleur de musique locale
  useEffect(() => {
    const ctrl = new LocalMusicController();
    musicCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      musicCtrlRef.current = null;
    };
  }, []);

  // Charge l'URL de la piste sélectionnée depuis IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      if (!selectedTrackId) {
        musicCtrlRef.current?.pause();
        if (musicCtrlRef.current) musicCtrlRef.current.isLoaded = false;
        return;
      }
      const url = await getTrackObjectUrl(selectedTrackId);
      if (active && url && musicCtrlRef.current) {
        musicCtrlRef.current.load(url, {
          volume: settings.musicVolume ?? 0.85,
          loop: challenge.mode !== 'music_cues',
        });
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedTrackId, challenge.mode, settings.musicVolume]);

  useEffect(() => {
    musicCtrlRef.current?.setVolume(settings.musicVolume ?? 0.85);
  }, [settings.musicVolume]);

  // Maintien de l'écran allumé pendant l'effort (Screen Wake Lock)
  useEffect(() => {
    const acquireWakeLock = async () => {
      if (status !== 'running' && status !== 'countdown') return;
      try {
        if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Ignore if unsupported
      }
    };
    acquireWakeLock();
    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [status]);

  const fireSignal = useCallback(
    (kind, voiceText = '') => {
      triggerCueSignal({
        kind,
        voiceText,
        soundMode: settings.soundMode,
        vibration: settings.vibration,
        musicController: musicCtrlRef.current,
        duckMusic: settings.musicDucking,
      });
    },
    [settings.soundMode, settings.vibration, settings.musicDucking]
  );

  const finishChallenge = useCallback(
    (early = false, overrideReps = null, overrideDur = null) => {
      setStatus('finished');
      setCompletedEarly(early);
      musicCtrlRef.current?.pause();
      fireSignal('finish', early ? 'Séance arrêtée' : 'Défi terminé ! Bravo !');

      if (!sessionResultSavedRef.current && onCompleteSession) {
        sessionResultSavedRef.current = true;
        const finalDur = Math.max(1, Math.round(overrideDur ?? elapsedSec));
        const finalReps = overrideReps !== null ? overrideReps : repsDone;
        onCompleteSession({
          challengeId: challenge.id,
          title: challenge.title,
          discipline: challenge.discipline,
          mode: challenge.mode,
          durationSec: finalDur,
          repsCompleted: finalReps,
          completedFull: !early,
        });
      }
    },
    [challenge, elapsedSec, repsDone, fireSignal, onCompleteSession]
  );

  const resetAll = useCallback(() => {
    musicCtrlRef.current?.pause();
    musicCtrlRef.current?.seekTo(musicStartOffset);
    setStatus('idle');
    setElapsedSec(0);
    setRepsDone(0);
    setSplits([]);
    setSegIdx(0);
    setSegRemSec(timeline[0]?.durationSec || 20);
    setActiveCueIdx(0);
    setEmomRound(1);
    setEmomRemSec(emomInterval);
    setEmomRoundDone(false);
    setRungIdx(0);
    setPyrResting(false);
    setPyrRestRem(0);
    setCompletedEarly(false);
    lastWarningSecRef.current = -1;
    lastCueFiredRef.current = -1;
    lastBeatIndexRef.current = -1;
    lastMilestoneRef.current = 0;
    sessionResultSavedRef.current = false;
  }, [timeline, emomInterval, musicStartOffset]);

  const beginActiveExecution = useCallback(() => {
    setStatus('running');
    lastFrameRef.current = performance.now();
    lastWarningSecRef.current = -1;

    if (selectedTrackId && musicCtrlRef.current?.isLoaded) {
      musicCtrlRef.current.playFrom(musicStartOffset);
    }

    if (challenge.mode === 'music_cues') {
      lastCueFiredRef.current = 0;
      setActiveCueIdx(0);
      const firstCue = cues[0];
      fireSignal(
        firstCue?.state === 'down' ? 'down' : 'go',
        firstCue?.voice || 'C’est parti !'
      );
    } else if (challenge.mode === 'intervals' || challenge.mode === 'sequence' || challenge.mode === 'tempo') {
      const first = timeline[0];
      fireSignal(first?.phase === 'down' ? 'down' : 'go', first?.voice || 'C’est parti !');
    } else if (challenge.mode === 'emom') {
      const repsTarget = Number(challenge.repsPerRound) || 10;
      fireSignal('go', `Minute 1, ${repsTarget} répétitions`);
    } else {
      fireSignal('go', 'C’est parti !');
    }
  }, [challenge, cues, timeline, selectedTrackId, musicStartOffset, fireSignal]);

  const startFreshRun = useCallback(() => {
    unlockAudioEngine();
    resetAll();
    const cd = Math.max(0, Number(settings.countdownSec) ?? 5);
    if (cd > 0) {
      if (selectedTrackId && musicCtrlRef.current?.isLoaded) {
        musicCtrlRef.current.primeForPlayback(musicStartOffset);
      }
      setCountdownRem(cd);
      setStatus('countdown');
      lastWarningSecRef.current = cd;
      fireSignal('tick', cd <= 3 ? String(cd) : 'Prépare-toi');
    } else {
      beginActiveExecution();
    }
  }, [resetAll, settings.countdownSec, selectedTrackId, musicStartOffset, fireSignal, beginActiveExecution]);

  // Boucle de compte à rebours initial (PRÊT 5-4-3-2-1)
  useEffect(() => {
    if (status !== 'countdown') return undefined;
    const startTs = performance.now();
    const totalCd = Math.max(1, Number(settings.countdownSec) || 5);
    let rafId;

    const tick = (now) => {
      const passed = (now - startTs) / 1000;
      const rem = Math.max(0, totalCd - passed);
      setCountdownRem(rem);
      const whole = Math.ceil(rem);
      if (whole <= 3 && whole >= 1 && whole !== lastWarningSecRef.current) {
        lastWarningSecRef.current = whole;
        fireSignal('tick', String(whole));
      }
      if (rem <= 0.02) {
        beginActiveExecution();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [status, settings.countdownSec, fireSignal, beginActiveExecution]);

  // Boucle principale haute précision pendant status === 'running'
  useEffect(() => {
    if (status !== 'running') return undefined;
    lastFrameRef.current = performance.now();
    let rafId;

    const loop = (now) => {
      const dt = Math.min(0.25, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      // 1. MODE MUSICAL / BRING SALLY UP / ROXANNE
      if (challenge.mode === 'music_cues') {
        let nextElapsed = elapsedSec + dt;
        const hasPlayingMusic =
          Boolean(selectedTrackId) &&
          musicCtrlRef.current?.isLoaded &&
          musicCtrlRef.current?.audio &&
          !musicCtrlRef.current.audio.paused;

        if (hasPlayingMusic) {
          // Verrouille l'horloge exactement sur la piste audio locale + décalage fin !
          nextElapsed = Math.max(
            0,
            musicCtrlRef.current.getCurrentTime() - musicStartOffset + syncOffsetSec
          );
        }

        setElapsedSec(nextElapsed);

        // Pulsation rythmique synthétique si pas de MP3 local chargé et option activée
        if (!hasPlayingMusic && settings.rhythmPulse && challenge.bpm) {
          const beatSec = 60 / Number(challenge.bpm);
          const beatIdx = Math.floor(nextElapsed / beatSec);
          if (beatIdx > lastBeatIndexRef.current && beatIdx >= 0) {
            lastBeatIndexRef.current = beatIdx;
            fireSignal(beatIdx % 4 === 0 ? 'accent_beat' : 'beat');
          }
        }

        // Recherche du cue actif
        let idx = 0;
        for (let i = cues.length - 1; i >= 0; i--) {
          if (nextElapsed >= cues[i].at) {
            idx = i;
            break;
          }
        }

        if (idx !== lastCueFiredRef.current) {
          lastCueFiredRef.current = idx;
          setActiveCueIdx(idx);
          const cue = cues[idx];
          if (cue) {
            fireSignal(cue.state === 'down' ? 'down' : 'up', cue.voice || cue.label);
            // Compte 1 rep à chaque remontée après un passage en bas
            const completedUps = cues
              .slice(1, idx + 1)
              .filter((c) => c.state === 'up').length;
            setRepsDone(completedUps);
          }
        }

        if (nextElapsed >= totalCueDuration) {
          const totalUps = cues.slice(1).filter((c) => c.state === 'up').length;
          finishChallenge(false, totalUps, totalCueDuration);
          return;
        }
      }

      // 2. MODES LINÉAIRES : TABATA / INTERVALLES / SÉQUENCE GAINAGE / TEMPO
      else if (
        challenge.mode === 'intervals' ||
        challenge.mode === 'sequence' ||
        challenge.mode === 'tempo'
      ) {
        setElapsedSec((prev) => prev + dt);
        setSegRemSec((prevRem) => {
          const nextRem = prevRem - dt;
          const whole = Math.ceil(nextRem);

          if (
            challenge.mode !== 'tempo' &&
            whole <= 3 &&
            whole >= 1 &&
            whole !== lastWarningSecRef.current
          ) {
            lastWarningSecRef.current = whole;
            fireSignal('tick', String(whole));
          } else if (
            challenge.mode === 'tempo' &&
            whole >= 1 &&
            whole !== lastWarningSecRef.current
          ) {
            lastWarningSecRef.current = whole;
            fireSignal('beat');
          }

          if (nextRem <= 0.02) {
            const nextIndex = segIdx + 1;
            lastWarningSecRef.current = -1;
            if (nextIndex >= timeline.length) {
              const totalReps =
                challenge.mode === 'tempo'
                  ? (Number(challenge.sets) || 3) * (Number(challenge.targetReps) || 10)
                  : repsDone;
              finishChallenge(false, totalReps, elapsedSec + dt);
              return 0;
            }
            const nextSeg = timeline[nextIndex];
            setSegIdx(nextIndex);
            if (typeof nextSeg.repCountAtEnd === 'number') {
              setRepsDone(nextSeg.repCountAtEnd);
            }
            const sigKind =
              nextSeg.phase === 'down'
                ? 'down'
                : nextSeg.phase === 'up'
                ? 'up'
                : nextSeg.phase === 'rest'
                ? 'rest'
                : 'work';
            fireSignal(sigKind, nextSeg.voice || '');
            return nextSeg.durationSec;
          }
          return nextRem;
        });
      }

      // 3. MODE EMOM (Fixe ou Progressif Death by...)
      else if (challenge.mode === 'emom') {
        setElapsedSec((prev) => prev + dt);
        setEmomRemSec((prevRem) => {
          const nextRem = prevRem - dt;
          const whole = Math.ceil(nextRem);
          if (whole <= 3 && whole >= 1 && whole !== lastWarningSecRef.current) {
            lastWarningSecRef.current = whole;
            fireSignal('tick', String(whole));
          }
          if (nextRem <= 0.02) {
            lastWarningSecRef.current = -1;
            const currentTarget = challenge.progressive
              ? (Number(challenge.repsPerRound) || 2) +
                (emomRound - 1) * (Number(challenge.repIncrement) || 1)
              : Number(challenge.repsPerRound) || 10;

            const updatedReps = emomRoundDone ? repsDone : repsDone + currentTarget;
            if (!emomRoundDone) {
              setRepsDone(updatedReps);
            }

            if (emomRound >= emomTotalRounds) {
              finishChallenge(false, updatedReps, elapsedSec + dt);
              return 0;
            }
            const nextR = emomRound + 1;
            const nextTarget = challenge.progressive
              ? (Number(challenge.repsPerRound) || 2) +
                (nextR - 1) * (Number(challenge.repIncrement) || 1)
              : Number(challenge.repsPerRound) || 10;
            setEmomRound(nextR);
            setEmomRoundDone(false);
            fireSignal('work', `Minute ${nextR}, ${nextTarget} répétitions`);
            return emomInterval;
          }
          return nextRem;
        });
      }

      // 4. MODE PYRAMIDE
      else if (challenge.mode === 'pyramid') {
        setElapsedSec((prev) => prev + dt);
        if (pyrResting) {
          setPyrRestRem((prevRem) => {
            const nextRem = prevRem - dt;
            const whole = Math.ceil(nextRem);
            if (whole <= 3 && whole >= 1 && whole !== lastWarningSecRef.current) {
              lastWarningSecRef.current = whole;
              fireSignal('tick', String(whole));
            }
            if (nextRem <= 0.02) {
              lastWarningSecRef.current = -1;
              setPyrResting(false);
              const nextRungReps = rungs[rungIdx] || 1;
              fireSignal('work', `Palier ${nextRungReps} répétitions`);
              return 0;
            }
            return nextRem;
          });
        }
      }

      // 5. MODE CHRONO LIBRE / RECORD GAINAGE OU FOR TIME
      else if (challenge.mode === 'stopwatch' || challenge.mode === 'for_time') {
        const nextEl = elapsedSec + dt;
        setElapsedSec(nextEl);
        if (challenge.mode === 'stopwatch') {
          const stepSec = Number(challenge.milestoneEverySec) || 60;
          const milestoneIdx = Math.floor(nextEl / stepSec);
          if (milestoneIdx > lastMilestoneRef.current && milestoneIdx >= 1) {
            lastMilestoneRef.current = milestoneIdx;
            const mins = Math.round((milestoneIdx * stepSec) / 60);
            fireSignal('up', `${mins} minute${mins > 1 ? 's' : ''} ! Continue !`);
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    status,
    challenge,
    elapsedSec,
    segIdx,
    timeline,
    cues,
    totalCueDuration,
    selectedTrackId,
    musicStartOffset,
    syncOffsetSec,
    settings.rhythmPulse,
    emomRound,
    emomTotalRounds,
    emomInterval,
    emomRoundDone,
    repsDone,
    pyrResting,
    rungs,
    rungIdx,
    fireSignal,
    finishChallenge,
  ]);

  const handleTogglePause = () => {
    if (status === 'running') {
      setStatus('paused');
      musicCtrlRef.current?.pause();
    } else if (status === 'paused') {
      unlockAudioEngine();
      setStatus('running');
      if (selectedTrackId && musicCtrlRef.current?.isLoaded) {
        musicCtrlRef.current.resume();
      }
    } else if (status === 'idle') {
      startFreshRun();
    }
  };

  const handleSelectTrack = (trackId) => {
    setSelectedTrackId(trackId);
    if (onBindMusic) {
      onBindMusic(challenge.id, trackId || null, musicStartOffset);
    }
  };

  const handleLocalFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onImportAudioFile) return;
    const saved = await onImportAudioFile(file);
    if (saved?.id) {
      handleSelectTrack(saved.id);
    }
    e.target.value = '';
  };

  // Actions spécifiques aux modes interactifs
  const handleValidatePyramidRung = () => {
    if (status !== 'running' || pyrResting) return;
    playRepTap();
    const curReps = rungs[rungIdx] || 1;
    const nextTotalReps = repsDone + curReps;
    setRepsDone(nextTotalReps);

    if (rungIdx >= rungs.length - 1) {
      finishChallenge(false, nextTotalReps, elapsedSec);
      return;
    }

    const restDur =
      challenge.restMode === 'fixed'
        ? Math.max(5, Number(challenge.fixedRestSec) || 20)
        : Math.max(5, curReps * (Number(challenge.restPerRepSec) || 3));
    setRungIdx(rungIdx + 1);
    setPyrRestTotal(restDur);
    setPyrRestRem(restDur);
    setPyrResting(true);
    lastWarningSecRef.current = -1;
    fireSignal('rest', `Repos ${restDur} secondes`);
  };

  const handleAddForTimeReps = (delta) => {
    if (status === 'idle') startFreshRun();
    playRepTap();
    const target = Number(challenge.targetReps) || 100;
    const nextVal = Math.max(0, repsDone + delta);
    setRepsDone(nextVal);
    if (delta > 0) {
      setSplits((prev) => [{ reps: delta, total: nextVal, at: elapsedSec }, ...prev].slice(0, 12));
    }
    if (nextVal >= target) {
      finishChallenge(false, target, elapsedSec);
    }
  };

  const handleEmomRoundMarkDone = () => {
    if (emomRoundDone) return;
    playRepTap();
    const currentTarget = challenge.progressive
      ? (Number(challenge.repsPerRound) || 2) +
        (emomRound - 1) * (Number(challenge.repIncrement) || 1)
      : Number(challenge.repsPerRound) || 10;
    setRepsDone((prev) => prev + currentTarget);
    setEmomRoundDone(true);
  };

  const currentTrackObj = localTracks.find((t) => t.id === selectedTrackId) || null;

  // Calcul des données d'affichage du Cadran Chronomètre
  let dialPhase = 'work';
  let dialPhaseLabel = 'PRÊT';
  let dialMainValue = '00:00';
  let dialProgress = 0;
  let dialSubLabel = challenge.title;
  let dialSecondary = '';
  let postureState = 'up';

  if (status === 'countdown') {
    dialPhase = 'ready';
    dialPhaseLabel = 'PRÉPARE-TOI';
    dialMainValue = String(Math.max(1, Math.ceil(countdownRem)));
    dialProgress = countdownRem / Math.max(1, Number(settings.countdownSec) || 5);
    dialSubLabel = 'Mise en place';
    dialSecondary = DISCIPLINE_LABELS[challenge.discipline] || '';
  } else if (challenge.mode === 'music_cues') {
    const curCue = cues[activeCueIdx] || { state: 'up', label: 'PRÊT', at: 0 };
    const nextCue = cues[activeCueIdx + 1] || { at: totalCueDuration, label: 'FIN' };
    const segLen = Math.max(0.5, nextCue.at - curCue.at);
    const inSeg = Math.max(0, elapsedSec - curCue.at);
    dialPhase = status === 'idle' ? 'neutral' : curCue.state === 'down' ? 'down' : 'up';
    dialPhaseLabel = status === 'idle' ? 'PRÊT' : curCue.label;
    dialMainValue = formatClock(Math.max(0, totalCueDuration - elapsedSec));
    dialProgress = status === 'idle' ? 0 : Math.min(1, inSeg / segLen);
    dialSubLabel =
      status === 'idle'
        ? `${cues.filter((c) => c.state === 'down').length} transitions · ${formatDurationCompact(totalCueDuration)}`
        : `Prochain : ${nextCue.label} dans ${Math.max(0, nextCue.at - elapsedSec).toFixed(1)}s`;
    dialSecondary = `${repsDone} cycles · ${formatElapsedClock(elapsedSec)}`;
    postureState = curCue.state;
  } else if (
    challenge.mode === 'intervals' ||
    challenge.mode === 'sequence' ||
    challenge.mode === 'tempo'
  ) {
    const seg = timeline[segIdx] || timeline[0];
    dialPhase = status === 'idle' ? 'neutral' : seg?.phase || 'work';
    dialPhaseLabel = status === 'idle' ? 'PRÊT' : seg?.phaseLabel || 'EFFORT';
    dialMainValue = formatClock(segRemSec, challenge.mode === 'tempo');
    dialProgress = seg ? 1 - segRemSec / Math.max(0.1, seg.durationSec) : 0;
    dialSubLabel = seg?.exercise || challenge.title;
    dialSecondary =
      challenge.mode === 'tempo'
        ? `${repsDone} reps effectuées`
        : `Étape ${segIdx + 1} / ${timeline.length}`;
    postureState = seg?.posture || (seg?.phase === 'rest' ? 'up' : 'down');
  } else if (challenge.mode === 'emom') {
    const curTarget = challenge.progressive
      ? (Number(challenge.repsPerRound) || 2) +
        (emomRound - 1) * (Number(challenge.repIncrement) || 1)
      : Number(challenge.repsPerRound) || 10;
    dialPhase = status === 'idle' ? 'neutral' : emomRoundDone ? 'rest' : 'work';
    dialPhaseLabel = emomRoundDone ? 'REPOS GAGNÉ' : `MINUTE ${emomRound}/${emomTotalRounds}`;
    dialMainValue = formatClock(emomRemSec);
    dialProgress = 1 - emomRemSec / emomInterval;
    dialSubLabel = `${curTarget} ${challenge.exerciseName || 'répétitions'}`;
    dialSecondary = `Total : ${repsDone} reps`;
    postureState = emomRoundDone ? 'up' : 'down';
  } else if (challenge.mode === 'pyramid') {
    const curRung = rungs[rungIdx] || 1;
    dialPhase = status === 'idle' ? 'neutral' : pyrResting ? 'rest' : 'work';
    dialPhaseLabel = pyrResting ? 'REPOS PALIER' : `PALIER ${rungIdx + 1}/${rungs.length}`;
    dialMainValue = pyrResting ? formatClock(pyrRestRem) : `${curRung}`;
    dialProgress = pyrResting
      ? 1 - pyrRestRem / Math.max(1, pyrRestTotal)
      : rungIdx / Math.max(1, rungs.length);
    dialSubLabel = pyrResting
      ? `À suivre : ${curRung} reps`
      : `${curRung} ${challenge.exerciseName || 'répétitions'} à valider`;
    dialSecondary = `${repsDone} / ${rungs.reduce((a, b) => a + b, 0)} reps · ${formatElapsedClock(elapsedSec)}`;
    postureState = pyrResting ? 'up' : 'down';
  } else if (challenge.mode === 'for_time') {
    const target = Number(challenge.targetReps) || 100;
    dialPhase = status === 'idle' ? 'neutral' : 'work';
    dialPhaseLabel = `OBJECTIF ${target}`;
    dialMainValue = formatClock(elapsedSec, true);
    dialProgress = Math.min(1, repsDone / target);
    dialSubLabel = `${repsDone} / ${target} ${challenge.exerciseName || 'reps'}`;
    dialSecondary = `${Math.max(0, target - repsDone)} restantes`;
  } else {
    // stopwatch / Record gainage libre
    dialPhase = status === 'idle' ? 'neutral' : 'work';
    dialPhaseLabel = status === 'idle' ? 'CHRONO LIBRE' : 'EN EFFORT';
    dialMainValue = formatClock(elapsedSec, true);
    dialProgress = (elapsedSec % 60) / 60;
    dialSubLabel = challenge.title;
    dialSecondary = elapsedSec >= 60 ? `${Math.floor(elapsedSec / 60)} min franchie(s)` : 'Palier suivant : 01:00';
    postureState = 'down';
  }

  // ÉCRAN DE FIN / BILAN
  if (status === 'finished') {
    return (
      <div className="fixed inset-0 z-50 bg-[var(--bg-app)] text-[var(--ink)] flex flex-col justify-between p-5 pt-safe pb-safe animate-in">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-secondary)]"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-w-md w-full mx-auto space-y-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[var(--olive-soft)] border border-[var(--olive-line)] text-xs font-semibold text-[var(--olive)]">
            <Trophy className="w-3.5 h-3.5" />
            <span>{completedEarly ? 'Performance enregistrée' : 'Défi complété'}</span>
          </div>

          <div>
            <h2 className="text-2xl font-bold font-display text-[var(--ink)]">
              {challenge.title}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Ajouté automatiquement à ton journal et tes records
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="surface p-4 text-center">
              <span className="eyebrow block">Durée</span>
              <span className="mono-nums text-2xl font-bold text-[var(--ink)] mt-1 block">
                {formatElapsedClock(elapsedSec)}
              </span>
            </div>
            <div className="surface p-4 text-center">
              <span className="eyebrow block">
                {challenge.discipline === 'gainage' && repsDone === 0 ? 'Discipline' : 'Répétitions'}
              </span>
              <span className="mono-nums text-2xl font-bold text-[var(--signal)] mt-1 block">
                {challenge.discipline === 'gainage' && repsDone === 0
                  ? 'Gainage'
                  : repsDone}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button type="button" onClick={startFreshRun} className="btn-ghost flex-1 py-3">
              <RotateCcw className="w-4 h-4" />
              Recommencer
            </button>
            <button type="button" onClick={onClose} className="btn-solid flex-1 py-3">
              <Check className="w-4 h-4" />
              Terminer
            </button>
          </div>
        </div>

        <div className="h-4" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] text-[var(--ink)] flex flex-col pt-safe pb-safe overflow-hidden animate-in">
      {/* Barre supérieure épurée */}
      <header className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[var(--line)] shrink-0">
        <div className="min-w-0">
          <span className="eyebrow block">
            {DISCIPLINE_LABELS[challenge.discipline] || 'Défi'}
          </span>
          <h2 className="text-sm font-semibold text-[var(--ink)] truncate">
            {challenge.title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMusicDrawerOpen((v) => !v)}
            className={`h-9 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              selectedTrackId
                ? 'bg-[var(--signal-soft)] border-[var(--signal-line)] text-[var(--signal)]'
                : 'bg-[var(--bg-surface)] border-[var(--line)] text-[var(--ink-secondary)]'
            }`}
            title="Musique locale"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="max-w-[78px] truncate hidden xs:inline">
              {currentTrackObj ? currentTrackObj.name : 'Musique'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const order = ['both', 'beeps', 'voice', 'silent'];
              const next = order[(order.indexOf(settings.soundMode) + 1) % order.length];
              onUpdateSettings({ ...settings, soundMode: next });
            }}
            className="h-9 px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] text-[var(--ink-secondary)] inline-flex items-center gap-1 text-[11px] font-medium"
            title="Mode audio des repères"
          >
            {settings.soundMode === 'silent' ? (
              <VolumeX className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[var(--ink)]" />
            )}
            <span>
              {settings.soundMode === 'both'
                ? 'Bips+Voix'
                : settings.soundMode === 'beeps'
                ? 'Bips'
                : settings.soundMode === 'voice'
                ? 'Voix'
                : 'Muet'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              musicCtrlRef.current?.pause();
              onClose();
            }}
            className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-secondary)]"
            aria-label="Quitter"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Tiroir Musique Locale (dépliable à tout moment sans quitter le défi) */}
      {musicDrawerOpen && (
        <div className="px-4 py-3 bg-[var(--bg-surface)] border-b border-[var(--line)] space-y-2.5 shrink-0 animate-in">
          <div className="flex items-center justify-between gap-2">
            <span className="eyebrow">Musique locale sur ce défi</span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-ghost !py-1 !px-2.5 !text-[11px]"
            >
              <Upload className="w-3 h-3" />
              Importer un MP3
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus"
              onChange={handleLocalFilePick}
              className="hidden"
            />
          </div>

          {localTracks.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)]">
              Aucune piste locale enregistrée. Importe un MP3 / M4A depuis ton téléphone (ex :{' '}
              {challenge.suggestedTrackHint || 'ta musique préférée'}).
            </p>
          ) : (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => handleSelectTrack('')}
                className={!selectedTrackId ? 'tag-active !text-[11px]' : 'tag !text-[11px]'}
              >
                Sans musique
              </button>
              {localTracks.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => handleSelectTrack(tr.id)}
                  className={
                    selectedTrackId === tr.id
                      ? 'tag-active !text-[11px] max-w-[180px] truncate'
                      : 'tag !text-[11px] max-w-[180px] truncate'
                  }
                >
                  {tr.name}
                </button>
              ))}
            </div>
          )}

          {selectedTrackId && (
            <div className="flex items-center justify-between gap-3 pt-1 text-xs">
              <div className="flex items-center gap-2 flex-1">
                <span className="text-[11px] text-[var(--ink-muted)] shrink-0">Volume</span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={settings.musicVolume ?? 0.85}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
                  }
                  className="flex-1 accent-[var(--signal)]"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, musicDucking: !settings.musicDucking })
                }
                className={`px-2 py-1 rounded-md border text-[11px] font-medium ${
                  settings.musicDucking
                    ? 'border-[var(--olive-line)] text-[var(--olive)] bg-[var(--olive-soft)]'
                    : 'border-[var(--line)] text-[var(--ink-muted)]'
                }`}
              >
                Auto-baisse {settings.musicDucking ? 'ON' : 'OFF'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Corps central : Cadran Chronomètre + Repères visuels */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col justify-center items-center gap-4 max-w-md w-full mx-auto">
        {/* Silhouette de posture (affichée sur les défis musicaux & tempo) */}
        {(challenge.mode === 'music_cues' || challenge.mode === 'tempo') && (
          <div className="w-full surface-inset py-2 px-4 flex items-center justify-between gap-3">
            <PostureCueGraphic discipline={challenge.discipline} state={postureState} />
            <div className="text-right shrink-0">
              <span className="eyebrow block">Position</span>
              <span
                className="font-display text-lg font-bold block"
                style={{
                  color: postureState === 'down' ? 'var(--signal)' : 'var(--olive)',
                }}
              >
                {postureState === 'down' ? 'BAS' : 'HAUT'}
              </span>
            </div>
          </div>
        )}

        {/* Cadran principal */}
        <ChronoDial
          progress={dialProgress}
          phase={dialPhase}
          phaseLabel={dialPhaseLabel}
          mainValue={dialMainValue}
          subLabel={dialSubLabel}
          secondaryText={dialSecondary}
          size={252}
        />

        {/* Barre de progression globale & synchro fine pour défis musicaux (Bring Sally Up / Roxanne) */}
        {challenge.mode === 'music_cues' && (
          <div className="w-full space-y-2.5">
            <div className="w-full h-2 rounded-full bg-[var(--bg-inset)] border border-[var(--line)] overflow-hidden relative">
              <div
                className="h-full bg-[var(--signal)] transition-all duration-150"
                style={{ width: `${Math.min(100, (elapsedSec / Math.max(1, totalCueDuration)) * 100)}%` }}
              />
            </div>

            {selectedTrackId ? (
              <div className="surface-inset px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[var(--ink-muted)]">
                  Calage MP3 ({syncOffsetSec >= 0 ? '+' : ''}
                  {syncOffsetSec.toFixed(1)}s)
                </span>
                <div className="flex items-center gap-1">
                  {[-0.5, -0.1, 0.1, 0.5].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSyncOffsetSec((prev) => Math.round((prev + d) * 10) / 10)}
                      className="px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--line)] mono-nums text-[var(--ink)]"
                    >
                      {d > 0 ? `+${d}` : d}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] px-1">
                <span>
                  {challenge.suggestedTrackHint || 'Piste locale optionnelle'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, rhythmPulse: !settings.rhythmPulse })
                  }
                  className="underline text-[var(--ink-secondary)]"
                >
                  Rythme {challenge.bpm || 104} BPM : {settings.rhythmPulse ? 'ON' : 'OFF'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Contrôles tactiles géants pour mode PYRAMIDE */}
        {challenge.mode === 'pyramid' && (
          <div className="w-full space-y-3">
            <div className="flex items-end justify-center gap-1 h-12 px-2">
              {rungs.map((val, idx) => {
                const maxVal = Math.max(1, ...rungs);
                const done = idx < rungIdx;
                const current = idx === rungIdx;
                return (
                  <div
                    key={`${idx}_${val}`}
                    className="flex-1 rounded-t transition-all"
                    style={{
                      height: `${Math.max(18, Math.round((val / maxVal) * 100))}%`,
                      backgroundColor: done
                        ? 'var(--olive)'
                        : current
                        ? 'var(--signal)'
                        : 'var(--bg-chip)',
                    }}
                  />
                );
              })}
            </div>

            {status === 'running' && (
              pyrResting ? (
                <button
                  type="button"
                  onClick={() => {
                    setPyrResting(false);
                    setPyrRestRem(0);
                    fireSignal('work', `Palier ${rungs[rungIdx]} répétitions`);
                  }}
                  className="btn-ghost w-full py-3"
                >
                  <SkipForward className="w-4 h-4" />
                  Passer le repos ({rungs[rungIdx]} reps)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleValidatePyramidRung}
                  className="btn-signal w-full py-4 text-base"
                >
                  <Check className="w-5 h-5" />
                  Valider {rungs[rungIdx]} {challenge.exerciseName || 'reps'}
                </button>
              )
            )}
          </div>
        )}

        {/* Contrôles tactiles géants pour mode EMOM */}
        {challenge.mode === 'emom' && status === 'running' && (
          <div className="w-full flex items-center gap-2">
            <button
              type="button"
              onClick={handleEmomRoundMarkDone}
              disabled={emomRoundDone}
              className={`flex-1 py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                emomRoundDone
                  ? 'bg-[var(--olive-soft)] border border-[var(--olive-line)] text-[var(--olive)]'
                  : 'btn-signal'
              }`}
            >
              <Check className="w-4 h-4" />
              {emomRoundDone ? 'Série faite — Récupère' : 'Série terminée'}
            </button>

            {challenge.progressive && (
              <button
                type="button"
                onClick={() => finishChallenge(true, repsDone, elapsedSec)}
                className="btn-ghost py-3.5 px-3.5"
                title="Arrêter à la limite"
              >
                <Flag className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Compteurs tactiles rapides pour mode FOR TIME (100 Pompes, etc.) */}
        {challenge.mode === 'for_time' && (
          <div className="w-full space-y-2.5">
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleAddForTimeReps(-1)}
                className="btn-ghost py-3.5 mono-nums"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => handleAddForTimeReps(1)}
                className="btn-solid py-3.5 mono-nums text-base"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => handleAddForTimeReps(5)}
                className="btn-signal py-3.5 mono-nums text-base"
              >
                +5
              </button>
              <button
                type="button"
                onClick={() => handleAddForTimeReps(10)}
                className="btn-signal py-3.5 mono-nums text-base"
              >
                +10
              </button>
            </div>
            {splits.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px] mono-nums text-[var(--ink-muted)]">
                {splits.map((sp, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--line)] shrink-0"
                  >
                    +{sp.reps} ({formatElapsedClock(sp.at)})
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Aperçu étape suivante pour Tabata / Séquence */}
        {(challenge.mode === 'intervals' || challenge.mode === 'sequence') &&
          timeline[segIdx + 1] && (
            <div className="w-full surface-inset px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-[var(--ink-muted)] flex items-center gap-1">
                <ChevronRight className="w-3.5 h-3.5" />
                À suivre
              </span>
              <span className="font-medium text-[var(--ink)] truncate">
                {timeline[segIdx + 1].exercise} · {timeline[segIdx + 1].durationSec}s
              </span>
            </div>
          )}

        {/* Consigne courte avant démarrage */}
        {status === 'idle' && challenge.instructions && (
          <p className="text-xs text-[var(--ink-secondary)] text-center leading-relaxed px-2">
            {challenge.instructions}
          </p>
        )}
      </div>

      {/* Dock de commande principal en bas (gros boutons ergonomiques) */}
      <footer className="px-4 py-3.5 border-t border-[var(--line)] bg-[var(--bg-surface)] shrink-0">
        <div className="max-w-md mx-auto flex items-center gap-2.5">
          {status !== 'idle' && (
            <button
              type="button"
              onClick={resetAll}
              className="w-12 h-12 rounded-xl bg-[var(--bg-chip)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-secondary)] shrink-0"
              title="Réinitialiser"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleTogglePause}
            className={`flex-1 h-12 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.985] ${
              status === 'running'
                ? 'bg-[var(--bg-chip)] border border-[var(--line-strong)] text-[var(--ink)]'
                : 'btn-signal h-12'
            }`}
          >
            {status === 'running' ? (
              <>
                <Pause className="w-4 h-4" />
                Pause
              </>
            ) : status === 'paused' ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                Reprendre
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Démarrer le défi
              </>
            )}
          </button>

          {(status === 'running' || status === 'paused') && (
            <button
              type="button"
              onClick={() =>
                finishChallenge(
                  challenge.mode !== 'stopwatch',
                  repsDone,
                  elapsedSec
                )
              }
              className="h-12 px-4 rounded-xl bg-[var(--btn-solid-bg)] text-[var(--btn-solid-ink)] font-semibold text-xs flex items-center gap-1.5 shrink-0"
              title="Terminer et enregistrer le score"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{challenge.mode === 'stopwatch' ? 'Stop' : 'Valider'}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
