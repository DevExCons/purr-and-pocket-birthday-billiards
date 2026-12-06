import {
  createInitialBalls,
  DEFAULT_GIFT_CONFIG,
  MAX_SHOTS,
  MIN_BASE_TREATMENTS,
} from './config';
import { getSuggestedAimAngle } from './physics';
import { GiftConfig, LifetimeStats, PersistedGameState } from './types';

const STORAGE_KEY = 'velvet_cue_birthday_billiards_v5';
const STATE_VERSION = 5;

export function parseGiftConfigFromUrl(): Partial<GiftConfig> {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const partial: Partial<GiftConfig> = {};

  const to = params.get('to');
  if (to && to.trim()) partial.recipientName = to.trim().slice(0, 40);

  const from = params.get('from');
  if (from && from.trim()) partial.senderName = from.trim().slice(0, 40);

  const cat = params.get('cat');
  if (cat && cat.trim()) partial.catName = cat.trim().slice(0, 24);

  const base = params.get('base');
  if (base) {
    const num = Number(base);
    if (!Number.isNaN(num) && num >= MIN_BASE_TREATMENTS && num <= 50) {
      partial.baseTreatments = Math.round(num);
    }
  }

  const msg = params.get('msg');
  if (msg && msg.trim()) partial.birthdayMessage = msg.trim().slice(0, 320);

  return partial;
}

export function buildShareableUrl(config: GiftConfig): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('to', config.recipientName);
  url.searchParams.set('from', config.senderName);
  url.searchParams.set('cat', config.catName);
  url.searchParams.set('base', String(Math.max(MIN_BASE_TREATMENTS, config.baseTreatments)));
  url.searchParams.set('msg', config.birthdayMessage);
  return url.toString();
}

export function createFreshGameState(
  existingLifetime?: LifetimeStats,
  existingConfig?: GiftConfig,
  startDirectly = false
): PersistedGameState {
  const balls = createInitialBalls();
  const urlOverrides = parseGiftConfigFromUrl();
  const giftConfig: GiftConfig = {
    ...DEFAULT_GIFT_CONFIG,
    ...existingConfig,
    ...urlOverrides,
  };
  giftConfig.baseTreatments = Math.max(MIN_BASE_TREATMENTS, giftConfig.baseTreatments);

  return {
    version: STATE_VERSION,
    phase: startDirectly ? 'playing' : 'welcome',
    shotsTaken: 0,
    maxShots: MAX_SHOTS,
    balls,
    bonusTreatments: 0,
    streak: 0,
    purrCharge: 1,
    luckyPawActive: false,
    luckyPawUsesCount: 0,
    autoNudgeUsed: false,
    stakesMode: 'standard',
    repositionsLeft: 3,
    ballInHand: false,
    aimAngle: getSuggestedAimAngle(balls),
    shotHistory: [],
    cameraMode: 'lounge',
    muted: false,
    giftConfig,
    lifetimeStats: existingLifetime ?? {
      gamesPlayed: 0,
      bestTotalTreatments: giftConfig.baseTreatments,
      totalBallsPotted: 0,
      bestCutAngleDeg: 0,
      bankShotsMade: 0,
    },
    lastUpdatedAt: Date.now(),
  };
}

export function loadPersistedState(): PersistedGameState {
  const urlOverrides = parseGiftConfigFromUrl();
  if (typeof window === 'undefined') return createFreshGameState();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshGameState();
    const parsed = JSON.parse(raw) as PersistedGameState;
    if (!parsed || parsed.version !== STATE_VERSION || !Array.isArray(parsed.balls)) {
      return createFreshGameState();
    }

    const cleanBalls = parsed.balls.map((b) => ({
      ...b,
      vx: 0,
      vz: 0,
      dropProgress: b.potted ? 1 : 0,
    }));

    const mergedConfig: GiftConfig = {
      ...DEFAULT_GIFT_CONFIG,
      ...parsed.giftConfig,
      ...urlOverrides,
    };
    mergedConfig.baseTreatments = Math.max(MIN_BASE_TREATMENTS, mergedConfig.baseTreatments);

    return {
      ...parsed,
      balls: cleanBalls,
      giftConfig: mergedConfig,
    };
  } catch {
    return createFreshGameState();
  }
}

export function savePersistedState(state: PersistedGameState): void {
  if (typeof window === 'undefined') return;
  try {
    const toSave: PersistedGameState = {
      ...state,
      lastUpdatedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // Ignore storage quota errors
  }
}
