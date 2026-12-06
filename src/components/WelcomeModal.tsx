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
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#09060e]/76 backdrop-blur-lg p-3.5 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 22 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: -14 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="foil-card-surface relative my-auto w-full max-w-[460px] overflow-hidden rounded-[28px] p-5 sm:p-7 text-center"
      >
        <div className="foil-strip absolute inset-x-0 top-0 h-1.5" />

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#f5c88a]/35 bg-[#f5c88a]/12 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f8d7a4]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[#f7b2c8]" />
          Happy Birthday, {giftConfig.recipientName}
        </motion.div>

        <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.05] gold-text">
          Velvet Cue
        </h1>
        <p className="mt-1 font-display italic text-lg sm:text-xl text-[#f3d4df]">
          Your Secret Birthday Billiards Game
        </p>

        <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#ddd0e0] max-w-[380px] mx-auto">
          Take <span className="font-semibold text-[#fff3e4]">{MAX_SHOTS} shots</span> with{' '}
          <span className="font-semibold text-[#f8d49c]">{giftConfig.catName}</span> cheering beside
          the table. Every ball you pocket makes your{' '}
          <span className="font-semibold text-[#f8b7cc]">mystery birthday gift</span> even bigger —
          revealed when you finish!
        </p>

        {/* Clean 3-Step Mobile Billiard How-To */}
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          {[
            {
              icon: <Crosshair className="h-4 w-4 text-[#f7b6ca] mx-auto mb-1" />,
              title: 'Drag to Aim',
              body: 'Touch the table or spin the left wheel',
            },
            {
              icon: <ArrowDown className="h-4 w-4 text-[#f5ce8a] mx-auto mb-1" />,
              title: 'Pull & Release',
              body: 'Pull the right cue down to strike',
            },
            {
              icon: <Gift className="h-4 w-4 text-emerald-300 mx-auto mb-1" />,
              title: 'Secret Gift',
              body: 'Unwraps after your final shot!',
            },
          ].map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14 + idx * 0.06, type: 'spring', stiffness: 240, damping: 22 }}
              className="rounded-2xl border border-white/10 bg-black/25 p-2.5 backdrop-blur-sm"
            >
              {card.icon}
              <div className="text-[11px] font-bold text-[#fff4e6]">{card.title}</div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#c8bacf]">{card.body}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={onStart}
            className="gold-shimmer pulse-ring w-full rounded-2xl px-8 py-3.5 text-sm font-bold text-[#1b1123] shadow-[0_10px_30px_rgba(244,194,158,0.35)] cursor-pointer"
          >
            {hasInProgressGame ? 'Resume Birthday Game' : `Play ${MAX_SHOTS} Shots`}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={onCustomize}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[11px] font-semibold text-[#d7c6dd] hover:bg-white/10 transition cursor-pointer"
          >
            <Gift className="h-3.5 w-3.5 text-[#f7b5c8]" />
            Gift Setup &amp; Personalize Link
          </motion.button>
        </div>

        <p className="mt-3.5 text-[11px] text-[#a798b1]">
          From {giftConfig.senderName} with love
        </p>
      </motion.div>
    </motion.div>
  );
};
