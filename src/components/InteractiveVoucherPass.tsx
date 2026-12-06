import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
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
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Link2,
  Printer,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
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

  // Animated count-up for the Botox Treatments number
  useEffect(() => {
    const controls = animate(0, voucher.totalTreatments, {
      duration: 1.25,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayCount(Math.round(latest)),
    });
    return () => controls.stop();
  }, [voucher.totalTreatments]);

  const fireCelebrationConfetti = () => {
    const colors = ['#f7d294', '#f6b1c8', '#fff4e0', '#86e5d4', '#d8a6f5'];
    confetti({
      particleCount: 48,
      angle: 62,
      spread: 64,
      origin: { x: 0.08, y: 0.82 },
      colors,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 48,
      angle: 118,
      spread: 64,
      origin: { x: 0.92, y: 0.82 },
      colors,
      disableForReducedMotion: true,
    });
  };

  useEffect(() => {
    if (!autoFireConfetti) return;
    const timer = window.setTimeout(fireCelebrationConfetti, 280);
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
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Forever Smooth, Forever Yours — ${voucher.totalTreatments} Botox Treatments`,
          text: `${voucher.to} unlocked ${voucher.totalTreatments} Botox Treatments in Purr & Pocket!`,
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
    <div className="relative z-10 mx-auto flex w-full max-w-[540px] flex-col items-center gap-3.5 sm:gap-4">
      {/* Top Celebration Tag */}
      <motion.div
        initial={{ opacity: 0, y: -12, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="inline-flex items-center gap-2 rounded-full border border-[#f5cd85]/45 bg-[#1a1026]/80 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#fae0ab] backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.4)]"
      >
        <Crown className="h-3.5 w-3.5 text-[#f7b2c7]" />
        Official Birthday Glow Pass
      </motion.div>

      {/* Interactive 3D Metallic Foil Pass Container */}
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="perspective-1200 w-full cursor-pointer select-none"
      >
        <motion.div
          style={{ rotateX: tiltX, rotateY: tiltY }}
          initial={{ opacity: 0, scale: 0.88, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 20 }}
          className="preserve-3d relative w-full"
        >
          {/* Flip Wrapper (Front <-> Back) */}
          <motion.div
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 140, damping: 18 }}
            onClick={() => setFlipped((f) => !f)}
            className="preserve-3d relative w-full min-h-[370px] sm:min-h-[395px]"
          >
            {/* ==================== FRONT FACE: LUXURY 3D FOIL PASS ==================== */}
            <div className="foil-card-surface backface-hidden absolute inset-0 overflow-hidden rounded-[28px] p-5 sm:p-7 flex flex-col justify-between">
              {/* Dynamic Specular Holographic Glare Overlay */}
              <motion.div
                style={{ background: glareBg }}
                className="pointer-events-none absolute inset-0 z-10 rounded-[28px]"
              />

              {/* Subtle Decorative Metallic Filigree Arc */}
              <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border border-[#f5cd85]/20" />
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border border-[#f6b1c8]/15" />

              {/* Top Foil Strip & Verification Seal */}
              <div className="relative z-20 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#f6d393]/30 to-[#f4a8c1]/25 border border-[#f7cf92]/45 shadow-inner">
                    <Cat className="h-5 w-5 text-[#fae2b4]" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#f5cd8b]">
                      Purr &amp; Glow Atelier
                    </div>
                    <div className="text-[11px] text-[#d5c3dc]">{tier.title}</div>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-[10px] font-semibold text-emerald-200">
                  <ShieldCheck className="h-3 w-3" />
                  {voucher.issuedAt}
                </div>
              </div>

              {/* Centerpiece: Creative English Title + Rolling 3D Foil Counter */}
              <div className="relative z-20 my-2 text-center">
                <h2 className="font-display text-3xl sm:text-4xl font-bold gold-text leading-tight">
                  Forever Smooth, Forever Yours
                </h2>
                <p className="mt-0.5 font-display italic text-base sm:text-lg text-[#f5cad8]">
                  Passport to Effortless Radiance — Birthday Botox Voucher
                </p>

                <motion.div
                  whileHover={{ scale: 1.03 }}
                  className="mx-auto mt-3.5 inline-flex items-center gap-4 rounded-2xl border border-[#f5cf90]/45 bg-black/30 px-6 py-3 backdrop-blur-md shadow-[0_0_30px_rgba(245,205,133,0.16)]"
                >
                  <span className="font-display text-5xl sm:text-6xl font-bold leading-none gold-text">
                    {displayCount}
                  </span>
                  <div className="text-left">
                    <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#fae3b6]">
                      Botox Treatments
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#d8c6df]">
                      {voucher.baseTreatments} Guaranteed + {voucher.bonusTreatments} Bonus
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Bottom Embossed Holder Name + Code + Flip Cue */}
              <div className="relative z-20">
                <div className="foil-strip mb-3 h-[2px] w-full rounded-full opacity-75" />
                <div className="flex items-end justify-between gap-2">
                  <div className="text-left">
                    <div className="text-[9px] uppercase tracking-[0.2em] text-[#bfa9c9]">
                      VIP Pass Holder
                    </div>
                    <div className="font-display text-2xl sm:text-3xl font-bold leading-none text-[#fff5e8]">
                      {voucher.to}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-[11px] font-bold tracking-widest text-[#f7d397]">
                      {voucher.code}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#f4bfd0]">
                      <RefreshCw className="h-3 w-3" />
                      Tap card to flip
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ==================== BACK FACE: LOVE NOTE, PERKS & SCORECARD ==================== */}
            <div
              style={{ transform: 'rotateY(180deg)' }}
              className="foil-card-surface backface-hidden absolute inset-0 overflow-hidden rounded-[28px] p-5 sm:p-6 flex flex-col justify-between"
            >
              <motion.div
                style={{ background: glareBg }}
                className="pointer-events-none absolute inset-0 z-10 rounded-[28px]"
              />

              {/* Top Metallic Foil Strip */}
              <div className="relative z-20">
                <div className="foil-strip h-7 w-full rounded-xl flex items-center justify-between px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#1c1024]">
                  <span>Official Redemption Pass</span>
                  <span>{voucher.code}</span>
                </div>

                <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[#f0e3f0] italic text-left">
                  &ldquo;{voucher.msg}&rdquo;
                </p>

                <div className="mt-3 space-y-1.5 text-left">
                  {tier.perks.map((perk) => (
                    <div key={perk} className="flex items-center gap-2 text-xs text-[#f8eaf2]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#f4c983]" />
                      <span>{perk}</span>
                    </div>
                  ))}
                  {voucher.jackpot && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span>CROWN ACHIEVEMENT: Potted the #10 Royal Crown Ball!</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Scorecard + Signature */}
              <div className="relative z-20 mt-3">
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className="rounded-xl bg-black/30 border border-white/10 py-1.5 px-1">
                    <div className="text-sm font-bold text-[#f7d49a]">{voucher.potted}/10</div>
                    <div className="text-[9px] text-[#c7b6cf]">Potted</div>
                  </div>
                  <div className="rounded-xl bg-black/30 border border-white/10 py-1.5 px-1">
                    <div className="text-sm font-bold text-[#f7b6cb]">{voucher.bestCut}°</div>
                    <div className="text-[9px] text-[#c7b6cf]">Best Cut</div>
                  </div>
                  <div className="rounded-xl bg-black/30 border border-white/10 py-1.5 px-1">
                    <div className="text-sm font-bold text-emerald-300">{voucher.banks}</div>
                    <div className="text-[9px] text-[#c7b6cf]">Banks</div>
                  </div>
                  <div className="rounded-xl bg-black/30 border border-white/10 py-1.5 px-1">
                    <div className="text-sm font-bold text-amber-200">{voucher.shots}/10</div>
                    <div className="text-[9px] text-[#c7b6cf]">Shots</div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#cbbccf]">
                  <span>
                    With love, <strong className="text-[#fae2b4]">{voucher.from}</strong> &amp;{' '}
                    {voucher.cat}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-[#f4bfd0]">
                    <RefreshCw className="h-3 w-3" />
                    Tap to flip
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Generated Redeemable Voucher URL Dock */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, type: 'spring', stiffness: 220, damping: 24 }}
        className="no-print glass-panel w-full rounded-2xl p-3"
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#f7d399]">
            <Link2 className="h-3.5 w-3.5 text-[#f7b2c7]" />
            Generated Redeemable Voucher URL
          </span>
          <button
            type="button"
            onClick={fireCelebrationConfetti}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#f8c4d6] hover:text-white transition cursor-pointer"
          >
            <Sparkles className="h-3 w-3" />
            Pop Confetti
          </button>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="text"
            readOnly
            value={voucherUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-[160px] rounded-xl border border-white/12 bg-black/40 px-3 py-2 font-mono text-[11px] text-[#f3e4d6] outline-none"
            aria-label="Generated Voucher URL"
          />

          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#f5c985]/20 border border-[#f5c985]/45 px-3 py-2 text-xs font-bold text-[#fae0ad] hover:bg-[#f5c985]/30 transition cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
              title="Share voucher link"
            >
              <Share2 className="h-3.5 w-3.5" />
            </motion.button>

            {showOpenStandaloneButton && onOpenVoucherUrl && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={() => onOpenVoucherUrl(voucherUrl)}
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#f2a8be] to-[#ecc482] px-3.5 py-2 text-xs font-bold text-[#1c1124] hover:brightness-105 transition cursor-pointer"
                title="Open standalone animated Voucher Pass URL"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Secondary Action Bar */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.24, type: 'spring', stiffness: 220, damping: 24 }}
        className="no-print flex flex-wrap items-center justify-center gap-2"
      >
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-white/15 bg-white/[0.07] px-4 py-2.5 text-xs font-semibold text-[#f4e5f0] hover:bg-white/14 transition cursor-pointer backdrop-blur-md"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#f6b8cc]" />
          {flipped ? 'Show Front Pass' : 'Flip for Love Note & Stats'}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-[#f5cc89]/35 bg-[#f5cc89]/12 px-4 py-2.5 text-xs font-bold text-[#fae0ad] hover:bg-[#f5cc89]/22 transition cursor-pointer backdrop-blur-md"
        >
          <Printer className="h-3.5 w-3.5" />
          Save / Print
        </motion.button>

        {footerActions}
      </motion.div>
    </div>
  );
};
