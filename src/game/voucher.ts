import { getUnlockedTier, MIN_BASE_TREATMENTS } from './config';
import { PersistedGameState } from './types';

export interface VoucherPayload {
  v: 2;
  code: string;
  to: string;
  from: string;
  cat: string;
  totalTreatments: number;
  baseTreatments: number;
  bonusTreatments: number;
  tierId: string;
  potted: number;
  shots: number;
  bestCut: number;
  banks: number;
  jackpot: boolean;
  msg: string;
  issuedAt: string;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): string {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function formatIndonesianDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Makassar',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);
  const d = parts.find((p) => p.type === 'day')?.value ?? '07';
  const m = parts.find((p) => p.type === 'month')?.value ?? '12';
  const y = parts.find((p) => p.type === 'year')?.value ?? String(date.getFullYear());
  return `${d}.${m}.${y}`;
}

export function buildVoucherPayload(state: PersistedGameState): VoucherPayload {
  const { giftConfig } = state;
  const baseTreatments = Math.max(MIN_BASE_TREATMENTS, giftConfig.baseTreatments);
  const totalTreatments = baseTreatments + state.bonusTreatments;
  const tier = getUnlockedTier(totalTreatments);
  const potted = state.balls.filter((b) => b.potted && b.number !== 0).length;
  const banks = state.shotHistory.filter((s) => s.bankShot).length;
  const bestCut = state.shotHistory.reduce((best, s) => {
    if (s.pottedBalls.length > 0 && s.cutAngleDeg !== null) {
      return Math.max(best, s.cutAngleDeg);
    }
    return best;
  }, 0);
  const jackpot = state.balls.some((b) => b.crown && b.potted);

  const prefix = giftConfig.recipientName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'Q') || 'GLW';
  const code = `GLOW-${prefix}-${totalTreatments}X`;

  return {
    v: 2,
    code,
    to: giftConfig.recipientName,
    from: giftConfig.senderName,
    cat: giftConfig.catName,
    totalTreatments,
    baseTreatments,
    bonusTreatments: state.bonusTreatments,
    tierId: tier.id,
    potted,
    shots: state.shotsTaken,
    bestCut,
    banks,
    jackpot,
    msg: giftConfig.birthdayMessage,
    issuedAt: formatIndonesianDate(),
  };
}

export function generateVoucherUrl(payload: VoucherPayload): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('voucher', toBase64Url(JSON.stringify(payload)));
  return url.toString();
}

export function parseVoucherFromUrl(): VoucherPayload | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('voucher');
  if (!raw) return null;

  try {
    const parsed = JSON.parse(fromBase64Url(raw)) as Partial<VoucherPayload>;
    if (!parsed || parsed.v !== 2 || typeof parsed.totalTreatments !== 'number' || !parsed.code) {
      return null;
    }

    const baseTreatments = Math.max(MIN_BASE_TREATMENTS, Math.round(parsed.baseTreatments ?? 4));
    const bonusTreatments = Math.max(0, Math.round(parsed.bonusTreatments ?? 0));
    const totalTreatments = Math.max(baseTreatments, Math.round(parsed.totalTreatments));

    return {
      v: 2,
      code: String(parsed.code).slice(0, 32),
      to: String(parsed.to || 'Sayang').slice(0, 48),
      from: String(parsed.from || '').slice(0, 48),
      cat: String(parsed.cat || 'Mochi').slice(0, 32),
      totalTreatments,
      baseTreatments,
      bonusTreatments,
      tierId: String(parsed.tierId || 'glow-pass'),
      potted: Math.max(0, Math.min(10, Math.round(parsed.potted ?? 0))),
      shots: Math.max(0, Math.min(10, Math.round(parsed.shots ?? 6))),
      bestCut: Math.max(0, Math.min(89, Math.round(parsed.bestCut ?? 0))),
      banks: Math.max(0, Math.round(parsed.banks ?? 0)),
      jackpot: Boolean(parsed.jackpot),
      msg: String(parsed.msg || '').slice(0, 360),
      issuedAt: String(parsed.issuedAt || formatIndonesianDate()).slice(0, 20),
    };
  } catch {
    return null;
  }
}
