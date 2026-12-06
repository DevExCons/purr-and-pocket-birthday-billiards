import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Gift, X } from 'lucide-react';
import { MIN_BASE_TREATMENTS } from '../game/config';
import { buildShareableUrl } from '../game/storage';
import { GiftConfig } from '../game/types';

interface CustomizeModalProps {
  config: GiftConfig;
  onSave: (next: GiftConfig) => void;
  onClose: () => void;
}

export const CustomizeModal: React.FC<CustomizeModalProps> = ({ config, onSave, onClose }) => {
  const [draft, setDraft] = useState<GiftConfig>(config);
  const [copied, setCopied] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      baseTreatments: Math.max(MIN_BASE_TREATMENTS, draft.baseTreatments),
    });
    onClose();
  };

  const handleCopyShareLink = async () => {
    const clean = {
      ...draft,
      baseTreatments: Math.max(MIN_BASE_TREATMENTS, draft.baseTreatments),
    };
    onSave(clean);
    const url = buildShareableUrl(clean);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#08050d]/75 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="glass-panel relative w-full max-w-[480px] rounded-3xl p-6"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl p-2 text-[#cbbccf] hover:bg-white/10 hover:text-white transition cursor-pointer"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#f7c894]">
          <Gift className="h-4 w-4 text-[#f7b2c7]" />
          Personalize Her Birthday Gift
        </div>
        <h3 className="mt-1 font-display text-3xl font-bold text-[#fff5e8]">
          Customize &amp; Share Link
        </h3>
        <p className="mt-1 text-xs text-[#cbbccf]">
          Set her name, guaranteed base visits (min. 4 — a full year), and birthday note — then copy the link for Vercel!
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-left">
              <span className="text-[11px] font-medium text-[#dfd0e3]">Her Name</span>
              <input
                type="text"
                value={draft.recipientName}
                onChange={(e) => setDraft({ ...draft, recipientName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none focus:border-[#f5c88a]"
                maxLength={40}
                required
              />
            </label>

            <label className="block text-left">
              <span className="text-[11px] font-medium text-[#dfd0e3]">From (Your Name)</span>
              <input
                type="text"
                value={draft.senderName}
                onChange={(e) => setDraft({ ...draft, senderName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none focus:border-[#f5c88a]"
                maxLength={40}
                required
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-left">
              <span className="text-[11px] font-medium text-[#dfd0e3]">Cat Name</span>
              <input
                type="text"
                value={draft.catName}
                onChange={(e) => setDraft({ ...draft, catName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none focus:border-[#f5c88a]"
                maxLength={24}
                required
              />
            </label>

            <label className="block text-left">
              <span className="text-[11px] font-medium text-[#dfd0e3]">
                Guaranteed Base Visits (min 4)
              </span>
              <input
                type="number"
                min={MIN_BASE_TREATMENTS}
                max={50}
                step={1}
                value={draft.baseTreatments}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    baseTreatments: Math.max(
                      MIN_BASE_TREATMENTS,
                      Number(e.target.value) || MIN_BASE_TREATMENTS
                    ),
                  })
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-sm text-white outline-none focus:border-[#f5c88a]"
              />
            </label>
          </div>

          <label className="block text-left">
            <span className="text-[11px] font-medium text-[#dfd0e3]">
              Birthday Love Note (on Voucher Card)
            </span>
            <textarea
              rows={3}
              value={draft.birthdayMessage}
              onChange={(e) => setDraft({ ...draft, birthdayMessage: e.target.value })}
              maxLength={320}
              className="mt-1 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs leading-relaxed text-white outline-none focus:border-[#f5c88a]"
            />
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#f5c88a]/35 bg-[#f5c88a]/12 px-4 py-2 text-xs font-semibold text-[#fae0ad] hover:bg-[#f5c88a]/22 transition cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Personalized Link Copied!' : 'Copy Share Link'}
            </button>

            <button
              type="submit"
              className="gold-shimmer rounded-xl px-5 py-2 text-xs font-bold text-[#1c1124] cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
