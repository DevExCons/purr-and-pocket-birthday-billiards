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
    'Happy Birthday, my love! Surprise — your birthday gift is an official Botox & Glow Pass! Every visit is on me — redeem whenever you wish!',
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
      x: -1.15,
      z: 0.05,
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
      name: 'Amethyst',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Aqua Mint',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Coral Sunset',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Sapphire',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Champagne',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Ruby Velvet',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Emerald',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Orchid',
      treatmentLabel: '+1 Mystery Bonus',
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
      name: 'Royal Crown',
      treatmentLabel: '+1 Royal Bonus',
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

// Completely spoiler-free birthday cat reactions during gameplay!
export const CAT_DIALOGUE = {
  welcome: (catName: string) => `${catName} chalked the cue! Pull back the cue & release to shoot!`,
  aimingHigh: [
    'Ooh, clean line! Pull back & let it fly!',
    'My whiskers tingle — that pocket is yours!',
    'Silky angle! Smooth release!',
  ],
  aimingMedium: [
    'Nice cut angle! Trust the ghost ball.',
    'Classy angle! Use the left wheel to fine-tune.',
    'Want my Lucky Paw for extra pocket luck?',
  ],
  aimingHard: [
    'Spicy cut angle! Bold birthday energy!',
    'Tight pocket — tap Lucky Paw for +20% charm?',
    'A bank shot or sharp cut? Show me magic!',
  ],
  potNormal: [
    'BOOM! +1 added to your birthday surprise!',
    'Clean pocket! Your mystery gift just grew!',
    'Pocketed with style! Birthday queen energy!',
  ],
  potJackpot: [
    'ROYAL CROWN BALL!! *happy cat hop*',
    'WHAT A SHOT! Your secret gift is glowing!',
  ],
  potBank: [
    'OFF THE CUSHION?! Billiard geometry queen!',
    'BANK SHOT MAGIC! Incredible angle!',
  ],
  miss: [
    'So close! Every shot charges Lucky Paw!',
    'Tricky roll — try a fresh angle next!',
    'Almost had it! Line up the next shot!',
  ],
  scratch: [
    'Cue ball took a dip! Tap anywhere to place it!',
  ],
  luckyPawOn: [
    'Lucky Paw READY! +20% pocket charm active!',
  ],
  autoNudge: [
    'Boop! My paw tapped that ball right in!',
  ],
};

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
