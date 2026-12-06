import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Cat,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { getUnlockedTier } from '../game/config';
import { generateVoucherUrl, VoucherPayload } from '../game/voucher';

interface InteractiveVoucherPassProps {
  voucher: VoucherPayload;
  autoFireConfetti?: boolean;
  showOpenStandaloneButton?: boolean;
  onOpenVoucherUrl?: (url: string) => void;
  footerActions?: React.ReactNode;
}

export const InteractiveVoucherPass: React.FC<InteractiveVoucherPassProps> = ({
  voucher,
  autoFireConfetti = true,
  showOpenStandaloneButton = false,
  onOpenVoucherUrl,
  footerActions,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [displayCount, setDisplayCount] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const tier = getUnlockedTier(voucher.totalTreatments);
  const voucherUrl = generateVoucherUrl(voucher);

  // Smooth spring-driven 3D pointer/touch tilt
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 190, damping: 20, mass: 0.6 });
  const springY = useSpring(rawY, { stiffness: 190, damping: 20, mass: 0.6 });

  const tiltX = useTransform(springY, [-0.5, 0.5], [12, -12]);
  const tiltY = useTransform(springX, [-0.5, 0.5], [-14, 14]);
  const glareX = useTransform(springX, [-0.5, 0.5], [15, 85]);
  const glareY = useTransform(springY, [-0.5, 0.5], [15, 85]);
  const glareBg = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 244, 224, 0.34), rgba(246, 182, 206, 0.14) 36%, transparent 70%)`;

  // Animated count-up for the Botox Visits number
  useEffect(() => {
    const controls = animate(0, voucher.totalTreatments, {
      duration: 1.15,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayCount(Math.round(latest)),
    });
    return () => controls.stop();
  }, [voucher.totalTreatments]);

  useEffect(() => {
    if (!autoFireConfetti) return;
    const colors = ['#f7d294', '#f6b1c8', '#fff4e0', '#86e5d4', '#d8a6f5'];
    const timer = window.setTimeout(() => {
      confetti({
        particleCount: 44,
        angle: 62,
        spread: 60,
        origin: { x: 0.08, y: 0.82 },
        colors,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 44,
        angle: 118,
        spread: 60,
        origin: { x: 0.92, y: 0.82 },
        colors,
        disableForReducedMotion: true,
      });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [autoFireConfetti]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(Math.max(-0.5, Math.min(0.5, nx)));
    rawY.set(Math.max(-0.5, Math.min(0.5, ny)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(voucherUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Forever Smooth — ${voucher.totalTreatments} Botox Visits`,
          text: `${voucher.to}'s Birthday Botox Voucher`,
          url: voucherUrl,
        });
        return;
      } catch {
        // user cancelled
      }
    }
    handleCopyUrl();
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-[420px] flex-col items-center gap-3.5">
      {/* Interactive 3D Metallic Foil Pass Container */}
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="perspective-1200 w-full cursor-pointer select-none"
      >
        <motion.div
          style={{ rotateX: tiltX, rotateY: tiltY }}
          initial={{ opacity: 0, scale: 0.9, y: 22 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20 }}
          className="preserve-3d relative w-full"
        >
          {/* iOS-Proof 3D Flip (swaps cleanly at 90° edge-on so faces NEVER bleed through on Safari!) */}
          <div onClick={() => setFlipped((f) => !f)} className="relative w-full">
            <AnimatePresence mode="wait" initial={false}>
              {!flipped ? (
                /* ==================== FRONT FACE: MINIMAL LUXURY FOIL PASS ==================== */
                <motion.div
                  key="front"
                  initial={{ rotateY: -90, opacity: 0.4 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={{ rotateY: 90, opacity: 0.4 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="foil-card-surface relative min-h-[295px] sm:min-h-[310px] w-full overflow-hidden rounded-[26px] p-5 sm:p-6 flex flex-col justify-between"
                >
                  <motion.div
                    style={{ background: glareBg }}
                    className="pointer-events-none absolute inset-0 z-10 rounded-[26px]"
                  />
                  <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full border border-[#f5cd85]/20" />

                  {/* Top Row: Emblem + Tier Badge + Code */}
                  <div className="relative z-20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#f6d393]/30 to-[#f4a8c1]/25 border border-[#f7cf92]/45">
                        <Cat className="h-4 w-4 text-[#fae2b4]" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f5cd8b]">
                        {tier.badge}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] font-semibold tracking-widest text-[#d9c7e0]">
                      {voucher.code}
                    </span>
                  </div>

                  {/* Centerpiece: Creative Title + Big Foil Visits Counter */}
                  <div className="relative z-20 my-1 text-center">
                    <h2 className="font-display text-3xl sm:text-4xl font-bold gold-text leading-none">
                      Forever Smooth
                    </h2>
                    <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-[#f4c6d6]">
                      Botox Gift Voucher
                    </p>

                    <div className="mx-auto mt-3.5 inline-flex items-center gap-3.5 rounded-2xl border border-[#f5cf90]/45 bg-black/35 px-5 py-2.5">
                      <span className="font-display text-5xl font-bold leading-none gold-text">
                        {displayCount}
                      </span>
                      <div className="text-left">
                        <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#fae3b6]">
                          Botox Visits
                        </div>
                        <div className="text-[10px] text-[#cbbbd4]">
                          {voucher.baseTreatments} base + {voucher.bonusTreatments} potted
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Row: Holder Name + Flip */}
                  <div className="relative z-20">
                    <div className="foil-strip mb-2.5 h-[1.5px] w-full rounded-full opacity-70" />
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xl sm:text-2xl font-bold text-[#fff5e8]">
                        {voucher.to}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#f4bfd0]">
                        <RefreshCw className="h-3 w-3" />
                        Flip
                      </span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* ==================== BACK FACE: SHORT NOTE & SCORECARD ==================== */
                <motion.div
                  key="back"
                  initial={{ rotateY: 90, opacity: 0.4 }}
                  animate={{ rotateY: 0, opacity: 1 }}
                  exit={{ rotateY: -90, opacity: 0.4 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="foil-card-surface relative min-h-[295px] sm:min-h-[310px] w-full overflow-hidden rounded-[26px] p-5 sm:p-6 flex flex-col justify-between"
                >
                  <motion.div
                    style={{ background: glareBg }}
                    className="pointer-events-none absolute inset-0 z-10 rounded-[26px]"
                  />

                  <div className="relative z-20">
                    <div className="foil-strip h-6 w-full rounded-lg flex items-center justify-between px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-[#1c1024]">
                      <span>Birthday Pass</span>
                      <span>{voucher.issuedAt}</span>
                    </div>

                    <p className="mt-5 text-sm leading-relaxed text-[#f3e6f2] italic text-center px-2">
                      &ldquo;{voucher.msg}&rdquo;
                    </p>
                  </div>

                  <div className="relative z-20 mt-4">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-black/35 border border-white/10 py-2">
                        <div className="text-sm font-bold text-[#f7d49a]">{voucher.potted}</div>
                        <div className="text-[9px] text-[#c7b6cf]">Potted</div>
                      </div>
                      <div className="rounded-xl bg-black/35 border border-white/10 py-2">
                        <div className="text-sm font-bold text-[#f7b6cb]">{voucher.bestCut}°</div>
                        <div className="text-[9px] text-[#c7b6cf]">Best Cut</div>
                      </div>
                      <div className="rounded-xl bg-black/35 border border-white/10 py-2">
                        <div className="text-sm font-bold text-amber-200">{voucher.shots}/6</div>
                        <div className="text-[9px] text-[#c7b6cf]">Shots</div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-[#cbbccf]">
                      <span>
                        With love, <strong className="text-[#fae2b4]">{voucher.from}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#f4bfd0]">
                        <RefreshCw className="h-3 w-3" />
                        Flip
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* Sleek Compact Voucher URL + Actions Dock */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14 }}
        className="no-print flex w-full flex-col gap-2"
      >
        <div className="glass-panel flex items-center gap-1.5 rounded-2xl p-1.5">
          <input
            type="text"
            readOnly
            value={voucherUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 rounded-xl bg-black/35 px-2.5 py-2 font-mono text-[10px] text-[#e9d9cd] outline-none"
            aria-label="Voucher URL"
          />

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1 rounded-xl bg-[#f5c985]/20 border border-[#f5c985]/45 px-3 py-2 text-xs font-bold text-[#fae0ad] hover:bg-[#f5c985]/30 transition cursor-pointer shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center justify-center rounded-xl bg-white/10 border border-white/15 p-2 text-white hover:bg-white/20 transition cursor-pointer shrink-0"
            title="Share link"
          >
            <Share2 className="h-3.5 w-3.5" />
          </motion.button>

          {showOpenStandaloneButton && onOpenVoucherUrl && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => onOpenVoucherUrl(voucherUrl)}
              className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#f2a8be] to-[#ecc482] px-3 py-2 text-xs font-bold text-[#1c1124] hover:brightness-105 transition cursor-pointer shrink-0"
              title="Open Voucher Link"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </motion.button>
          )}
        </div>

        {footerActions && (
          <div className="flex items-center justify-center gap-2">{footerActions}</div>
        )}
      </motion.div>
    </div>
  );
};
