import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Flame,
  Timer,
  PlusSquare,
  BarChart3,
  Sun,
  Moon,
  Contrast,
  Music,
} from 'lucide-react';
import { PRESET_CHALLENGES } from './data/challengesData';
import {
  loadSettings,
  saveSettings,
  loadCustomChallenges,
  saveCustomChallenge,
  deleteCustomChallenge,
  loadFavorites,
  toggleFavoriteChallenge,
  loadChallengeMusicMap,
  bindMusicToChallenge,
  loadHistory,
  appendHistoryEntry,
  deleteHistoryEntry,
  computePersonalRecords,
  listLocalTracks,
  saveLocalAudioFile,
  deleteLocalTrack,
} from './storage/cadenceStore';
import ChallengesTab from './components/ChallengesTab';
import QuickTimerTab from './components/QuickTimerTab';
import CustomBuilderTab from './components/CustomBuilderTab';
import JournalTab from './components/JournalTab';
import ActiveChallengePlayer from './components/ActiveChallengePlayer';

const NAV_ITEMS = [
  { id: 'challenges', label: 'Défis', icon: Flame },
  { id: 'timer', label: 'Chrono', icon: Timer },
  { id: 'create', label: 'Créer', icon: PlusSquare },
  { id: 'journal', label: 'Journal', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('challenges');
  const [settings, setSettings] = useState(() => loadSettings());
  const [customChallenges, setCustomChallenges] = useState(() => loadCustomChallenges());
  const [favorites, setFavorites] = useState(() => loadFavorites());
  const [challengeMusicMap, setChallengeMusicMap] = useState(() => loadChallengeMusicMap());
  const [history, setHistory] = useState(() => loadHistory());
  const [localTracks, setLocalTracks] = useState([]);

  const [runningChallenge, setRunningChallenge] = useState(null);
  const [editingSeed, setEditingSeed] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2200);
  };

  // Application du thème (Sombre / Clair / Noir OLED)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-light', 'theme-oled');
    let metaColor = '#121211';
    if (settings.theme === 'light') {
      root.classList.add('theme-light');
      metaColor = '#f4f1ea';
    } else if (settings.theme === 'oled') {
      root.classList.add('dark', 'theme-oled');
      metaColor = '#000000';
    } else {
      root.classList.add('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', metaColor);
  }, [settings.theme]);

  // Charge la bibliothèque de musiques locales depuis IndexedDB au démarrage
  useEffect(() => {
    listLocalTracks().then(setLocalTracks).catch(() => {});
  }, []);

  // Navigation naturelle avec le geste Retour Android
  const hasBackLayer = Boolean(runningChallenge) || activeTab !== 'challenges';
  const backRef = useRef({ running: Boolean(runningChallenge), activeTab });
  backRef.current = { running: Boolean(runningChallenge), activeTab };
  const guardArmedRef = useRef(false);
  const ignorePopRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (hasBackLayer && !guardArmedRef.current) {
      window.history.pushState({ cadenceGuard: true }, '');
      guardArmedRef.current = true;
    } else if (!hasBackLayer && guardArmedRef.current) {
      guardArmedRef.current = false;
      ignorePopRef.current = true;
      window.history.back();
    }
  }, [hasBackLayer]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onPop = () => {
      guardArmedRef.current = false;
      if (ignorePopRef.current) {
        ignorePopRef.current = false;
        return;
      }
      const cur = backRef.current;
      if (cur.running) {
        setRunningChallenge(null);
        if (cur.activeTab !== 'challenges') {
          window.history.pushState({ cadenceGuard: true }, '');
          guardArmedRef.current = true;
        }
      } else if (cur.activeTab !== 'challenges') {
        setActiveTab('challenges');
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const allChallenges = useMemo(
    () => [...customChallenges, ...PRESET_CHALLENGES],
    [customChallenges]
  );

  const records = useMemo(() => computePersonalRecords(history), [history]);

  const handleUpdateSettings = (next) => {
    const saved = saveSettings(next);
    setSettings(saved);
  };

  const handleCycleTheme = () => {
    const order = ['dark', 'light', 'oled'];
    const nextTheme = order[(order.indexOf(settings.theme) + 1) % order.length];
    handleUpdateSettings({ ...settings, theme: nextTheme });
  };

  const handleImportSingleAudioFile = async (file) => {
    const meta = await saveLocalAudioFile(file);
    if (meta) {
      const updated = await listLocalTracks();
      setLocalTracks(updated);
      showToast(`Piste ajoutée : ${meta.name}`);
    }
    return meta;
  };

  const handleImportMultipleAudioFiles = async (files) => {
    let added = 0;
    for (const f of files) {
      const m = await saveLocalAudioFile(f);
      if (m) added += 1;
    }
    const updated = await listLocalTracks();
    setLocalTracks(updated);
    if (added > 0) {
      showToast(`${added} piste${added > 1 ? 's' : ''} enregistrée${added > 1 ? 's' : ''}`);
    }
  };

  const handleDeleteTrack = async (trackId) => {
    await deleteLocalTrack(trackId);
    const updated = await listLocalTracks();
    setLocalTracks(updated);
    showToast('Piste retirée');
  };

  const handleBindMusic = (challengeId, trackId, startOffsetSec = 0) => {
    const nextMap = bindMusicToChallenge(challengeId, trackId, startOffsetSec);
    setChallengeMusicMap(nextMap);
  };

  const handleSaveCustomChallenge = (payload) => {
    const nextList = saveCustomChallenge(payload);
    setCustomChallenges(nextList);
    setEditingSeed(null);
    setActiveTab('challenges');
    showToast(`Défi « ${payload.title} » enregistré`);
  };

  const handleSaveAndLaunchCustom = (payload) => {
    const nextList = saveCustomChallenge(payload);
    setCustomChallenges(nextList);
    setEditingSeed(null);
    setRunningChallenge(payload);
  };

  const handleCompleteSession = (sessionData) => {
    const nextHistory = appendHistoryEntry(sessionData);
    setHistory(nextHistory);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--ink)]">
      {/* En-tête minimaliste industriel */}
      <header className="sticky top-0 z-30 bg-[var(--bg-app)]/92 backdrop-blur-md border-b border-[var(--line)] pt-safe">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--line-strong)] flex items-center justify-center">
              <svg viewBox="0 0 28 28" className="w-4 h-4" aria-hidden="true">
                <circle cx="14" cy="14" r="10.5" fill="none" stroke="var(--line-strong)" strokeWidth="2.2" />
                <circle
                  cx="14"
                  cy="14"
                  r="10.5"
                  fill="none"
                  stroke="var(--signal)"
                  strokeWidth="2.2"
                  strokeDasharray="44 66"
                  strokeLinecap="round"
                  transform="rotate(-90 14 14)"
                />
                <path
                  d="M9.5 16.5 L14 10 L18.5 16.5"
                  fill="none"
                  stroke="var(--ink)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="font-display font-bold tracking-tight text-[16px] text-[var(--ink)]">
              CADENCE
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('journal')}
              className="h-8 px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] inline-flex items-center gap-1.5"
              title="Bibliothèque musicale locale"
            >
              <Music className="w-3.5 h-3.5 text-[var(--signal)]" />
              <span className="mono-nums">{localTracks.length}</span>
            </button>

            <button
              type="button"
              onClick={handleCycleTheme}
              className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              title="Changer d'ambiance (Sombre / Clair / Noir)"
              aria-label="Changer le thème"
            >
              {settings.theme === 'light' ? (
                <Sun className="w-4 h-4" />
              ) : settings.theme === 'oled' ? (
                <Contrast className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Contenu principal */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-4 pb-24">
        {activeTab === 'challenges' && (
          <ChallengesTab
            allChallenges={allChallenges}
            favorites={favorites}
            challengeMusicMap={challengeMusicMap}
            localTracks={localTracks}
            records={records}
            onStartChallenge={(ch) => setRunningChallenge(ch)}
            onToggleFavorite={(id) => setFavorites(toggleFavoriteChallenge(id))}
            onEditOrCloneChallenge={(ch) => {
              setEditingSeed(ch);
              setActiveTab('create');
            }}
            onDeleteCustomChallenge={(id) => {
              setCustomChallenges(deleteCustomChallenge(id));
              showToast('Défi supprimé');
            }}
            onNavigateCreate={() => {
              setEditingSeed(null);
              setActiveTab('create');
            }}
          />
        )}

        {activeTab === 'timer' && (
          <QuickTimerTab
            localTracks={localTracks}
            onImportAudioFile={handleImportSingleAudioFile}
            onStartChallenge={(ch) => setRunningChallenge(ch)}
            onSaveQuickAsCustom={(payload) => {
              setCustomChallenges(saveCustomChallenge(payload));
              showToast('Chrono ajouté à tes défis');
            }}
          />
        )}

        {activeTab === 'create' && (
          <CustomBuilderTab
            editingSeed={editingSeed}
            localTracks={localTracks}
            onImportAudioFile={handleImportSingleAudioFile}
            onSaveChallenge={handleSaveCustomChallenge}
            onSaveAndLaunch={handleSaveAndLaunchCustom}
            onClearSeed={() => setEditingSeed(null)}
          />
        )}

        {activeTab === 'journal' && (
          <JournalTab
            records={records}
            history={history}
            allChallenges={allChallenges}
            localTracks={localTracks}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onImportAudioFiles={handleImportMultipleAudioFiles}
            onDeleteTrack={handleDeleteTrack}
            onDeleteHistoryEntry={(id) => setHistory(deleteHistoryEntry(id))}
            onRelaunchChallenge={(ch) => setRunningChallenge(ch)}
          />
        )}
      </main>

      {/* Barre de navigation inférieure sobre et tactile */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-app)]/95 backdrop-blur-md border-t border-[var(--line)] pb-safe">
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-lg transition-colors ${
                    active ? 'bg-[var(--bg-surface)] border border-[var(--line-strong)]' : ''
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? 'text-[var(--signal)]' : ''}`}
                  />
                </span>
                <span className={`text-[10.5px] ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Lecteur plein écran du défi actif */}
      {runningChallenge && (
        <ActiveChallengePlayer
          challenge={runningChallenge}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          localTracks={localTracks}
          boundMusic={challengeMusicMap[runningChallenge.id] || null}
          onBindMusic={handleBindMusic}
          onImportAudioFile={handleImportSingleAudioFile}
          onCompleteSession={handleCompleteSession}
          onClose={() => setRunningChallenge(null)}
        />
      )}

      {/* Toast discret */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-lg bg-[var(--btn-solid-bg)] text-[var(--btn-solid-ink)] text-xs font-semibold shadow-lg animate-in">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
