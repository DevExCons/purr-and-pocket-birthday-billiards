import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Award, RotateCcw, X } from 'lucide-react';
import { PersistedGameState } from '../game/types';
import { buildVoucherPayload } from '../game/voucher';
import { InteractiveVoucherPass } from './InteractiveVoucherPass';

interface CelebrationModalProps {
  state: PersistedGameState;
  isPreviewOnly: boolean;
  onClose: () => void;
  onPlayAgain: () => void;
  onOpenVoucherUrl: (url: string) => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  state,
  isPreviewOnly,
  onClose,
  onPlayAgain,
  onOpenVoucherUrl,
}) => {
  const voucherPayload = useMemo(() => buildVoucherPayload(state), [state]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07040c]/82 backdrop-blur-xl p-3 sm:p-5 overflow-y-auto"
    >
      {isPreviewOnly && (
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="no-print fixed right-4 top-4 z-50 rounded-full border border-white/15 bg-[#1b1227]/85 p-2.5 text-[#dfd0e4] hover:bg-white/15 hover:text-white transition cursor-pointer backdrop-blur-md"
          aria-label="Close voucher preview"
        >
          <X className="h-5 w-5" />
        </motion.button>
      )}

      <div className="my-auto w-full py-4">
        <InteractiveVoucherPass
          voucher={voucherPayload}
          autoFireConfetti={!isPreviewOnly}
          showOpenStandaloneButton={true}
          onOpenVoucherUrl={onOpenVoucherUrl}
          footerActions={
            isPreviewOnly ? (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onClose}
                className="gold-shimmer inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold text-[#1d1225] transition cursor-pointer"
              >
                <Award className="h-4 w-4" />
                Back to Table ({state.maxShots - state.shotsTaken} left)
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onPlayAgain}
                className="gold-shimmer inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold text-[#1d1225] transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Play Another Round
              </motion.button>
            )
          }
        />
      </div>
    </motion.div>
  );
};
