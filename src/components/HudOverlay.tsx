import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Cat,
  Crown,
  Flame,
  Gift,
  History,
  Move,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getNextTier, getUnlockedTier, MIN_BASE_TREATMENTS, PRIZE_TIERS } from '../game/config';
import { AimPreview, BallState, CameraMode, PersistedGameState } from '../game/types';

interface HudOverlayProps {
  state: PersistedGameState;
  aimPreview: AimPreview;
  hoveredBall: BallState | null;
  catMessage: string;
  toastMessage: { title: string; subtitle: string; tone: 'gold' | 'rose' | 'teal' } | null;
  isMoving: boolean;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onOpenHistory: () => void;
  onOpenCustomize: () => void;
  onResetGame: () => void;
  onActivateLuckyPaw: () => void;
  onToggleStakes: () => void;
  onStartReposition: () => void;
  onOpenVoucher: () => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  lounge: '3D Lounge',
  overhead: 'Top Aim',
  dramatic: 'Cue Cam',
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  state,
  aimPreview,
  hoveredBall,
  catMessage,
  toastMessage,
  isMoving,
  onToggleCamera,
  onToggleMute,
  onOpenHistory,
  onOpenCustomize,
  onResetGame,
  onActivateLuckyPaw,
  onToggleStakes,
  onStartReposition,
  onOpenVoucher,
}) => {
  const { giftConfig } = state;
  const baseTreatments = Math.max(MIN_BASE_TREATMENTS, giftConfig.baseTreatments);
  const totalTreatments = baseTreatments + state.bonusTreatments;
  const currentTier = getUnlockedTier(totalTreatments);
  const nextTier = getNextTier(totalTreatments);
  const maxTierCount = PRIZE_TIERS[PRIZE_TIERS.length - 1].minTreatments;
  const progressPct = Math.min(100, Math.round((totalTreatments / maxTierCount) * 100));
  const shotsLeft = state.maxShots - state.shotsTaken;
  const remainingBalls = state.balls.filter((b) => !b.potted && b.number !== 0).length;

  const chanceColor =
    aimPreview.hitChancePct >= 75
      ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15'
      : aimPreview.hitChancePct >= 48
        ? 'text-amber-200 border-amber-300/35 bg-amber-400/15'
        : 'text-rose-300 border-rose-400/35 bg-rose-500/15';

  const nextPotReward = state.stakesMode === 'high-stakes' ? 2 : 1;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* ==================== TOP HUD ==================== */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          {/* Top-Left: Botox Treatments Counter (Ultra-compact on Mobile, Full Card on Desktop) */}
          <motion.div
            layout
            className="glass-panel pointer-events-auto rounded-2xl px-3 py-2 sm:p-3.5 w-auto sm:w-[292px]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f3cfa0]">
                <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#f7b5c8]" />
                <span className="hidden sm:inline">Botox Glow Pass</span>
                <span className="sm:hidden">Glow Pass</span>
              </div>
              <span className="rounded-full bg-[#f5c88a]/15 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold text-[#f8d7a4] border border-[#f5c88a]/25">
                {currentTier.badge}
              </span>
            </div>

            <div className="mt-0.5 sm:mt-1 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <motion.span
                  key={totalTreatments}
                  initial={{ scale: 1.35, color: '#fff6d6' }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="font-display text-3xl sm:text-4xl font-bold leading-none gold-text"
                >
                  {totalTreatments}
                </motion.span>
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-[#f3d9e2]">
                  Treatments
                </span>
              </div>
              {state.streak > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-300">
                  <Flame className="h-3 w-3" /> {state.streak}x
                </span>
              )}
            </div>

            {/* Progress bar (desktop & sm+) */}
            <div className="mt-2 hidden sm:block">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="gold-shimmer h-full rounded-full"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#cbbccf]">
                <span>
                  {baseTreatments} Base + {state.bonusTreatments} Bonus
                </span>
                {nextTier ? (
                  <span className="text-[#f4cad8]">
                    +{Math.max(1, nextTier.minTreatments - totalTreatments)} to {nextTier.badge}
                  </span>
                ) : (
                  <span className="text-amber-300 font-semibold flex items-center gap-0.5">
                    <Crown className="h-3 w-3" /> Royal Crown!
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* Top-Center Desktop: 10 Shots Tracker + Live Aim Angle & Probability Pill */}
          <div className="hidden md:flex flex-col items-center gap-2">
            <div className="glass-panel pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2">
              <span className="text-xs font-semibold tracking-wide text-[#f6e4d2]">
                Shot{' '}
                <span className="text-[#f7b7ca]">
                  {Math.min(state.shotsTaken + (shotsLeft > 0 ? 1 : 0), state.maxShots)}
                </span>{' '}
                / {state.maxShots}
              </span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: state.maxShots }).map((_, i) => {
                  const rec = state.shotHistory[i];
                  const isCurrent = i === state.shotsTaken && shotsLeft > 0;
                  let cls = 'bg-white/15 border-white/20';
                  if (rec) {
                    cls =
                      rec.pottedBalls.length > 0
                        ? 'bg-[#f4c983] border-[#fff0cf] shadow-[0_0_8px_rgba(244,201,131,0.75)]'
                        : 'bg-rose-400/30 border-rose-300/30';
                  } else if (isCurrent) {
                    cls = 'bg-[#f6b1c7] border-white scale-110 shadow-[0_0_8px_rgba(246,177,199,0.85)]';
                  }
                  return (
                    <span
                      key={i}
                      className={`h-2.5 w-2.5 rounded-full border transition-all duration-300 ${cls}`}
                      title={rec ? `Shot ${i + 1}: +${rec.treatmentsEarned}` : `Shot ${i + 1}`}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] text-[#c9bdd0] border-l border-white/10 pl-3">
                {remainingBalls} balls left
              </span>
            </div>

            <AnimatePresence mode="wait">
              {!isMoving && !state.ballInHand && aimPreview.targetBallNumber !== null && (
                <motion.div
                  key={`aim-${aimPreview.targetBallNumber}`}
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="glass-panel flex items-center gap-2.5 rounded-full px-3.5 py-1.5 text-xs"
                >
                  <span className="font-semibold text-[#fff2e2]">
                    Ball #{aimPreview.targetBallNumber} · {aimPreview.targetBallName}
                  </span>
                  <span className="rounded-full bg-[#f5c88a]/20 px-2 py-0.5 text-[11px] font-bold text-[#f8d89e]">
                    +{nextPotReward}
                  </span>
                  <span className="text-[#c9b9d1]">{aimPreview.cutAngleDeg ?? 0}° cut</span>
                  {aimPreview.isBankShot && (
                    <span className="rounded-full bg-fuchsia-400/20 px-2 py-0.5 text-[10px] font-semibold text-fuchsia-200 border border-fuchsia-300/30">
                      Bank +1
                    </span>
                  )}
                  <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${chanceColor}`}>
                    {aimPreview.hitChancePct}% Chance · {aimPreview.difficultyLabel}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {state.ballInHand && (
              <div className="glass-panel rounded-full border border-teal-300/40 px-4 py-1.5 text-xs font-medium text-teal-200">
                Tap or drag on the table to place the cue ball at your favorite angle!
              </div>
            )}
          </div>

          {/* Top-Right: Toolbar Controls */}
          <div className="glass-panel pointer-events-auto flex items-center gap-0.5 sm:gap-1 rounded-2xl p-1 sm:p-1.5">
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onToggleCamera}
              className="flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium text-[#f5e6d7] hover:bg-white/10 transition cursor-pointer"
              title="Switch 3D camera angle"
            >
              <Camera className="h-3.5 w-3.5 text-[#f3ca8c]" />
              <span className="hidden sm:inline">{CAMERA_LABELS[state.cameraMode]}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onOpenHistory}
              className="rounded-xl p-1.5 sm:p-2 text-[#e8d9e6] hover:bg-white/10 transition cursor-pointer"
              title="Shot history & ball tracker"
            >
              <History className="h-4 w-4" />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onOpenCustomize}
              className="rounded-xl p-1.5 sm:p-2 text-[#f6b7ca] hover:bg-white/10 transition cursor-pointer"
              title="Personalize birthday gift & share link"
            >
              <Gift className="h-4 w-4" />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onToggleMute}
              className="rounded-xl p-1.5 sm:p-2 text-[#e8d9e6] hover:bg-white/10 transition cursor-pointer"
              title={state.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {state.muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4" />}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={onResetGame}
              className="rounded-xl p-1.5 sm:p-2 text-[#cbbccf] hover:bg-white/10 hover:text-white transition cursor-pointer"
              title="Start a fresh 10-shot round"
            >
              <RotateCcw className="h-4 w-4" />
            </motion.button>
          </div>
        </div>

        {/* Mobile-Only Compact Shot & Aim Telemetry Strip */}
        <div className="flex md:hidden items-center justify-between gap-2">
          <div className="glass-panel flex items-center gap-2 rounded-full px-3 py-1 text-[11px]">
            <span className="font-semibold text-[#f6e4d2]">
              Shot {Math.min(state.shotsTaken + (shotsLeft > 0 ? 1 : 0), state.maxShots)}/{state.maxShots}
            </span>
            <span className="text-[#c5b5cd]">· {remainingBalls} left</span>
          </div>

          {!isMoving && !state.ballInHand && aimPreview.targetBallNumber !== null && (
            <div className="glass-panel flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px]">
              <span className="font-semibold text-[#fff2e2]">#{aimPreview.targetBallNumber}</span>
              <span className="text-[#c9b9d1]">{aimPreview.cutAngleDeg ?? 0}°</span>
              <span className={`rounded-full border px-1.5 py-0.2 text-[10px] font-bold ${chanceColor}`}>
                {aimPreview.hitChancePct}%
              </span>
            </div>
          )}

          {state.ballInHand && (
            <div className="glass-panel rounded-full border border-teal-300/40 px-3 py-1 text-[10px] font-medium text-teal-200">
              Tap table to place cue ball
            </div>
          )}
        </div>
      </div>

      {/* ==================== CENTER FLOATING SPRING TOAST ==================== */}
      <div className="pointer-events-none flex flex-col items-center gap-2">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key={toastMessage.title + toastMessage.subtitle}
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -12 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`glass-panel rounded-2xl px-4 sm:px-5 py-2 sm:py-2.5 text-center border ${
                toastMessage.tone === 'gold'
                  ? 'border-[#f5cd85]/55 shadow-[0_0_28px_rgba(245,205,133,0.28)]'
                  : toastMessage.tone === 'teal'
                    ? 'border-teal-300/45'
                    : 'border-rose-300/45 shadow-[0_0_24px_rgba(246,177,200,0.24)]'
              }`}
            >
              <div className="font-display text-xl sm:text-2xl font-bold gold-text">
                {toastMessage.title}
              </div>
              <div className="text-[11px] sm:text-xs text-[#f0e3ee]">{toastMessage.subtitle}</div>
            </motion.div>
          )}
        </AnimatePresence>

        {hoveredBall && !isMoving && !toastMessage && (
          <div className="hidden md:block glass-panel rounded-full px-3.5 py-1 text-[11px] text-[#f5e7dc]">
            <span className="font-bold text-[#f7cb88]">
              #{hoveredBall.number} {hoveredBall.name}
            </span>{' '}
            · +{nextPotReward} {nextPotReward === 1 ? 'Treatment' : 'Treatments'} · Pocket ease:{' '}
            {Math.round((1 - hoveredBall.difficulty * 0.55) * 100)}%
          </div>
        )}
      </div>

      {/* ==================== BOTTOM SIDE CARDS (Responsive Dock on Mobile, Corner Cards on Desktop) ==================== */}
      <div className="pb-[102px] sm:pb-[84px]">
        {/* Mobile Compact Action Pill Dock */}
        <div className="flex sm:hidden items-center justify-between gap-1.5 pointer-events-auto">
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onActivateLuckyPaw}
            disabled={state.luckyPawActive || state.purrCharge <= 0 || isMoving || shotsLeft <= 0}
            className={`flex-1 flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-bold transition ${
              state.luckyPawActive
                ? 'bg-amber-300/25 text-amber-200 border border-amber-300/50'
                : state.purrCharge > 0 && !isMoving && shotsLeft > 0
                  ? 'bg-gradient-to-r from-[#f2a8be] to-[#ecc482] text-[#1c1224]'
                  : 'glass-panel text-white/35'
            }`}
          >
            <Cat className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {state.luckyPawActive ? 'Paw +20%' : `Paw (${state.purrCharge})`}
            </span>
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onToggleStakes}
            disabled={isMoving}
            className={`glass-panel flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-semibold ${
              state.stakesMode === 'high-stakes'
                ? 'border-rose-300/60 text-rose-100 bg-rose-500/25'
                : 'text-[#e8dce9]'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-[#f7b2c6]" />
            {state.stakesMode === 'high-stakes' ? '+2 Bold' : '+1 Std'}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onStartReposition}
            disabled={isMoving || state.ballInHand || state.repositionsLeft <= 0 || shotsLeft <= 0}
            className="glass-panel flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-[11px] font-medium text-teal-200 disabled:opacity-35"
            title="Move cue ball to new angle"
          >
            <Move className="h-3.5 w-3.5" />
            <span>{state.repositionsLeft}</span>
          </motion.button>

          {state.shotsTaken > 0 && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={onOpenVoucher}
              className="glass-panel flex items-center justify-center gap-1 rounded-xl border-[#f5cb88]/40 px-2.5 py-2 text-[11px] font-bold text-[#f7d8a3]"
            >
              <Crown className="h-3.5 w-3.5" />
              Pass
            </motion.button>
          )}
        </div>

        {/* Desktop Corner Cards */}
        <div className="hidden sm:flex items-end justify-between gap-3">
          {/* Bottom-Left: Cat Companion & Lucky Paw Power */}
          <div className="glass-panel pointer-events-auto max-w-[290px] rounded-2xl p-3">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f6b7ca]/30 to-[#f2cb85]/25 border border-[#f5c790]/35">
                <Cat className="h-5 w-5 text-[#fbd8a3]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#f7d8a6]">{giftConfig.catName}</span>
                  <span className="text-[10px] text-[#c8b8cf]">Purr {state.purrCharge}/3</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-[#f2e7f0]">{catMessage}</p>
              </div>
            </div>

            <div className="mt-2.5">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onActivateLuckyPaw}
                disabled={state.luckyPawActive || state.purrCharge <= 0 || isMoving || shotsLeft <= 0}
                className={`w-full flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  state.luckyPawActive
                    ? 'bg-amber-300/25 text-amber-200 border border-amber-300/50'
                    : state.purrCharge > 0 && !isMoving && shotsLeft > 0
                      ? 'bg-gradient-to-r from-[#f2a8be] to-[#ecc482] text-[#1c1224] hover:brightness-105 shadow-[0_0_16px_rgba(242,184,198,0.35)]'
                      : 'bg-white/5 text-white/35 border border-white/10 cursor-not-allowed'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {state.luckyPawActive
                  ? 'Lucky Paw Active (+20%)'
                  : `Lucky Paw (${state.purrCharge} ready)`}
              </motion.button>
            </div>
          </div>

          {/* Bottom-Right: Bold Precision Toggle + Cue Reposition + Voucher Card */}
          <div className="glass-panel pointer-events-auto flex flex-col gap-2 rounded-2xl p-3 w-[238px]">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onToggleStakes}
              disabled={isMoving}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold border transition cursor-pointer ${
                state.stakesMode === 'high-stakes'
                  ? 'bg-rose-500/25 border-rose-300/55 text-rose-100 shadow-[0_0_14px_rgba(244,114,182,0.28)]'
                  : 'bg-white/5 border-white/12 text-[#e8dce9] hover:bg-white/10'
              }`}
              title="Bold Precision narrows pockets (-12% hit chance) for +2 treatments per ball instead of +1!"
            >
              <span className="flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[#f7b2c6]" />
                {state.stakesMode === 'high-stakes' ? 'Bold Mode (+2)' : 'Standard (+1)'}
              </span>
              <span className="text-[10px] opacity-80">
                {state.stakesMode === 'high-stakes' ? '-12% hit' : '+1 / ball'}
              </span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onStartReposition}
              disabled={isMoving || state.ballInHand || state.repositionsLeft <= 0 || shotsLeft <= 0}
              className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium border transition cursor-pointer ${
                state.ballInHand
                  ? 'bg-teal-400/20 border-teal-300/50 text-teal-200'
                  : state.repositionsLeft > 0 && !isMoving && shotsLeft > 0
                    ? 'bg-white/5 border-white/12 text-[#e8dce9] hover:bg-white/10'
                    : 'bg-white/5 border-white/5 text-white/30 cursor-not-allowed'
              }`}
              title="Move cue ball to try a completely fresh billiard angle"
            >
              <span className="flex items-center gap-1.5">
                <Move className="h-3.5 w-3.5 text-teal-300" />
                {state.ballInHand ? 'Placing Cue...' : 'New Angle Spot'}
              </span>
              <span className="text-[10px] text-[#c7b7ce]">{state.repositionsLeft} left</span>
            </motion.button>

            {state.shotsTaken > 0 && (
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={onOpenVoucher}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#f5cb88]/12 border border-[#f5cb88]/28 px-3 py-1.5 text-[11px] font-semibold text-[#f7d8a3] hover:bg-[#f5cb88]/20 transition cursor-pointer"
              >
                <Crown className="h-3.5 w-3.5" />
                View Glow Pass
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
