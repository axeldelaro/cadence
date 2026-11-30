// Bibliothèque complète de défis Pompes, Tractions & Gainage — tous personnalisables et éditables

export const DISCIPLINES = [
  { id: 'all', label: 'Tout' },
  { id: 'pompes', label: 'Pompes' },
  { id: 'tractions', label: 'Tractions' },
  { id: 'gainage', label: 'Gainage' },
  { id: 'mix', label: 'Mix' },
];

export const CHALLENGE_MODES = [
  { id: 'music_cues', label: 'Musical / Cues', short: 'Musical' },
  { id: 'intervals', label: 'Tabata / Intervalles', short: 'Tabata' },
  { id: 'emom', label: 'EMOM', short: 'EMOM' },
  { id: 'sequence', label: 'Séquence Gainage', short: 'Séquence' },
  { id: 'pyramid', label: 'Pyramide', short: 'Pyramide' },
  { id: 'for_time', label: 'Objectif Reps', short: 'For Time' },
  { id: 'tempo', label: 'Tempo / Cadence', short: 'Tempo' },
  { id: 'stopwatch', label: 'Chrono Libre', short: 'Libre' },
];

export const DISCIPLINE_LABELS = {
  pompes: 'Pompes',
  tractions: 'Tractions',
  gainage: 'Gainage',
  mix: 'Mix',
};

// Repères temporels authentiques pour "Bring Sally Up" (Moby — Flower, 3 min 25 s, 104 BPM)
// Chaque transition "down" = position basse tenue en isométrie, "up" = remontée
export const BRING_SALLY_UP_CUES = [
  { at: 0.0, state: 'up', label: 'PRÊT EN HAUT', voice: 'En position' },
  { at: 12.5, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 16.0, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 19.2, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 22.7, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 25.8, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 29.3, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 32.5, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 36.0, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 39.1, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 42.6, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 45.7, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 49.2, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 52.3, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 55.8, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 58.9, state: 'down', label: 'BAS — TENIR', voice: 'Bas, tiens' },
  { at: 64.4, state: 'up', label: 'HAUT — RÉCUP', voice: 'Haut' },
  { at: 74.0, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 77.4, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 80.6, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 84.0, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 87.2, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 90.6, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 93.8, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 97.2, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 100.4, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 103.8, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 107.0, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 110.4, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 113.6, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 117.0, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 120.2, state: 'down', label: 'BAS — TENIR', voice: 'Bas, tiens bon' },
  { at: 127.0, state: 'up', label: 'HAUT — RÉCUP', voice: 'Haut' },
  { at: 136.5, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 139.9, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 143.1, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 146.5, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 149.7, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 153.1, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 156.3, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 159.7, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 162.9, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 166.3, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 169.5, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 172.9, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 176.1, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 179.5, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 182.7, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 186.1, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 189.3, state: 'down', label: 'BAS', voice: 'Bas' },
  { at: 192.7, state: 'up', label: 'HAUT', voice: 'Haut' },
  { at: 195.8, state: 'down', label: 'DERNIER BAS', voice: 'Dernier bas, tiens !' },
  { at: 202.5, state: 'up', label: 'HAUT — FIN', voice: 'Haut ! Terminé !' },
];

