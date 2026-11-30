import React, { useState, useRef, useEffect } from 'react';
import {
  Music,
  Upload,
  Play,
  Square,
  Trash2,
  Trophy,
  Flame,
  Smartphone,
  RotateCcw,
} from 'lucide-react';
import {
  formatDurationCompact,
  formatElapsedClock,
} from '../utils/timeFormat';
import { DISCIPLINE_LABELS } from '../data/challengesData';
import { getTrackObjectUrl } from '../storage/cadenceStore';

export default function JournalTab({
  records,
  history = [],
  allChallenges = [],
  localTracks = [],
  settings,
  onUpdateSettings,
  onImportAudioFiles,
  onDeleteTrack,
  onDeleteHistoryEntry,
  onRelaunchChallenge,
}) {
  const [subView, setSubView] = useState('records'); // 'records' | 'music' | 'settings'
  const [previewTrackId, setPreviewTrackId] = useState(null);
  const previewAudioRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const handleTogglePreview = async (trackId) => {
    if (previewTrackId === trackId) {
      previewAudioRef.current?.pause();
      setPreviewTrackId(null);
      return;
    }
    const url = await getTrackObjectUrl(trackId);
    if (!url) return;
    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.onended = () => setPreviewTrackId(null);
    }
    previewAudioRef.current.src = url;
    previewAudioRef.current.volume = settings.musicVolume ?? 0.85;
    previewAudioRef.current.play().catch(() => {});
    setPreviewTrackId(trackId);
  };

  const handleMultiFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    await onImportAudioFiles(files);
    e.target.value = '';
  };

  const isNative =
    typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

  return (
    <div className="space-y-4 pb-8 animate-in">
      <div className="flex items-end justify-between">
        <div>
          <span className="eyebrow block">Suivi & Bibliothèque</span>
          <h1 className="text-xl font-bold font-display text-[var(--ink)] mt-0.5">
            Journal & Musiques
          </h1>
        </div>
        {records.streak > 0 && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--signal-soft)] border border-[var(--signal-line)] text-xs font-semibold text-[var(--signal)] mono-nums">
            <Flame className="w-3.5 h-3.5" />
            <span>{records.streak} j</span>
          </div>
        )}
      </div>

      {/* Sous-navigation propre */}
      <div className="grid grid-cols-3 seg-bar">
        {[
          { id: 'records', label: 'Records & Logs' },
          { id: 'music', label: `Musiques (${localTracks.length})` },
          { id: 'settings', label: 'Réglages' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubView(tab.id)}
            className={`py-2 px-2 seg-btn truncate ${
              subView === tab.id ? 'seg-btn-active' : ''
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* VUE 1 : RECORDS & HISTORIQUE */}
      {subView === 'records' && (
        <div className="space-y-4">
          <section className="grid grid-cols-2 gap-2.5">
            <div className="surface p-4">
              <span className="eyebrow block">Record Gainage</span>
              <span className="mono-nums text-xl font-bold text-[var(--ink)] mt-1 block">
                {records.bestPlankSec > 0 ? formatElapsedClock(records.bestPlankSec) : '—'}
              </span>
            </div>
            <div className="surface p-4">
              <span className="eyebrow block">Record Bring Sally Up</span>
              <span className="mono-nums text-xl font-bold text-[var(--signal)] mt-1 block">
                {records.bestSallySec > 0 ? formatElapsedClock(records.bestSallySec) : '—'}
              </span>
            </div>
            <div className="surface p-4">
              <span className="eyebrow block">Max Pompes / défi</span>
              <span className="mono-nums text-xl font-bold text-[var(--ink)] mt-1 block">
                {records.maxPushupsSession > 0 ? `${records.maxPushupsSession}` : '—'}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)] mono-nums">
                Cumul : {records.totalPushups}
              </span>
            </div>
            <div className="surface p-4">
              <span className="eyebrow block">Max Tractions / défi</span>
              <span className="mono-nums text-xl font-bold text-[var(--ink)] mt-1 block">
                {records.maxPullupsSession > 0 ? `${records.maxPullupsSession}` : '—'}
              </span>
              <span className="text-[11px] text-[var(--ink-muted)] mono-nums">
                Cumul : {records.totalPullups}
              </span>
            </div>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="eyebrow">
                Historique ({history.length} séance{history.length > 1 ? 's' : ''})
              </span>
              <span className="text-[11px] mono-nums text-[var(--ink-muted)]">
                {records.totalMinutes} min cumulées
              </span>
            </div>

            {history.length === 0 ? (
              <div className="surface p-8 text-center space-y-1">
                <Trophy className="w-5 h-5 text-[var(--ink-muted)] mx-auto mb-1" />
                <p className="text-sm font-medium text-[var(--ink-secondary)]">
                  Aucune séance enregistrée
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Tes temps, répétitions et records apparaîtront ici dès ton premier défi.
                </p>
              </div>
            ) : (
              history.map((item) => {
                const matchedChallenge = allChallenges.find((c) => c.id === item.challengeId);
                return (
                  <div
                    key={item.id}
                    className="surface p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[11px] mono-nums text-[var(--ink-muted)]">
                        <span>{item.date}</span>
                        <span>·</span>
                        <span>{DISCIPLINE_LABELS[item.discipline] || item.discipline}</span>
                      </div>
                      <p className="text-sm font-semibold text-[var(--ink)] truncate mt-0.5">
                        {item.title}
                      </p>
                      <p className="text-xs mono-nums text-[var(--ink-secondary)] mt-0.5">
                        {formatElapsedClock(item.durationSec)}
                        {item.repsCompleted > 0 ? ` · ${item.repsCompleted} reps` : ''}
                        {item.completedFull ? ' · Complet' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {matchedChallenge && (
                        <button
                          type="button"
                          onClick={() => onRelaunchChallenge(matchedChallenge)}
                          className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                          title="Relancer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteHistoryEntry(item.id)}
                        className="w-8 h-8 rounded-lg text-[var(--ink-muted)] hover:text-[var(--signal)] flex items-center justify-center"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* VUE 2 : BIBLIOTHÈQUE MUSIQUE LOCALE PERSISTANTE */}
      {subView === 'music' && (
        <div className="space-y-3">
          <div className="surface p-4 space-y-3">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Tes musiques locales
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                Importe tes fichiers audio (MP3, M4A, WAV, OGG) depuis ton téléphone : ils restent enregistrés dans l’application pour être lancés sur Bring Sally Up, Tabata ou tes défis personnalisés.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-signal w-full"
            >
              <Upload className="w-4 h-4" />
              Importer des fichiers audio locaux
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus"
              multiple
              onChange={handleMultiFileChange}
              className="hidden"
            />
          </div>

          {localTracks.length === 0 ? (
            <div className="surface p-8 text-center space-y-1">
              <Music className="w-5 h-5 text-[var(--ink-muted)] mx-auto mb-1" />
              <p className="text-sm font-medium text-[var(--ink-secondary)]">
                Aucune piste importée
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Ajoute tes morceaux préférés pour les lier à tes défis.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {localTracks.map((tr) => {
                const isPlaying = previewTrackId === tr.id;
                return (
                  <div
                    key={tr.id}
                    className="surface p-3.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleTogglePreview(tr.id)}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isPlaying
                          ? 'bg-[var(--signal)] text-white'
                          : 'bg-[var(--bg-inset)] border border-[var(--line)] text-[var(--ink)]'
                      }`}
                    >
                      {isPlaying ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--ink)] truncate">
                        {tr.name}
                      </p>
                      <p className="text-[11px] mono-nums text-[var(--ink-muted)]">
                        {tr.durationSec > 0 ? formatDurationCompact(tr.durationSec) : 'Audio local'}
                        {tr.sizeBytes ? ` · ${(tr.sizeBytes / 1048576).toFixed(1)} Mo` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying) {
                          previewAudioRef.current?.pause();
                          setPreviewTrackId(null);
                        }
                        onDeleteTrack(tr.id);
                      }}
                      className="w-8 h-8 rounded-lg text-[var(--ink-muted)] hover:text-[var(--signal)] flex items-center justify-center shrink-0"
                      title="Retirer cette piste"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VUE 3 : RÉGLAGES */}
      {subView === 'settings' && (
        <div className="space-y-3">
          <section className="surface p-4 space-y-3">
            <span className="eyebrow block">Apparence</span>
            <div className="grid grid-cols-3 seg-bar">
              {[
                { id: 'dark', label: 'Sombre' },
                { id: 'light', label: 'Clair' },
                { id: 'oled', label: 'Noir' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, theme: t.id })}
                  className={`py-2 seg-btn ${settings.theme === t.id ? 'seg-btn-active' : ''}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </section>

          <section className="surface p-4 space-y-3">
            <span className="eyebrow block">Repères sonores & Décompte</span>

            <div className="grid grid-cols-4 seg-bar">
              {[
                { id: 'both', label: 'Bips+Voix' },
                { id: 'beeps', label: 'Bips' },
                { id: 'voice', label: 'Voix FR' },
                { id: 'silent', label: 'Muet' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, soundMode: m.id })}
                  className={`py-1.5 seg-btn text-[11px] ${
                    settings.soundMode === m.id ? 'seg-btn-active' : ''
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-xs text-[var(--ink-secondary)] block">
                Compte à rebours avant départ
              </span>
              <div className="grid grid-cols-4 seg-bar">
                {[0, 3, 5, 10].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, countdownSec: sec })}
                    className={`py-1.5 seg-btn mono-nums ${
                      Number(settings.countdownSec) === sec ? 'seg-btn-active' : ''
                    }`}
                  >
                    {sec === 0 ? 'Direct' : `${sec}s`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {[
                {
                  key: 'musicDucking',
                  label: 'Baisser automatiquement la musique pendant les bips et la voix',
                },
                {
                  key: 'rhythmPulse',
                  label: 'Pulsation rythmique sur Bring Sally Up sans MP3',
                },
                {
                  key: 'vibration',
                  label: 'Retour vibrant aux transitions',
                },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, [opt.key]: !settings[opt.key] })
                  }
                  className="w-full p-3 rounded-xl bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-between gap-3 text-left"
                >
                  <span className="text-xs text-[var(--ink)]">{opt.label}</span>
                  <span
                    className={`mono-nums text-[11px] font-bold shrink-0 ${
                      settings[opt.key] ? 'text-[var(--olive)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {settings[opt.key] ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {!isNative && (
            <a
              href="https://github.com/axeldelaro/cadence/releases/download/apk-latest/Cadence.apk"
              target="_blank"
              rel="noreferrer"
              className="surface p-4 flex items-center justify-between gap-3 hover:border-[var(--line-strong)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-4 h-4 text-[var(--signal)] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Installer sur Android
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Télécharger le fichier Cadence.apk
                  </p>
                </div>
              </div>
              <span className="mono-nums text-xs font-semibold text-[var(--signal)]">
                APK
              </span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
