import React, { useState, useMemo } from 'react';
import {
  Play,
  Star,
  SlidersHorizontal,
  Music,
  Search,
  Trash2,
  X,
  Copy,
  Plus,
} from 'lucide-react';
import {
  DISCIPLINES,
  DISCIPLINE_LABELS,
  CHALLENGE_MODES,
  getChallengeSummaryMeta,
} from '../data/challengesData';
import { estimateChallengeDurationSec, formatDurationCompact } from '../utils/timeFormat';

const MODE_SHORT_MAP = Object.fromEntries(CHALLENGE_MODES.map((m) => [m.id, m.short]));

export default function ChallengesTab({
  allChallenges = [],
  favorites = [],
  challengeMusicMap = {},
  localTracks = [],
  records,
  onStartChallenge,
  onToggleFavorite,
  onEditOrCloneChallenge,
  onDeleteCustomChallenge,
  onNavigateCreate,
}) {
  const [discipline, setDiscipline] = useState('all'); // 'all' | 'pompes' | 'tractions' | 'gainage' | 'mix' | 'fav' | 'custom'
  const [search, setSearch] = useState('');

  const trackNameMap = useMemo(
    () => Object.fromEntries(localTracks.map((t) => [t.id, t.name])),
    [localTracks]
  );

  const featuredChallenge = useMemo(() => {
    const favFirst = allChallenges.find((c) => c.id === 'sally_pushups');
    return favFirst || allChallenges[0] || null;
  }, [allChallenges]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allChallenges.filter((ch) => {
      if (discipline === 'fav' && !favorites.includes(ch.id)) return false;
      if (discipline === 'custom' && !ch.isCustom) return false;
      if (
        discipline !== 'all' &&
        discipline !== 'fav' &&
        discipline !== 'custom' &&
        ch.discipline !== discipline
      ) {
        return false;
      }
      if (!q) return true;
      const hay = `${ch.title} ${ch.subtitle || ''} ${ch.discipline} ${ch.mode}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allChallenges, discipline, favorites, search]);

  const customCount = useMemo(
    () => allChallenges.filter((c) => c.isCustom).length,
    [allChallenges]
  );

  return (
    <div className="space-y-4 pb-8 animate-in">
      {/* Carte éditoriale mise en avant : Défi signature */}
      {featuredChallenge && discipline === 'all' && !search.trim() && (
        <section className="surface p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--signal)] shrink-0" />
                <span className="eyebrow">Défi phare · Musical</span>
              </div>
              <h1 className="text-xl font-bold font-display text-[var(--ink)] leading-tight">
                {featuredChallenge.title}
              </h1>
              <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                {featuredChallenge.subtitle}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[var(--line)] pt-3 border-t border-[var(--line)]">
            <div className="pr-3">
              <span className="eyebrow block">Durée</span>
              <span className="mono-nums text-sm font-semibold text-[var(--ink)] mt-0.5 block">
                {formatDurationCompact(estimateChallengeDurationSec(featuredChallenge))}
              </span>
            </div>
            <div className="px-3">
              <span className="eyebrow block">Record perso</span>
              <span className="mono-nums text-sm font-semibold text-[var(--signal)] mt-0.5 block">
                {records?.bestSallySec > 0
                  ? formatDurationCompact(records.bestSallySec)
                  : '—'}
              </span>
            </div>
            <div className="pl-3">
              <span className="eyebrow block">Audio</span>
              <span className="text-xs font-medium text-[var(--ink-secondary)] mt-0.5 block truncate">
                {challengeMusicMap[featuredChallenge.id]?.trackId &&
                trackNameMap[challengeMusicMap[featuredChallenge.id].trackId]
                  ? trackNameMap[challengeMusicMap[featuredChallenge.id].trackId]
                  : 'Rythme / MP3'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStartChallenge(featuredChallenge)}
              className="btn-signal flex-1"
            >
              <Play className="w-4 h-4 fill-current" />
              Lancer Bring Sally Up
            </button>
            <button
              type="button"
              onClick={() => onEditOrCloneChallenge(featuredChallenge)}
              className="btn-ghost"
              title="Personnaliser ce défi"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* Recherche sobre + Filtres disciplines */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher (Tabata, Sally, Roxanne, tractions, gainage...)"
            className="field !pl-10 !pr-9 !py-2.5 !text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {DISCIPLINES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDiscipline(d.id)}
              className={discipline === d.id ? 'tag-active' : 'tag'}
            >
              {d.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setDiscipline('fav')}
            className={discipline === 'fav' ? 'tag-active' : 'tag'}
          >
            <Star className="w-3 h-3" />
            Favoris ({favorites.length})
          </button>
          <button
            type="button"
            onClick={() => setDiscipline('custom')}
            className={discipline === 'custom' ? 'tag-active' : 'tag'}
          >
            Perso ({customCount})
          </button>
        </div>
      </div>

      {/* Liste des défis */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="eyebrow">{filtered.length} défis disponibles</span>
          <button
            type="button"
            onClick={onNavigateCreate}
            className="text-xs font-medium text-[var(--signal)] inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer un défi
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="surface p-8 text-center space-y-2">
            <p className="text-sm font-medium text-[var(--ink-secondary)]">
              Aucun défi dans cette catégorie
            </p>
            <button
              type="button"
              onClick={onNavigateCreate}
              className="btn-solid !text-xs !py-2"
            >
              <Plus className="w-3.5 h-3.5" />
              Créer mon défi personnalisé
            </button>
          </div>
        ) : (
          filtered.map((ch) => {
            const isFav = favorites.includes(ch.id);
            const boundTrackId = challengeMusicMap[ch.id]?.trackId || ch.defaultTrackId;
            const boundTrackName = boundTrackId ? trackNameMap[boundTrackId] : null;
            const summaryMeta = getChallengeSummaryMeta(ch);

            return (
              <article
                key={ch.id}
                className="surface p-4 space-y-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="mono-nums text-[10.5px] font-semibold uppercase tracking-wider text-[var(--signal)]">
                        {MODE_SHORT_MAP[ch.mode] || ch.mode}
                      </span>
                      <span className="text-[var(--line-strong)]">·</span>
                      <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                        {DISCIPLINE_LABELS[ch.discipline] || ch.discipline}
                      </span>
                      {ch.isCustom && (
                        <>
                          <span className="text-[var(--line-strong)]">·</span>
                          <span className="text-[10.5px] font-semibold text-[var(--olive)]">
                            Perso
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-[15px] font-semibold font-display text-[var(--ink)] mt-0.5 leading-snug">
                      {ch.title}
                    </h2>

                    {ch.subtitle && (
                      <p className="text-xs text-[var(--ink-secondary)] mt-0.5 line-clamp-2">
                        {ch.subtitle}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                      isFav
                        ? 'text-[var(--ochre)] bg-[var(--ochre-soft)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                    aria-label="Favori"
                  >
                    <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--line)]">
                  <div className="min-w-0 flex items-center gap-2 flex-wrap text-[11px] mono-nums text-[var(--ink-muted)]">
                    <span>{summaryMeta}</span>
                    {boundTrackName && (
                      <span className="inline-flex items-center gap-1 text-[var(--ink-secondary)] max-w-[130px] truncate font-sans">
                        <Music className="w-3 h-3 text-[var(--signal)] shrink-0" />
                        <span className="truncate">{boundTrackName}</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {ch.isCustom && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Supprimer « ${ch.title} » ?`)) {
                            onDeleteCustomChallenge(ch.id);
                          }
                        }}
                        className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--signal)]"
                        title="Supprimer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onEditOrCloneChallenge(ch)}
                      className="w-8 h-8 rounded-lg bg-[var(--bg-inset)] border border-[var(--line)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                      title={ch.isCustom ? 'Modifier ce défi' : 'Dupliquer et personnaliser'}
                    >
                      {ch.isCustom ? (
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onStartChallenge(ch)}
                      className="btn-solid !py-1.5 !px-3.5 !text-xs"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Lancer
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
