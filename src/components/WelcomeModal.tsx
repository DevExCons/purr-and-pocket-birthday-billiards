import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, Crosshair, Gift, Sparkles } from 'lucide-react';
import { MAX_SHOTS } from '../game/config';
import { GiftConfig } from '../game/types';

interface WelcomeModalProps {
  giftConfig: GiftConfig;
  hasInProgressGame: boolean;
  onStart: () => void;
  onCustomize: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  giftConfig,
  hasInProgressGame,
  onStart,
  onCustomize,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#09060e]/76 backdrop-blur-lg p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: -12 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="foil-card-surface relative my-auto w-full max-w-[380px] overflow-hidden rounded-[28px] p-6 text-center"
      >
        <div className="foil-strip absolute inset-x-0 top-0 h-1.5" />

        <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#f5c88a]/35 bg-[#f5c88a]/12 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f8d7a4]">
          <Sparkles className="h-3 w-3 text-[#f7b2c8]" />
          Birthday Surprise
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight gold-text">
          Happy Birthday, {giftConfig.recipientName}!
        </h1>
        <p className="mt-2 text-xs text-[#dccde0]">
          {MAX_SHOTS} shots · Every ball grows your secret gift
        </p>

        {/* Minimal 3-icon visual cue */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-white/10 bg-black/25 py-2.5 px-1.5">
            <Crosshair className="h-4 w-4 text-[#f7b6ca] mx-auto mb-1" />
            <div className="text-[11px] font-semibold text-[#fff4e6]">Drag Aim</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 py-2.5 px-1.5">
            <ArrowDown className="h-4 w-4 text-[#f5ce8a] mx-auto mb-1" />
            <div className="text-[11px] font-semibold text-[#fff4e6]">Pull Cue</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/25 py-2.5 px-1.5">
            <Gift className="h-4 w-4 text-emerald-300 mx-auto mb-1" />
            <div className="text-[11px] font-semibold text-[#fff4e6]">Win Gift</div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[#cbbad2]">
          White ball in pocket = <span className="font-semibold text-rose-300">-1 shot</span>
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={onStart}
            className="gold-shimmer pulse-ring w-full rounded-2xl px-8 py-3.5 text-sm font-bold text-[#1b1123] shadow-[0_10px_30px_rgba(244,194,158,0.35)] cursor-pointer"
          >
            {hasInProgressGame ? 'Resume' : 'Play'}
          </motion.button>

          <button
            onClick={onCustomize}
            className="w-full rounded-xl py-2 text-[11px] font-medium text-[#bfa9c9] hover:text-white transition cursor-pointer"
          >
            Customize Gift
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
