export type GamePhase = 'welcome' | 'playing' | 'celebration';

export type CameraMode = 'lounge' | 'overhead' | 'dramatic';

export type StakesMode = 'standard' | 'high-stakes';

export type CatMood = 'idle' | 'aiming' | 'watching' | 'happy' | 'ecstatic' | 'oops' | 'paw';

export interface Vec2 {
  x: number;
  z: number;
}

export interface BallState {
  id: string;
  number: number; // 0 = cue ball, 1..10 = treatment balls
  name: string;
  treatmentLabel: string;
  treatmentBonus: number; // +1 treatment per potted ball
  difficulty: number; // 0.14 (gentle) to 0.88 (crown challenge)
  color: string;
  accentColor: string;
  stripe?: boolean;
  crown?: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  potted: boolean;
  pottedInPocket?: number;
  pottedOnShot?: number;
  dropProgress?: number;
}

export interface Pocket {
  id: number;
  label: string;
  x: number;
  z: number;
  radius: number;
  isCorner: boolean;
}

export interface AimPreview {
  aimAngle: number;
  cueStart: Vec2;
  cueEnd: Vec2;
  ghostBall: Vec2 | null;
  targetBallId: string | null;
  targetBallNumber: number | null;
  targetBallName: string | null;
  targetTreatmentBonus: number;
  targetTrajectoryEnd: Vec2 | null;
  targetBankPoint: Vec2 | null;
  targetBankEnd: Vec2 | null;
  cueDeflectionEnd: Vec2 | null;
  cutAngleDeg: number | null;
  hitChancePct: number;
  aimedPocketId: number | null;
  isBankShot: boolean;
  difficultyLabel: 'Locked In' | 'Sweet Angle' | 'Tricky Cut' | 'High Risk' | 'Wild Shot';
}

export interface ShotRecord {
  shotNumber: number; // 1..10
  aimAngleDeg: number;
  cutAngleDeg: number | null;
  predictedChancePct: number;
  powerPct: number;
  pottedBalls: {
    id: string;
    number: number;
    name: string;
    bonus: number;
  }[];
  bankShot: boolean;
  sharpCut: boolean;
  comboPot: boolean;
  luckyPawUsed: boolean;
  highStakes: boolean;
  scratch: boolean;
  streakAfter: number;
  treatmentsEarned: number;
  bonusNotes: string[];
  timestamp: number;
}

export interface PrizeTier {
  id: string;
  title: string;
  subtitle: string;
  minTreatments: number;
  badge: string;
  perks: string[];
}

export interface GiftConfig {
  recipientName: string;
  senderName: string;
  catName: string;
  baseTreatments: number; // Guaranteed minimum (at least 10)
  birthdayMessage: string;
}

export interface LifetimeStats {
  gamesPlayed: number;
  bestTotalTreatments: number;
  totalBallsPotted: number;
  bestCutAngleDeg: number;
  bankShotsMade: number;
}

export interface PersistedGameState {
  version: number;
  phase: GamePhase;
  shotsTaken: number;
  maxShots: number;
  balls: BallState[];
  bonusTreatments: number;
  streak: number;
  purrCharge: number; // 0..3
  luckyPawActive: boolean;
  luckyPawUsesCount: number;
  autoNudgeUsed: boolean;
  stakesMode: StakesMode;
  repositionsLeft: number;
  ballInHand: boolean;
  aimAngle: number;
  shotHistory: ShotRecord[];
  cameraMode: CameraMode;
  muted: boolean;
  giftConfig: GiftConfig;
  lifetimeStats: LifetimeStats;
  lastUpdatedAt: number;
}
