import { BallState, GiftConfig, Pocket, PrizeTier } from './types';

export function formatTreatments(count: number): string {
  const n = Math.max(0, Math.round(count));
  return `${n} ${n === 1 ? 'Visit' : 'Visits'}`;
}

// Table inner playing field (2:1 standard luxury billiard proportions)
export const TABLE_LENGTH = 4.4;
export const TABLE_WIDTH = 2.2;
export const HALF_LENGTH = TABLE_LENGTH / 2;
export const HALF_WIDTH = TABLE_WIDTH / 2;
export const BALL_RADIUS = 0.082;
export const MAX_SHOTS = 6;
export const MIN_BASE_TREATMENTS = 4;

// 6 Pockets positioned accurately along the cushion perimeter
export const POCKETS: Pocket[] = [
  { id: 0, label: 'Top-Left Corner', x: -HALF_LENGTH + 0.03, z: -HALF_WIDTH + 0.03, radius: 0.165, isCorner: true },
  { id: 1, label: 'Top Side', x: 0, z: -HALF_WIDTH - 0.015, radius: 0.158, isCorner: false },
  { id: 2, label: 'Top-Right Corner', x: HALF_LENGTH - 0.03, z: -HALF_WIDTH + 0.03, radius: 0.165, isCorner: true },
  { id: 3, label: 'Bottom-Left Corner', x: -HALF_LENGTH + 0.03, z: HALF_WIDTH - 0.03, radius: 0.165, isCorner: true },
  { id: 4, label: 'Bottom Side', x: 0, z: HALF_WIDTH + 0.015, radius: 0.158, isCorner: false },
  { id: 5, label: 'Bottom-Right Corner', x: HALF_LENGTH - 0.03, z: HALF_WIDTH - 0.03, radius: 0.165, isCorner: true },
];

export const DEFAULT_GIFT_CONFIG: GiftConfig = {
  recipientName: 'Birthday Queen',
  senderName: 'Your Love',
  catName: 'Mochi',
  baseTreatments: 4,
  birthdayMessage:
    'Happy Birthday, my love! Here is your official passport to effortless radiance, smooth mornings, and endless pampering. Every Botox visit is on me — redeem whenever you wish!',
};

export const PRIZE_TIERS: PrizeTier[] = [
  {
    id: 'purr-glow',
    title: '1-Year Glow Pass',
    subtitle: 'A full year of guaranteed radiance',
    minTreatments: 4,
    badge: '1-Year Pass',
    perks: [
      '4 Guaranteed Birthday Botox Visits (a full year!)',
      'Champagne toast & celebration on arrival',
      'Purr-approved forehead kiss included',
    ],
  },
  {
    id: 'velvet-touch',
    title: 'Velvet Radiance VIP',
    subtitle: '1.5+ years of elevated salon pampering',
    minTreatments: 6,
    badge: 'Velvet VIP',
    perks: [
      'All your earned Birthday Botox Visits',
      'Priority booking & personalized glow consultation',
      'Post-treatment matcha, pastry & flowers date',
    ],
  },
  {
    id: 'champagne-vip',
    title: 'Ageless Elegance Pass',
    subtitle: '2+ years of luxury aesthetic indulgence',
    minTreatments: 8,
    badge: 'Salon Elite',
    perks: [
      '2+ Years of Deluxe Botox Visits',
      'Complimentary hydrating silk serum glow boost',
      'Romantic candlelit Birthday Dinner celebration',
    ],
  },
  {
    id: 'queen-crown',
    title: 'Forever Young Royal Pass',
    subtitle: 'The ultimate multi-year beauty crown',
    minTreatments: 10,
    badge: 'Royal Crown',
    perks: [
      'Royal Multi-Year Botox & Glow Pass (10+ Visits!)',
      'VIP Clinic Experience with complimentary touch-ups',
      'Bouquet, Champagne & Full Luxury Spa Evening',
    ],
  },
];

export function getUnlockedTier(totalTreatments: number): PrizeTier {
  let current = PRIZE_TIERS[0];
  for (const tier of PRIZE_TIERS) {
    if (totalTreatments >= tier.minTreatments) {
      current = tier;
    }
  }
  return current;
}

export function getNextTier(totalTreatments: number): PrizeTier | null {
  for (const tier of PRIZE_TIERS) {
    if (totalTreatments < tier.minTreatments) {
      return tier;
    }
  }
  return null;
}

