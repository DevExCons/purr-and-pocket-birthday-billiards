import React from 'react';
import { motion } from 'framer-motion';
import { Gamepad2 } from 'lucide-react';
import { VoucherPayload } from '../game/voucher';
import { VoucherBackdropCanvas } from '../scene/VoucherBackdropCanvas';
import { InteractiveVoucherPass } from './InteractiveVoucherPass';

interface VoucherPageProps {
  voucher: VoucherPayload;
  onPlayGame: () => void;
}

export const VoucherPage: React.FC<VoucherPageProps> = ({ voucher, onPlayGame }) => {
  return (
    <div className="relative h-[100dvh] w-full overflow-y-auto bg-[radial-gradient(circle_at_50%_18%,#2c183c_0%,#110a1a_56%,#07040b_100%)] px-3.5 py-6 sm:py-10 flex items-center justify-center">
      {/* Live 60fps Three.js Rose-Gold Orbiting Halo & Bokeh Backdrop */}
      <VoucherBackdropCanvas />

      <div className="relative z-10 my-auto w-full">
        <InteractiveVoucherPass
          voucher={voucher}
          autoFireConfetti={true}
          showOpenStandaloneButton={false}
          footerActions={
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onPlayGame}
              className="gold-shimmer inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-bold text-[#1c1124] transition cursor-pointer"
            >
              <Gamepad2 className="h-4 w-4" />
              Play Purr &amp; Pocket
            </motion.button>
          }
        />
      </div>
    </div>
  );
};