// Repères temporels pour le défi musical "Roxanne" (~3 min 12 s)
// En gainage / position haute en continu, 1 pompe rapide à chaque "Roxanne" !
export const ROXANNE_CUES = [
  { at: 0.0, state: 'up', label: 'PLANCHE HAUTE', voice: 'En planche' },
  { at: 18.2, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 19.8, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 25.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 26.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 32.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 33.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 46.2, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 47.8, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 50.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 51.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 54.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 55.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 57.6, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 59.2, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 74.5, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 76.1, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 81.2, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 82.8, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 101.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 102.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 104.8, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 106.4, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 108.5, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 110.1, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 112.2, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 113.8, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 132.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 133.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 135.8, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 137.4, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 139.5, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 141.1, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 143.2, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 144.8, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 151.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 152.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 154.8, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 156.4, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 158.5, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 160.1, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 162.3, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 163.9, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 169.8, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 171.4, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 173.5, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 175.1, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 177.2, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 178.8, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 181.0, state: 'down', label: 'POMPE !', voice: 'Pompe' },
  { at: 182.6, state: 'up', label: 'PLANCHE', voice: '' },
  { at: 185.0, state: 'down', label: 'DERNIÈRE !', voice: 'Dernière pompe !' },
  { at: 187.0, state: 'up', label: 'TENIR FIN', voice: 'Terminé !' },
];