/**
 * Curated initial constellation of 10 treatment balls (+1 each!) + pearl cue ball.
 * Positioned deliberately across varied cut angles, side-pocket lines,
 * corner approaches, and bank-shot opportunities.
 */
export function createInitialBalls(): BallState[] {
  return [
    {
      id: 'cue',
      number: 0,
      name: 'Pearl Cue',
      treatmentLabel: 'Your Shot',
      treatmentBonus: 0,
      difficulty: 0,
      color: '#fff9f0',
      accentColor: '#e5c185',
      x: -1.15,
      z: 0.05,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-1',
      number: 1,
      name: 'Forehead Kiss',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.14,
      color: '#f7b7c8',
      accentColor: '#fff5f7',
      x: -0.35,
      z: -0.58,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-2',
      number: 2,
      name: 'Cat-Eye Lift',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.2,
      color: '#c9a6f0',
      accentColor: '#f6eeff',
      x: -0.22,
      z: 0.64,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-3',
      number: 3,
      name: 'Velvet Brow',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.26,
      color: '#7cd4c8',
      accentColor: '#ebfffc',
      x: -1.68,
      z: -0.68,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-4',
      number: 4,
      name: 'Glow Drop',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.34,
      color: '#f59e8b',
      accentColor: '#fff2ee',
      x: 0.58,
      z: -0.42,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-5',
      number: 5,
      name: 'Smooth Magic',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.42,
      color: '#8ab4f8',
      accentColor: '#eef5ff',
      x: 0.66,
      z: 0.48,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-6',
      number: 6,
      name: 'Champagne Dew',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.5,
      color: '#f2c97d',
      accentColor: '#fff9ec',
      stripe: true,
      x: -1.64,
      z: 0.72,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-7',
      number: 7,
      name: 'Silk Radiance',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.6,
      color: '#e66c96',
      accentColor: '#ffeef4',
      stripe: true,
      x: 1.48,
      z: -0.68,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-8',
      number: 8,
      name: 'Pearl Elixir',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.68,
      color: '#46c2a8',
      accentColor: '#e9fff9',
      stripe: true,
      x: 1.52,
      z: 0.66,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-9',
      number: 9,
      name: 'Golden Ampoule',
      treatmentLabel: '+1 Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.76,
      color: '#d98ef5',
      accentColor: '#faf0ff',
      stripe: true,
      x: 1.12,
      z: -0.02,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-10',
      number: 10,
      name: 'Royal Crown Ball',
      treatmentLabel: '+1 Royal Glow Treatment',
      treatmentBonus: 1,
      difficulty: 0.84,
      color: '#eab95c',
      accentColor: '#fff8df',
      crown: true,
      x: 1.78,
      z: 0.04,
      vx: 0,
      vz: 0,
      potted: false,
    },
  ];
}

export const CAT_DIALOGUE = {
  welcome: (catName: string) => `${catName} chalked the cue! 4 visits guaranteed +1 per ball potted!`,
  aimingHigh: [
    'Ooh, purr-fect line! Tap it smooth for +1 visit!',
    'My whiskers tingle — that pocket is yours!',
    'Silky angle! Another visit is practically glowing!',
  ],
  aimingMedium: [
    'Nice cut angle! Steady paws...',
    'Classy billiard angle! Trust the ghost ball.',
    'Want my Lucky Paw for extra pocket charm?',
  ],
  aimingHard: [
    'Spicy cut angle! Bold birthday energy!',
    'Tight pocket on that one — activate Lucky Paw?',
    'A bank shot or sharp cut? Show me magic!',
  ],
  potNormal: [
    'PURR-FECT POT! +1 Botox Visit unlocked!',
    'Meow-velous shot! Smooth as silk!',
    'Pocketed with style! Birthday queen energy!',
  ],
  potJackpot: [
    'ROYAL CROWN BALL!! *happy cat backflip*',
    'CROWN GLOW UNLOCKED! Purring at max volume!',
  ],
  potBank: [
    'OFF THE CUSHION?! Billiard geometry goddess!',
    'BANK SHOT MAGIC! Pure billiard class!',
  ],
  miss: [
    'So close! Every shot charges my Purr Meter!',
    'Tricky roll — try a fresh angle or my Lucky Paw!',
    'Still guaranteed 4+ visits (a full year)! Next angle!',
  ],
  scratch: [
    'Oops, cue ball took a spa dip! Place it anywhere you like!',
  ],
  luckyPawOn: [
    'Lucky Paw READY! +20% pocket charm active!',
  ],
  autoNudge: [
    'Boop! My paw tapped that ball right in for +1!',
  ],
};

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
