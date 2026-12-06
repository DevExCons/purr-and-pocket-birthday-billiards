import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Cat, Check, Move, Sparkles } from 'lucide-react';
import { soundEngine } from '../game/sound';

interface MobilePoolControlsProps {
  isMoving: boolean;
  ballInHand: boolean;
  shotsLeft: number;
  pullPowerPct: number;
  luckyCharge: number;
  luckyPawActive: boolean;
  repositionsLeft: number;
  onPullPowerChange: (pct: number) => void;
  onStrikeWithPower: (pct: number) => void;
  onNudgeAngleRad: (deltaRad: number) => void;
  onActivateLuckyPaw: () => void;
  onStartReposition: () => void;
  onConfirmPlacement: () => void;
}

/**
 * Authentic 8-Ball Pool mobile UX:
 * - Left edge: Vertical Fine-Aim Spin Wheel (drag up/down for razor-sharp cut angle adjustment)
 *   + compact Lucky Paw & Cue Reposition buttons.
 * - Right edge: Vertical Pull-Back-and-Release Cue Stick Power Rail
 *   (pull down to charge 3D cue pullback, release to strike, slide back to top to cancel!).
 */
export const MobilePoolControls: React.FC<MobilePoolControlsProps> = ({
  isMoving,
  ballInHand,
  shotsLeft,
  pullPowerPct,
  luckyCharge,
  luckyPawActive,
  repositionsLeft,
  onPullPowerChange,
  onStrikeWithPower,
  onNudgeAngleRad,
  onActivateLuckyPaw,
  onStartReposition,
  onConfirmPlacement,
}) => {
  const canShoot = !isMoving && !ballInHand && shotsLeft > 0;

  // Right-edge Pull-to-Shoot Cue state
  const [isPulling, setIsPulling] = useState(false);
  const pullStartYRef = useRef<number>(0);
  const livePullPctRef = useRef<number>(0);
  const maxPullPx = 175;

  // Left-edge Fine-Aim Spin Wheel state
  const [wheelOffset, setWheelOffset] = useState(0);
  const [isSpinningWheel, setIsSpinningWheel] = useState(false);
  const lastWheelYRef = useRef<number>(0);

  const handleCuePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canShoot) return;
    soundEngine.unlock();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    pullStartYRef.current = e.clientY;
    livePullPctRef.current = 0;
    setIsPulling(true);
    onPullPowerChange(0);
  };

  const handleCuePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPulling) return;
    e.stopPropagation();
    const deltaY = Math.max(0, e.clientY - pullStartYRef.current);
    const pct = Math.min(100, Math.round((deltaY / maxPullPx) * 100));
    livePullPctRef.current = pct;
    onPullPowerChange(pct);
  };

  const handleCuePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPulling) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finalPower = livePullPctRef.current;
    setIsPulling(false);
    livePullPctRef.current = 0;
    onPullPowerChange(0);

    // Classic 8-Ball Pool cancel zone: releasing below 10% cancels cleanly!
    if (finalPower >= 10) {
      onStrikeWithPower(Math.max(18, finalPower));
    }
  };

  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canShoot) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lastWheelYRef.current = e.clientY;
    setIsSpinningWheel(true);
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSpinningWheel) return;
    e.stopPropagation();
    const dy = e.clientY - lastWheelYRef.current;
    lastWheelYRef.current = e.clientY;
    setWheelOffset((prev) => (prev + dy) % 24);
    if (Math.abs(dy) >= 2) {
      soundEngine.playAimTick();
    }
    // Razor-sharp fine rotation: ~0.16 deg per pixel
    onNudgeAngleRad(dy * 0.0028);
  };

  const handleWheelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSpinningWheel) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsSpinningWheel(false);
  };

  const cueTranslatePx = (pullPowerPct / 100) * 124;

  const powerBarColor =
    pullPowerPct >= 75
      ? 'from-rose-400 via-amber-300 to-emerald-300'
      : pullPowerPct >= 40
        ? 'from-amber-300 to-emerald-300'
        : 'from-emerald-300 to-teal-200';

  return (
    <>
      {/* ==================== LEFT EDGE: FINE-AIM WHEEL + LUCKY PAW ==================== */}
      <div className="pointer-events-none fixed left-2 sm:left-4 bottom-6 sm:bottom-8 z-30 flex flex-col items-center gap-2.5">
        {/* Compact Lucky Paw Round Button */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onActivateLuckyPaw}
          disabled={luckyPawActive || luckyCharge <= 0 || !canShoot}
          title={
            luckyPawActive
              ? 'Lucky Paw Active (+10% pocket luck)'
              : `Activate Lucky Paw (${luckyCharge} ready)`
          }
          className={`pointer-events-auto relative flex h-11 w-11 items-center justify-center rounded-2xl border transition cursor-pointer backdrop-blur-md ${
            luckyPawActive
              ? 'bg-amber-300/30 border-amber-300 text-amber-200 shadow-[0_0_18px_rgba(252,211,77,0.55)]'
              : luckyCharge > 0 && canShoot
                ? 'bg-gradient-to-br from-[#f2a8be] to-[#ecc482] border-[#fff0d0]/70 text-[#1c1124] shadow-[0_0_16px_rgba(242,184,198,0.45)]'
                : 'glass-panel text-white/30 cursor-not-allowed'
          }`}
        >
          {luckyPawActive ? <Sparkles className="h-5 w-5" /> : <Cat className="h-5 w-5" />}
          {!luckyPawActive && luckyCharge > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#1a1124] border border-[#f5cd85] text-[9px] font-bold text-[#fae0ab]">
              {luckyCharge}
            </span>
          )}
        </motion.button>

        {/* Compact Reposition Cue Ball Button */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onStartReposition}
          disabled={!canShoot || repositionsLeft <= 0}
          title={`Move cue ball for a new angle (${repositionsLeft} left)`}
          className="pointer-events-auto glass-panel relative flex h-10 w-10 items-center justify-center rounded-2xl text-teal-200 hover:bg-white/10 disabled:opacity-30 transition cursor-pointer"
        >
          <Move className="h-4 w-4" />
          <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#152427] border border-teal-300/60 text-[9px] font-bold text-teal-200">
            {repositionsLeft}
          </span>
        </motion.button>

        {/* Vertical 8-Ball Pool Fine-Aim Spin Wheel */}
        <div
          onPointerDown={handleWheelPointerDown}
          onPointerMove={handleWheelPointerMove}
          onPointerUp={handleWheelPointerUp}
          onPointerCancel={handleWheelPointerUp}
          title="Drag up or down to fine-tune aim"
          className={`pointer-events-auto glass-panel relative flex h-[156px] w-10 flex-col items-center justify-center overflow-hidden rounded-full border transition touch-none ${
            !canShoot
              ? 'opacity-35 cursor-not-allowed'
              : isSpinningWheel
                ? 'border-[#f7b7ca]/80 shadow-[0_0_18px_rgba(247,183,202,0.35)] cursor-ns-resize'
                : 'border-[#f4cd90]/30 hover:border-[#f4cd90]/60 cursor-ns-resize'
          }`}
        >
          {/* Scrolling tactile knurled wheel lines */}
          <div className="pointer-events-none flex flex-col items-center gap-2.5 opacity-80">
            {Array.from({ length: 11 }).map((_, i) => (
              <span
                key={i}
                style={{ transform: `translateY(${wheelOffset * 0.45}px)` }}
                className={`block rounded-full transition-colors ${
                  i === 5
                    ? 'h-[2.5px] w-6 bg-[#f7c888]'
                    : 'h-[1.5px] w-4 bg-white/35'
                }`}
              />
            ))}
          </div>
          <span className="pointer-events-none absolute bottom-1.5 text-[8px] font-bold uppercase tracking-widest text-[#cbbccf]">
            Aim
          </span>
        </div>
      </div>

      {/* ==================== RIGHT EDGE: 8-BALL POOL PULL-TO-SHOOT CUE RAIL ==================== */}
      <div className="pointer-events-none fixed right-2 sm:right-4 bottom-6 sm:bottom-8 z-30 flex flex-col items-center gap-2">
        {/* Live Pull Power / Cancel Pill */}
        <motion.div
          animate={{
            opacity: isPulling ? 1 : canShoot ? 0.85 : 0.35,
            scale: isPulling ? 1.06 : 1,
          }}
          className={`glass-panel rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide whitespace-nowrap ${
            isPulling && pullPowerPct < 10
              ? 'text-rose-300 border-rose-300/45'
              : isPulling
                ? 'text-[#fae0a8] border-[#f5cd85]/60'
                : 'text-[#d9c8e0]'
          }`}
        >
          {isPulling
            ? pullPowerPct < 10
              ? 'Cancel'
              : `${pullPowerPct}%`
            : isMoving
              ? 'Rolling'
              : 'Pull ↓'}
        </motion.div>

        {/* Vertical Pull-Back-and-Release Cue Track */}
        <div
          onPointerDown={handleCuePointerDown}
          onPointerMove={handleCuePointerMove}
          onPointerUp={handleCuePointerUp}
          onPointerCancel={handleCuePointerUp}
          aria-label="Pull down and release to shoot"
          role="slider"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pullPowerPct}
          className={`pointer-events-auto glass-panel relative flex h-[238px] w-13 sm:w-14 flex-col items-center overflow-hidden rounded-[26px] border-2 p-1.5 transition touch-none select-none ${
            !canShoot
              ? 'opacity-35 border-white/10 cursor-not-allowed'
              : isPulling
                ? 'border-[#f7cf8b] shadow-[0_0_26px_rgba(247,207,139,0.42)] cursor-grabbing'
                : 'border-[#f4c989]/40 hover:border-[#f7cf8b]/80 cursor-grab'
          }`}
        >
          {/* Power Gradient Fill Bar (fills downward as you pull!) */}
          <div className="pointer-events-none absolute inset-x-1.5 top-1.5 bottom-1.5 overflow-hidden rounded-[20px] bg-black/45">
            <div
              className={`absolute inset-x-0 top-0 bg-gradient-to-b ${powerBarColor} opacity-30 transition-all duration-75`}
              style={{ height: `${pullPowerPct}%` }}
            />
            {/* Calibration ticks */}
            <div className="absolute inset-0 flex flex-col justify-between py-4 px-2">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between opacity-35">
                  <span className="h-[1.5px] w-1.5 rounded-full bg-white" />
                  <span className="h-[1.5px] w-1.5 rounded-full bg-white" />
                </div>
              ))}
            </div>
          </div>

          {/* Visual Vertical Billiard Cue Handle (Slides Down as You Pull!) */}
          <motion.div
            animate={{ y: cueTranslatePx }}
            transition={
              isPulling
                ? { type: 'tween', duration: 0.03 }
                : { type: 'spring', stiffness: 420, damping: 24 }
            }
            className="pointer-events-none relative z-10 mt-1 flex flex-col items-center"
          >
            {/* Chalk Tip */}
            <div className="h-2.5 w-2.5 rounded-t-full bg-[#6ecde3] shadow-[0_0_8px_rgba(110,205,227,0.85)]" />
            {/* Ivory Ferrule */}
            <div className="h-2 w-2.5 bg-[#fff8ec]" />
            {/* Tapered Maple Shaft */}
            <div className="h-14 w-3 bg-gradient-to-r from-[#d8c19e] via-[#f9edd8] to-[#cbb089]" />
            {/* Rose-gold collar */}
            <div className="h-1.5 w-3.5 bg-[#f2ca84]" />
            {/* Rosewood Grip */}
            <div className="h-24 w-4 rounded-b-full bg-gradient-to-r from-[#3c1421] via-[#6e273d] to-[#34111c] border-x border-[#f2ca84]/30 flex flex-col items-center justify-center gap-1.5">
              <span className="h-[1.5px] w-2 bg-[#f2ca84]/70 rounded-full" />
              <span className="h-[1.5px] w-2 bg-[#f2ca84]/70 rounded-full" />
              <span className="h-[1.5px] w-2 bg-[#f2ca84]/70 rounded-full" />
            </div>
          </motion.div>
        </div>
      </div>

      {/* ==================== BALL-IN-HAND CONFIRM PILL ==================== */}
      {ballInHand && (
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4"
        >
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={onConfirmPlacement}
            className="pointer-events-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-300 to-emerald-300 px-6 py-3 text-sm font-bold text-[#0e2022] shadow-[0_8px_28px_rgba(94,234,212,0.4)] cursor-pointer"
          >
            <Check className="h-4 w-4" />
            Lock Cue Ball Spot
          </motion.button>
        </motion.div>
      )}
    </>
  );
};