export const PRESET_CHALLENGES = [
  // 1. BRING SALLY UP — POMPES
  {
    id: 'sally_pushups',
    title: 'Bring Sally Up — Pompes',
    subtitle: '26 cycles calés sur le morceau original · Maintien en bas sans poser le torse',
    discipline: 'pompes',
    mode: 'music_cues',
    difficulty: 'Difficile',
    bpm: 104,
    totalDurationSec: 205,
    suggestedTrackHint: 'Moby — Flower (ou rythme intégré)',
    cues: BRING_SALLY_UP_CUES,
    instructions:
      'Descends sur chaque « BAS » et maintiens la poitrine à 3 cm du sol sans poser les genoux. Remonte net sur chaque « HAUT ». Tu peux lier ton MP3 local de Flower ou lancer directement avec le rythme intégré.',
  },

  // 2. BRING SALLY UP — TRACTIONS
  {
    id: 'sally_pullups',
    title: 'Bring Sally Up — Tractions',
    subtitle: 'Suspension active sur « BAS », menton au-dessus de la barre sur « HAUT »',
    discipline: 'tractions',
    mode: 'music_cues',
    difficulty: 'Élite',
    bpm: 104,
    totalDurationSec: 205,
    suggestedTrackHint: 'Moby — Flower (ou rythme intégré)',
    cues: BRING_SALLY_UP_CUES.map((c) => ({
      ...c,
      label:
        c.state === 'down'
          ? c.label.includes('TENIR')
            ? 'SUSPENSION BASSE'
            : 'DESCENDRE'
          : c.at === 0
          ? 'PRÊT À LA BARRE'
          : 'TRACTION HAUT',
      voice: c.at === 0 ? 'À la barre' : c.state === 'down' ? 'Bas' : 'Monte',
    })),
    instructions:
      'Variante ultime à la barre fixe : bras quasi tendus en suspension active sur BAS, tire menton au-dessus de la barre sur HAUT. Possibilité d’utiliser un élastique léger pour tenir jusqu’au bout.',
  },

  // 3. BRING SALLY UP — GAINAGE COMMANDO
  {
    id: 'sally_plank',
    title: 'Bring Sally Up — Gainage Commando',
    subtitle: 'Alternance planche coudes (BAS) et planche mains (HAUT) pendant 3m25',
    discipline: 'gainage',
    mode: 'music_cues',
    difficulty: 'Intermédiaire',
    bpm: 104,
    totalDurationSec: 205,
    suggestedTrackHint: 'Moby — Flower (ou rythme intégré)',
    cues: BRING_SALLY_UP_CUES.map((c) => ({
      ...c,
      label: c.state === 'down' ? 'SUR LES COUDES' : c.at === 0 ? 'PLANCHE MAINS' : 'SUR LES MAINS',
      voice: c.at === 0 ? 'Planche haute' : c.state === 'down' ? 'Coudes' : 'Mains',
    })),
    instructions:
      'Garde le bassin parfaitement fixe : descends sur les avant-bras sur chaque signal BAS, remonte bras tendus sur chaque HAUT sans jamais poser les genoux.',
  },

  // 4. ROXANNE — POMPES & PLANCHE
  {
    id: 'roxanne_pushups',
    title: 'Roxanne — Pompes en Planche',
    subtitle: 'Gainage permanent + 1 pompe explosive à chaque signal « Roxanne »',
    discipline: 'pompes',
    mode: 'music_cues',
    difficulty: 'Difficile',
    bpm: 134,
    totalDurationSec: 190,
    suggestedTrackHint: 'The Police — Roxanne (ou rythme intégré)',
    cues: ROXANNE_CUES,
    instructions:
      'Maintiens une planche haute stricte pendant tout le morceau. À chaque signal « POMPE ! », descends et remonte rapidement. Les 60 dernières secondes s’enchaînent sans répit.',
  },

  // 5. TABATA CLASSIQUE — POMPES
  {
    id: 'tabata_pushups',
    title: 'Tabata Pompes — 4 Minutes',
    subtitle: '8 × (20s max de pompes / 10s repos) · Intensité maximale',
    discipline: 'pompes',
    mode: 'intervals',
    difficulty: 'Intermédiaire',
    workSec: 20,
    restSec: 10,
    rounds: 8,
    cycles: 1,
    cycleRestSec: 60,
    roundExercises: ['Pompes strictes'],
    instructions:
      'Le format 20/10 historique : vise un nombre de répétitions identique du premier au dernier tour sans casser le gainage.',
  },

  // 6. TABATA TRIPLE MENACE (POMPES / TRACTIONS / GAINAGE)
  {
    id: 'tabata_triple_threat',
    title: 'Triple Menace — 3 Blocs Tabata',
    subtitle: 'Bloc 1 Pompes · Bloc 2 Tractions · Bloc 3 Gainage (14 min)',
    discipline: 'mix',
    mode: 'intervals',
    difficulty: 'Difficile',
    workSec: 20,
    restSec: 10,
    rounds: 8,
    cycles: 3,
    cycleRestSec: 60,
    cycleTitles: ['Pompes', 'Tractions', 'Gainage dynamique'],
    roundExercises: ['Pompes', 'Tractions', 'Planche commando'],
    cycleExercises: [
      ['Pompes classiques', 'Pompes diamant', 'Pompes classiques', 'Pompes larges', 'Pompes classiques', 'Pompes diamant', 'Pompes classiques', 'Pompes explosives'],
      ['Tractions pronation', 'Tractions supination', 'Tractions pronation', 'Suspension active', 'Tractions supination', 'Tractions pronation', 'Tractions australiennes', 'Max tractions'],
      ['Planche classique', 'Planche latérale G', 'Planche latérale D', 'Hollow Hold', 'Planche commando', 'Mountain climbers', 'Planche épaules touchées', 'Planche finale'],
    ],
    instructions:
      'Trois Tabata complets enchaînés avec 1 minute de récupération entre chaque bloc. Un test complet du haut du corps et du tronc.',
  },

  // 7. TABATA GAINAGE 360°
  {
    id: 'tabata_plank_360',
    title: 'Tabata Gainage 360°',
    subtitle: '8 postures variées en 20s / 10s · Cible abdos, obliques et lombaires',
    discipline: 'gainage',
    mode: 'intervals',
    difficulty: 'Accessible',
    workSec: 20,
    restSec: 10,
    rounds: 8,
    cycles: 2,
    cycleRestSec: 45,
    roundExercises: [
      'Planche avant-bras',
      'Planche latérale gauche',
      'Planche latérale droite',
      'Hollow Hold (banane)',
      'Superman (lombaires)',
      'Planche commando',
      'Mountain climbers lents',
      'Planche haute stricte',
    ],
    instructions:
      'Deux tours de 8 postures complémentaires pour verrouiller toute la ceinture abdominale en moins de 9 minutes.',
  },

  // 8. GAINAGE 5 MINUTES — LE MUR
  {
    id: 'plank_5min_wall',
    title: 'Gainage 5 Minutes — Le Mur',
    subtitle: 'Enchaînement sans pause de 6 postures guidées jusqu’à 5:00',
    discipline: 'gainage',
    mode: 'sequence',
    difficulty: 'Difficile',
    steps: [
      { label: 'Planche classique', durationSec: 60, kind: 'work' },
      { label: 'Planche latérale gauche', durationSec: 45, kind: 'work' },
      { label: 'Planche latérale droite', durationSec: 45, kind: 'work' },
      { label: 'Planche bras tendus', durationSec: 45, kind: 'work' },
      { label: 'Planche commando alternée', durationSec: 45, kind: 'work' },
      { label: 'Planche classique finale', durationSec: 60, kind: 'work' },
    ],
    instructions:
      'Aucune pause entre les transitions. Respire calmement par le nez, rétroverse le bassin et tiens bon jusqu’à la cloche finale.',
  },

  // 9. GAINAGE RECORD LIBRE
  {
    id: 'plank_free_pr',
    title: 'Record de Gainage — Chrono Libre',
    subtitle: 'Chronomètre illimité avec annonces vocales chaque minute',
    discipline: 'gainage',
    mode: 'stopwatch',
    difficulty: 'Libre',
    milestoneEverySec: 60,
    instructions:
      'Bats ton record personnel de planche. L’écran reste allumé et un signal discret sonne à chaque minute franchie.',
  },

  // 10. EMOM 10' — 10 POMPES / MIN
  {
    id: 'emom_100_pushups',
    title: 'EMOM 10’ — 100 Pompes Propres',
    subtitle: '10 pompes au début de chaque minute pendant 10 minutes',
    discipline: 'pompes',
    mode: 'emom',
    difficulty: 'Intermédiaire',
    intervalSec: 60,
    rounds: 10,
    repsPerRound: 10,
    progressive: false,
    exerciseName: 'Pompes strictes',
    instructions:
      'Au bip de chaque minute, réalise 10 pompes impeccables puis profite du temps restant pour récupérer avant le départ suivant.',
  },

  // 11. EMOM 10' — 5 TRACTIONS / MIN
  {
    id: 'emom_50_pullups',
    title: 'EMOM 10’ — 50 Tractions',
    subtitle: '5 tractions strictes toutes les 60 secondes',
    discipline: 'tractions',
    mode: 'emom',
    difficulty: 'Difficile',
    intervalSec: 60,
    rounds: 10,
    repsPerRound: 5,
    progressive: false,
    exerciseName: 'Tractions strictes',
    instructions:
      'Départ bras tendus, menton au-dessus de la barre. La régularité de l’EMOM permet d’accumuler un gros volume sans casser la technique.',
  },

  // 12. DEATH BY PUSH-UPS (EMOM PROGRESSIF)
  {
    id: 'emom_death_pushups',
    title: 'Death by Push-Ups',
    subtitle: 'Min 1 = 2 pompes, Min 2 = 4, Min 3 = 6… jusqu’à la limite',
    discipline: 'pompes',
    mode: 'emom',
    difficulty: 'Élite',
    intervalSec: 60,
    rounds: 15,
    repsPerRound: 2,
    repIncrement: 2,
    progressive: true,
    exerciseName: 'Pompes',
    instructions:
      'Ajoute +2 pompes à chaque nouvelle minute. Facile au début, infernal à partir de la 8e minute. Stoppe dès que tu ne finis plus dans la minute.',
  },

  // 13. PYRAMIDE 1→10→1 POMPES
  {
    id: 'pyramid_10_pushups',
    title: 'Pyramide 1 → 10 → 1 Pompes',
    subtitle: '100 pompes au total · Repos proportionnel à chaque palier',
    discipline: 'pompes',
    mode: 'pyramid',
    difficulty: 'Intermédiaire',
    rungs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
    restMode: 'per_rep', // 'per_rep' | 'fixed'
    restPerRepSec: 3,
    fixedRestSec: 20,
    exerciseName: 'Pompes',
    instructions:
      'Valide chaque palier d’un tap (même du bout du nez ou du coude) pour lancer automatiquement le repos proportionnel (3s par répétition).',
  },

  // 14. PYRAMIDE 1→7→1 TRACTIONS
  {
    id: 'pyramid_7_pullups',
    title: 'Pyramide 1 → 7 → 1 Tractions',
    subtitle: '49 tractions en échelle montante et descendante',
    discipline: 'tractions',
    mode: 'pyramid',
    difficulty: 'Difficile',
    rungs: [1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1],
    restMode: 'per_rep',
    restPerRepSec: 6,
    fixedRestSec: 35,
    exerciseName: 'Tractions',
    instructions:
      'Monte de 1 à 7 tractions puis redescends jusqu’à 1 avec 6 secondes de repos par traction réalisée.',
  },

  // 15. 100 POMPES FOR TIME
  {
    id: 'fortime_100_pushups',
    title: '100 Pompes — Contre la Montre',
    subtitle: 'Découpe tes séries librement et bats ton meilleur temps',
    discipline: 'pompes',
    mode: 'for_time',
    difficulty: 'Intermédiaire',
    targetReps: 100,
    estimatedSec: 240,
    exerciseName: 'Pompes',
    instructions:
      'Enchaîne les séries comme tu veux (ex: 25 + 20 + 15…) et tape +1, +5 ou +10 pour enregistrer tes temps de passage jusqu’à 100.',
  },

  // 16. TEMPO FORCE 3-1-1
  {
    id: 'tempo_311_strength',
    title: 'Tempo 3-1-1 — Force & Contrôle',
    subtitle: '3s descente · 1s pause en bas · 1s montée · 4 × 10 reps',
    discipline: 'pompes',
    mode: 'tempo',
    difficulty: 'Intermédiaire',
    downSec: 3,
    holdBottomSec: 1,
    upSec: 1,
    holdTopSec: 0,
    targetReps: 10,
    sets: 4,
    restSec: 60,
    exerciseName: 'Pompes ou Tractions',
    instructions:
      'Un métronome visuel et sonore guide chaque seconde de la répétition. Parfait pour gagner en force pure et éliminer tout élan.',
  },
];

