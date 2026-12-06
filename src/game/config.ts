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

// 6 Pockets positioned accurately along the cushion perimeter (tight pro-style mouths)
export const POCKETS: Pocket[] = [
  { id: 0, label: 'Top-Left Corner', x: -HALF_LENGTH + 0.03, z: -HALF_WIDTH + 0.03, radius: 0.132, isCorner: true },
  { id: 1, label: 'Top Side', x: 0, z: -HALF_WIDTH - 0.015, radius: 0.124, isCorner: false },
  { id: 2, label: 'Top-Right Corner', x: HALF_LENGTH - 0.03, z: -HALF_WIDTH + 0.03, radius: 0.132, isCorner: true },
  { id: 3, label: 'Bottom-Left Corner', x: -HALF_LENGTH + 0.03, z: HALF_WIDTH - 0.03, radius: 0.132, isCorner: true },
  { id: 4, label: 'Bottom Side', x: 0, z: HALF_WIDTH + 0.015, radius: 0.124, isCorner: false },
  { id: 5, label: 'Bottom-Right Corner', x: HALF_LENGTH - 0.03, z: HALF_WIDTH - 0.03, radius: 0.132, isCorner: true },
];

export const DEFAULT_GIFT_CONFIG: GiftConfig = {
  recipientName: 'Birthday Queen',
  senderName: 'Your Love',
  catName: 'Mochi',
  baseTreatments: 4,
  birthdayMessage: 'Happy Birthday, my love! Every visit is on me — redeem whenever you wish.',
};

// Tiers are ONLY revealed on the surprise Botox Voucher at the end of the game!
export const PRIZE_TIERS: PrizeTier[] = [
  {
    id: 'glow-pass',
    title: '1-Year Glow Pass',
    subtitle: 'A full year of guaranteed radiance',
    minTreatments: 4,
    badge: '1-Year Pass',
    perks: [
      '4 Guaranteed Birthday Botox Visits (a full year!)',
      'Champagne toast & celebration on arrival',
      'Birthday dinner & flowers included',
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
      'Post-visit matcha, pastry & flowers date',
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
      'Complimentary hydrating silk glow add-on',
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
 * Curated constellation of 10 mystery gift balls + pearl cue ball.
 * Zero Botox spoilers during gameplay — every ball potted adds +1 to the hidden birthday gift!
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
      x: -1.32,
      z: 0.08,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-1',
      number: 1,
      name: 'Rose Pearl',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.24,
      color: '#f7b7c8',
      accentColor: '#fff5f7',
      x: -0.22,
      z: -0.34,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-2',
      number: 2,
      name: 'Amethyst',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.3,
      color: '#c9a6f0',
      accentColor: '#f6eeff',
      x: -0.05,
      z: 0.44,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-3',
      number: 3,
      name: 'Aqua Mint',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.38,
      color: '#7cd4c8',
      accentColor: '#ebfffc',
      x: -1.18,
      z: -0.62,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-4',
      number: 4,
      name: 'Coral Sunset',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.45,
      color: '#f59e8b',
      accentColor: '#fff2ee',
      x: 0.56,
      z: -0.46,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-5',
      number: 5,
      name: 'Sapphire',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.52,
      color: '#8ab4f8',
      accentColor: '#eef5ff',
      x: 0.62,
      z: 0.38,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-6',
      number: 6,
      name: 'Champagne',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.58,
      color: '#f2c97d',
      accentColor: '#fff9ec',
      stripe: true,
      x: -0.96,
      z: 0.68,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-7',
      number: 7,
      name: 'Ruby Velvet',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.68,
      color: '#e66c96',
      accentColor: '#ffeef4',
      stripe: true,
      x: 1.24,
      z: -0.58,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-8',
      number: 8,
      name: 'Emerald',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.74,
      color: '#46c2a8',
      accentColor: '#e9fff9',
      stripe: true,
      x: 1.3,
      z: 0.56,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-9',
      number: 9,
      name: 'Orchid',
      treatmentLabel: '+1 Mystery Bonus',
      treatmentBonus: 1,
      difficulty: 0.82,
      color: '#d98ef5',
      accentColor: '#faf0ff',
      stripe: true,
      x: 0.94,
      z: -0.04,
      vx: 0,
      vz: 0,
      potted: false,
    },
    {
      id: 'ball-10',
      number: 10,
      name: 'Royal Crown',
      treatmentLabel: '+1 Royal Bonus',
      treatmentBonus: 1,
      difficulty: 0.9,
      color: '#eab95c',
      accentColor: '#fff8df',
      crown: true,
      x: 1.56,
      z: 0.02,
      vx: 0,
      vz: 0,
      potted: false,
    },
  ];
}

// Completely spoiler-free birthday cat reactions during gameplay!
export const CAT_DIALOGUE = {
  welcome: (catName: string) => `${catName} chalked the cue! Aim carefully & pull to shoot.`,
  aimingHigh: [
    'Clean angle! Steady pull & release.',
    'Nice line — watch your speed!',
  ],
  aimingMedium: [
    'Tricky cut! Use the left wheel to fine-tune.',
    'Sharp geometry — stay smooth!',
  ],
  aimingHard: [
    'Tight pocket! Tough cut angle.',
    'Bold shot — control the cue ball!',
  ],
  potNormal: [
    'Clean pocket! +1 added to your gift!',
    'Nice cut! Mystery gift grew +1!',
  ],
  potJackpot: [
    'CROWN BALL!! Incredible shot!',
  ],
  potBank: [
    'BANK SHOT!! Pure skill!',
  ],
  miss: [
    'Close! Line up your next angle.',
    'Tight pocket — try another cut!',
  ],
  scratch: [
    'White ball foul! -1 extra shot!',
  ],
  luckyPawOn: [
    'Lucky Paw active! +10% pocket luck.',
  ],
  autoNudge: [
    'Boop!',
  ],
};

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
