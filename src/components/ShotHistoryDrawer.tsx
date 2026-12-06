import React from 'react';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, Circle, History, Sparkles, X } from 'lucide-react';
import { PersistedGameState } from '../game/types';

interface ShotHistoryDrawerProps {
  state: PersistedGameState;
  onClose: () => void;
}

export const ShotHistoryDrawer: React.FC<ShotHistoryDrawerProps> = ({ state, onClose }) => {
  const prizeBalls = state.balls.filter((b) => b.number !== 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-panel flex h-full w-full max-w-[380px] flex-col p-5 overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#f6cb8a]" />
            <h3 className="font-display text-2xl font-bold text-[#fff4e6]">
              Game State &amp; Ball Tracker
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#cbbccf] hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Lifetime Stats */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2">
            <div className="text-sm font-bold text-[#f7d294]">
              {state.lifetimeStats.bestTotalTreatments}
            </div>
            <div className="text-[10px] text-[#c3b3cb]">Best Treatments</div>
          </div>
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2">
            <div className="text-sm font-bold text-[#f7b5ca]">
              {state.lifetimeStats.totalBallsPotted}
            </div>
            <div className="text-[10px] text-[#c3b3cb]">Total Potted</div>
          </div>
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2">
            <div className="text-sm font-bold text-emerald-300">
              {state.lifetimeStats.bestCutAngleDeg}°
            </div>
            <div className="text-[10px] text-[#c3b3cb]">Best Cut</div>
          </div>
        </div>

        {/* 10 Treatment Balls (+1 Each) */}
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f3ca8c]">
            <Sparkles className="h-3.5 w-3.5" />
            10 Glow Balls (+1 Treatment Each)
          </div>
          <div className="mt-2 space-y-1.5">
            {prizeBalls.map((ball) => (
              <div
                key={ball.id}
                className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                  ball.potted
                    ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-100'
                    : 'border-white/10 bg-white/[0.03] text-[#efe3f0]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-[#1b1224] shadow-sm"
                    style={{ backgroundColor: ball.color }}
                  >
                    {ball.number}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{ball.name}</div>
                    <div className="text-[10px] text-[#c2b2ca]">
                      Pocket ease: {Math.round((1 - ball.difficulty * 0.55) * 100)}%
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-bold text-[#f8d79e]">+{ball.treatmentBonus}</span>
                  {ball.potted ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-white/25" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Shot-by-shot Log */}
        <div className="mt-5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f7b5ca]">
            <Award className="h-3.5 w-3.5" />
            Shot Log ({state.shotHistory.length}/{state.maxShots})
          </div>

          {state.shotHistory.length === 0 ? (
            <p className="mt-2 text-xs text-[#b8a9c2]">
              No shots taken yet — aim on the velvet table and strike your first ball!
            </p>
          ) : (
            <div className="mt-2 space-y-2">
              {[...state.shotHistory].reverse().map((shot) => (
                <div
                  key={shot.shotNumber}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#fff4e6]">Shot #{shot.shotNumber}</span>
                    <span
                      className={`font-bold ${
                        shot.treatmentsEarned > 0 ? 'text-emerald-300' : 'text-[#b7a5bf]'
                      }`}
                    >
                      {shot.treatmentsEarned > 0
                        ? `+${shot.treatmentsEarned} Treatment${shot.treatmentsEarned === 1 ? '' : 's'}`
                        : 'No pot'}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-[#c7b7cf]">
                    {shot.cutAngleDeg !== null && <span>{shot.cutAngleDeg}° cut</span>}
                    <span>· {shot.predictedChancePct}% odds</span>
                    <span>· {shot.powerPct}% power</span>
                    {shot.luckyPawUsed && <span className="text-amber-300">· Lucky Paw</span>}
                    {shot.highStakes && <span className="text-rose-300">· Bold +2</span>}
                  </div>
                  {shot.bonusNotes.length > 0 && (
                    <div className="mt-1 text-[10px] text-[#f7d598]">
                      {shot.bonusNotes.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
