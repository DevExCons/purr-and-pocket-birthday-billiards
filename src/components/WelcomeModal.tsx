import React from 'react';
import { motion } from 'framer-motion';
import { Cat, Crown, Gift, Sparkles, Target } from 'lucide-react';
import { MAX_SHOTS, MIN_BASE_TREATMENTS } from '../game/config';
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
  const baseCount = Math.max(MIN_BASE_TREATMENTS, giftConfig.baseTreatments);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#09060e]/74 backdrop-blur-lg p-3.5 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 22 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: -14 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="foil-card-surface relative my-auto w-full max-w-[560px] overflow-hidden rounded-3xl p-5 sm:p-8 text-center"
      >
        <div className="foil-strip absolute inset-x-0 top-0 h-1.5" />

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#f5c88a]/35 bg-[#f5c88a]/12 px-3.5 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#f8d7a4]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#f7b2c8]" />
          Happy Birthday, {giftConfig.recipientName}
        </motion.div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.05] gold-text">
          Purr &amp; Pocket
        </h1>
        <p className="mt-1 font-display italic text-lg sm:text-xl text-[#f3d4df]">
          The Birthday Glow Pass Billiards Challenge
        </p>

        <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#ddd0e0] max-w-[445px] mx-auto">
          You already have{' '}
          <span className="font-semibold text-[#f8d49c]">
            {baseCount} Botox Visits guaranteed (a full year!)
          </span>{' '}
          for your birthday! Take{' '}
          <span className="font-semibold text-[#fff3e4]">{MAX_SHOTS} billiard shots</span> with{' '}
          {giftConfig.catName} cheering you on — every ball you pocket adds{' '}
          <span className="font-semibold text-[#f8b7cc]">+1 extra visit</span> to your interactive
          3D Birthday Glow Pass!
        </p>

        {/* 3 Choreographed Feature Cards */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5 text-left">
          {[
            {
              icon: <Target className="h-4 w-4 text-[#f7b6ca] mb-1" />,
              title: `${MAX_SHOTS} Shots · +1 Per Ball`,
              body: 'Real ghost-ball physics, cut degrees & live pocket hit odds.',
            },
            {
              icon: <Cat className="h-4 w-4 text-[#f5ce8a] mb-1" />,
              title: `${giftConfig.catName}'s Lucky Paw`,
              body: 'Shots charge the Purr Meter for +20% magical pocket charm!',
            },
            {
              icon: <Crown className="h-4 w-4 text-emerald-300 mb-1" />,
              title: '3D Glow Pass URL',
              body: 'Unlocks your interactive 3D foil voucher pass & shareable link.',
            },
          ].map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + idx * 0.07, type: 'spring', stiffness: 240, damping: 22 }}
              className="rounded-2xl border border-white/10 bg-black/25 p-3 backdrop-blur-sm"
            >
              {card.icon}
              <div className="text-xs font-bold text-[#fff4e6]">{card.title}</div>
              <p className="mt-1 text-[11px] leading-snug text-[#c8bacf]">{card.body}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={onStart}
            className="gold-shimmer pulse-ring w-full sm:w-auto rounded-2xl px-8 py-3.5 text-sm font-bold text-[#1b1123] shadow-[0_10px_30px_rgba(244,194,158,0.35)] cursor-pointer"
          >
            {hasInProgressGame ? 'Resume My Birthday Game' : `Chalk Cue & Play ${MAX_SHOTS} Shots`}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onCustomize}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-3.5 text-xs font-semibold text-[#eedee9] hover:bg-white/10 transition cursor-pointer"
          >
            <Gift className="h-3.5 w-3.5 text-[#f7b5c8]" />
            Personalize Gift
          </motion.button>
        </div>

        <p className="mt-4 text-[11px] text-[#a798b1]">
          From {giftConfig.senderName} with love · Progress saves automatically
        </p>
      </motion.div>
    </motion.div>
  );
};
