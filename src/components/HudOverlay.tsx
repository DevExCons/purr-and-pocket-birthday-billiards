import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Cat,
  Flame,
  Gift,
  History,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AimPreview, CameraMode, PersistedGameState } from '../game/types';

interface HudOverlayProps {
  state: PersistedGameState;
  aimPreview: AimPreview;
  catMessage: string;
  toastMessage: { title: string; subtitle: string; tone: 'gold' | 'rose' | 'teal' } | null;
  isMoving: boolean;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onOpenHistory: () => void;
  onOpenCustomize: () => void;
  onResetGame: () => void;
}

const CAMERA_LABELS: Record<CameraMode, string> = {
  lounge: '3D View',
  overhead: 'Top View',
  dramatic: 'Cue Cam',
};

/**
 * Ultra-clean, spoiler-free 8-Ball Pool mobile top HUD.
 * Keeps the middle & bottom of the phone screen completely unobstructed!
 */
export const HudOverlay: React.FC<HudOverlayProps> = ({
  state,
  aimPreview,
  catMessage,
  toastMessage,
  isMoving,
  onToggleCamera,
  onToggleMute,
  onOpenHistory,
  onOpenCustomize,
  onResetGame,
}) => {
  const shotsLeft = state.maxShots - state.shotsTaken;

  const chanceColor =
    aimPreview.hitChancePct >= 75
      ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/15'
      : aimPreview.hitChancePct >= 48
        ? 'text-amber-200 border-amber-300/35 bg-amber-400/15'
        : 'text-rose-300 border-rose-400/35 bg-rose-500/15';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* ==================== TOP SLIM MOBILE-GAME HEADER ==================== */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Spoiler-Free Mystery Birthday Gift Counter */}
          <div className="glass-panel pointer-events-auto flex items-center gap-2 rounded-2xl px-3 py-1.5 sm:px-3.5 sm:py-2">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#f6b7ca]/30 to-[#f2cb85]/25 border border-[#f5c790]/40">
              <Gift className="h-4 w-4 text-[#fae0ab]" />
            </div>
            <div className="leading-tight">
              <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-[#cbbccf]">
                Secret Gift
              </div>
              <div className="flex items-baseline gap-1.5">
                <motion.span
                  key={state.bonusTreatments}
                  initial={{ scale: 1.4, color: '#fff4cf' }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="font-display text-xl sm:text-2xl font-bold leading-none gold-text"
                >
                  +{state.bonusTreatments}
                </motion.span>
                <span className="text-[10px] font-medium text-[#e9d8e8]">
                  {state.bonusTreatments === 1 ? 'Ball' : 'Balls'}
                </span>
                {state.streak >= 2 && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-300">
                    <Flame className="h-3 w-3" /> {state.streak}x
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center (Desktop): Shots Tracker */}
          <div className="hidden md:flex glass-panel items-center gap-2.5 rounded-full px-4 py-2">
            <span className="text-xs font-semibold text-[#f6e4d2]">
              Shot{' '}
              <span className="text-[#f7b7ca]">
                {Math.min(state.shotsTaken + (shotsLeft > 0 ? 1 : 0), state.maxShots)}
              </span>{' '}
              / {state.maxShots}
            </span>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: state.maxShots }).map((_, i) => {
                const isSpent = i < state.shotsTaken;
                const isCurrent = i === state.shotsTaken && shotsLeft > 0;
                const rec = state.shotHistory[i];
                let cls = 'bg-white/15 border-white/20';
                if (isSpent) {
                  cls =
                    rec && rec.pottedBalls.length > 0 && !rec.scratch
                      ? 'bg-[#f4c983] border-[#fff0cf] shadow-[0_0_8px_rgba(244,201,131,0.75)]'
                      : 'bg-rose-400/45 border-rose-300/50';
                } else if (isCurrent) {
                  cls = 'bg-[#f6b1c7] border-white scale-110 shadow-[0_0_8px_rgba(246,177,199,0.85)]';
                }
                return (
                  <span
                    key={i}
                    className={`h-2.5 w-2.5 rounded-full border transition-all duration-300 ${cls}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Right: Compact Icon Toolbar */}
          <div className="glass-panel pointer-events-auto flex items-center gap-0.5 rounded-2xl p-1">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onToggleCamera}
              className="flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs font-medium text-[#f5e6d7] hover:bg-white/10 transition cursor-pointer"
              title="Switch camera angle"
            >
              <Camera className="h-3.5 w-3.5 text-[#f3ca8c]" />
              <span className="hidden sm:inline">{CAMERA_LABELS[state.cameraMode]}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onOpenHistory}
              className="rounded-xl p-1.5 text-[#e8d9e6] hover:bg-white/10 transition cursor-pointer"
              title="Shot history"
            >
              <History className="h-4 w-4" />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onOpenCustomize}
              className="rounded-xl p-1.5 text-[#f6b7ca] hover:bg-white/10 transition cursor-pointer"
              title="Personalize birthday gift"
            >
              <Gift className="h-4 w-4" />
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onToggleMute}
              className="rounded-xl p-1.5 text-[#e8d9e6] hover:bg-white/10 transition cursor-pointer"
              title={state.muted ? 'Unmute' : 'Mute'}
            >
              {state.muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4" />}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onResetGame}
              className="rounded-xl p-1.5 text-[#cbbccf] hover:bg-white/10 hover:text-white transition cursor-pointer"
              title="Restart round"
            >
              <RotateCcw className="h-4 w-4" />
            </motion.button>
          </div>
        </div>

        {/* Second Slim Telemetry Row: Shot Dots (Mobile) + Cut Angle & Hit Chance % */}
        <div className="flex items-center justify-between md:justify-center gap-2">
          {/* Mobile Shot Dots */}
          <div className="flex md:hidden glass-panel items-center gap-1.5 rounded-full px-3 py-1">
            <span className="text-[10px] font-semibold text-[#f5e3d1]">
              {shotsLeft} {shotsLeft === 1 ? 'shot' : 'shots'}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: state.maxShots }).map((_, i) => {
                const isSpent = i < state.shotsTaken;
                const isCurrent = i === state.shotsTaken && shotsLeft > 0;
                const rec = state.shotHistory[i];
                let cls = 'bg-white/15 border-white/20';
                if (isSpent) {
                  cls =
                    rec && rec.pottedBalls.length > 0 && !rec.scratch
                      ? 'bg-[#f4c983] border-[#fff0cf]'
                      : 'bg-rose-400/45 border-rose-300/50';
                } else if (isCurrent) {
                  cls = 'bg-[#f6b1c7] border-white scale-110';
                }
                return <span key={i} className={`h-2 w-2 rounded-full border ${cls}`} />;
              })}
            </div>
          </div>

          {/* Live Cut Angle & Hit Probability Badge */}
          <AnimatePresence mode="wait">
            {!isMoving && !state.ballInHand && aimPreview.targetBallNumber !== null && (
              <motion.div
                key={`aim-${aimPreview.targetBallNumber}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="glass-panel flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs"
              >
                <span className="font-semibold text-[#fff2e2]">
                  #{aimPreview.targetBallNumber}
                  <span className="hidden sm:inline"> · {aimPreview.targetBallName}</span>
                </span>
                <span className="text-[#c9b9d1]">{aimPreview.cutAngleDeg ?? 0}° cut</span>
                {aimPreview.isBankShot && (
                  <span className="rounded-full bg-fuchsia-400/20 px-1.5 py-0.2 text-[10px] font-semibold text-fuchsia-200 border border-fuchsia-300/30">
                    Bank
                  </span>
                )}
                <span className={`rounded-full border px-2 py-0.2 text-[10px] sm:text-[11px] font-bold ${chanceColor}`}>
                  {aimPreview.hitChancePct}%
                  <span className="hidden sm:inline"> · {aimPreview.difficultyLabel}</span>
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {state.ballInHand && (
            <div className="glass-panel rounded-full border border-teal-300/40 px-3 py-1 text-[11px] font-medium text-teal-200">
              Drag on the felt to place the cue ball
            </div>
          )}
        </div>
      </div>

      {/* ==================== CENTER FLOATING SPRING TOAST ==================== */}
      <div className="pointer-events-none flex flex-col items-center">
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              key={toastMessage.title + toastMessage.subtitle}
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -10 }}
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
      </div>

      {/* ==================== SUBTLE BOTTOM-CENTER MOCHI REACTION PILL ==================== */}
      <div className="pointer-events-none flex justify-center pb-1.5 sm:pb-2 px-16">
        <motion.div
          key={catMessage}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel inline-flex max-w-[290px] sm:max-w-[380px] items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] text-[#f2e6f0]"
        >
          <Cat className="h-3.5 w-3.5 shrink-0 text-[#f8d49c]" />
          <span className="truncate">{catMessage}</span>
        </motion.div>
      </div>
    </div>
  );
};
