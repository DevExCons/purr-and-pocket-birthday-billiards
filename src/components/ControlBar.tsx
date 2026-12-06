import React from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Crosshair, Zap } from 'lucide-react';
import { AimPreview } from '../game/types';

interface ControlBarProps {
  powerPct: number;
  isMoving: boolean;
  ballInHand: boolean;
  shotsLeft: number;
  aimPreview: AimPreview;
  onPowerChange: (pct: number) => void;
  onNudgeAngle: (deltaDeg: number) => void;
  onShoot: () => void;
  onConfirmPlacement: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  powerPct,
  isMoving,
  ballInHand,
  shotsLeft,
  aimPreview,
  onPowerChange,
  onNudgeAngle,
  onShoot,
  onConfirmPlacement,
}) => {
  const canShoot = !isMoving && !ballInHand && shotsLeft > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 240, damping: 24 }}
      className="pointer-events-none fixed inset-x-0 bottom-2.5 sm:bottom-3 z-30 flex justify-center px-2.5 sm:px-3"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="glass-panel pointer-events-auto flex w-full max-w-[680px] flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 rounded-2xl px-3 py-2 sm:px-3.5 sm:py-2.5">
        {/* Top Row on Mobile / Left on Desktop: Angle Nudge + Power Slider */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <div className="flex items-center gap-1 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#d5c3da] mr-1">
              <Crosshair className="h-3.5 w-3.5 text-[#f6b8cb]" />
              Angle
            </span>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => onNudgeAngle(-4)}
              disabled={!canShoot}
              className="rounded-lg bg-white/8 px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-[#f3e6f0] hover:bg-white/15 disabled:opacity-35 transition cursor-pointer"
              title="Rotate aim left 4°"
            >
              -4°
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => onNudgeAngle(-0.75)}
              disabled={!canShoot}
              className="rounded-lg bg-white/8 p-1.5 text-[#f3e6f0] hover:bg-white/15 disabled:opacity-35 transition cursor-pointer"
              title="Micro-adjust aim left"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => onNudgeAngle(0.75)}
              disabled={!canShoot}
              className="rounded-lg bg-white/8 p-1.5 text-[#f3e6f0] hover:bg-white/15 disabled:opacity-35 transition cursor-pointer"
              title="Micro-adjust aim right"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => onNudgeAngle(4)}
              disabled={!canShoot}
              className="rounded-lg bg-white/8 px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-[#f3e6f0] hover:bg-white/15 disabled:opacity-35 transition cursor-pointer"
              title="Rotate aim right 4°"
            >
              +4°
            </motion.button>
          </div>

          <div className="flex flex-1 min-w-[110px] flex-col gap-1 px-1">
            <div className="flex items-center justify-between text-[10px] sm:text-[11px]">
              <span className="text-[#d6c4dc] font-medium truncate">
                {ballInHand
                  ? 'Place cue ball'
                  : isMoving
                    ? 'Rolling...'
                    : 'Drag table · Power'}
              </span>
              <span className="font-bold text-[#f7d49a]">{powerPct}%</span>
            </div>
            <input
              type="range"
              min={18}
              max={100}
              value={powerPct}
              disabled={!canShoot}
              onChange={(e) => onPowerChange(Number(e.target.value))}
              className="gold-slider w-full"
              aria-label="Shot power"
            />
          </div>
        </div>

        {/* Primary Action Button */}
        {ballInHand ? (
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onConfirmPlacement}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-300 to-emerald-300 px-5 py-2.5 text-sm font-bold text-[#102022] shadow-[0_0_20px_rgba(94,234,212,0.35)] hover:brightness-105 transition cursor-pointer"
          >
            <Check className="h-4 w-4" />
            Lock Spot
          </motion.button>
        ) : (
          <motion.button
            whileHover={canShoot ? { scale: 1.02 } : undefined}
            whileTap={canShoot ? { scale: 0.95 } : undefined}
            onClick={onShoot}
            disabled={!canShoot}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition cursor-pointer ${
              canShoot
                ? 'gold-shimmer text-[#1c1124] shadow-[0_0_24px_rgba(244,195,155,0.42)]'
                : 'bg-white/10 text-white/35 cursor-not-allowed'
            }`}
          >
            <Zap className="h-4 w-4 fill-current" />
            {isMoving ? 'Rolling...' : shotsLeft <= 0 ? 'Done' : 'Strike'}
            {canShoot && aimPreview.hitChancePct > 0 && (
              <span className="rounded-md bg-black/15 px-1.5 py-0.5 text-[10px] font-bold">
                {aimPreview.hitChancePct}%
              </span>
            )}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
};