export function getChallengeSummaryMeta(ch) {
  if (!ch) return '';
  switch (ch.mode) {
    case 'music_cues':
      return `${Math.floor((ch.totalDurationSec || 180) / 60)}:${String((ch.totalDurationSec || 180) % 60).padStart(2, '0')} · ${(ch.cues || []).filter((c) => c.state === 'down').length} repères`;
    case 'intervals':
      return `${ch.cycles > 1 ? `${ch.cycles}×` : ''}${ch.rounds} tours · ${ch.workSec}s / ${ch.restSec}s`;
    case 'emom':
      return ch.progressive
        ? `${ch.rounds} min · +${ch.repIncrement || 1} rep/min`
        : `${ch.rounds} min · ${ch.repsPerRound} reps/${ch.intervalSec}s`;
    case 'sequence':
      return `${(ch.steps || []).length} postures · ${Math.round(((ch.steps || []).reduce((a, b) => a + (b.durationSec || 0), 0)) / 60)} min`;
    case 'pyramid': {
      const rungs = ch.rungs || [];
      const peak = Math.max(0, ...rungs);
      const total = rungs.reduce((a, b) => a + b, 0);
      return `Pic ${peak} · ${total} reps`;
    }
    case 'for_time':
      return `Objectif ${ch.targetReps || 100} reps`;
    case 'tempo':
      return `${ch.sets || 3}×${ch.targetReps || 10} · Tempo ${ch.downSec}-${ch.holdBottomSec}-${ch.upSec}`;
    case 'stopwatch':
      return 'Chrono infini · Paliers 1 min';
    default:
      return '';
  }
}
