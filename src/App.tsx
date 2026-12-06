import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence } from 'framer-motion';
import { CelebrationModal } from './components/CelebrationModal';
import { CustomizeModal } from './components/CustomizeModal';
import { HudOverlay } from './components/HudOverlay';
import { MobilePoolControls } from './components/MobilePoolControls';
import { ShotHistoryDrawer } from './components/ShotHistoryDrawer';
import { VoucherPage } from './components/VoucherPage';
import { WelcomeModal } from './components/WelcomeModal';
import { CAT_DIALOGUE, MIN_BASE_TREATMENTS, pickRandom } from './game/config';
import {
  areBallsMoving,
  computeAimPreview,
  createShotTracker,
  findSafeCueSpot,
  ShotRuntimeTracker,
  stepBilliardPhysics,
} from './game/physics';
import { soundEngine } from './game/sound';
import {
  createFreshGameState,
  loadPersistedState,
  savePersistedState,
} from './game/storage';
import {
  BallState,
  CameraMode,
  GiftConfig,
  PersistedGameState,
  ShotRecord,
} from './game/types';
import { parseVoucherFromUrl, VoucherPayload } from './game/voucher';
import { BilliardScene } from './scene/BilliardScene';

const CAMERA_CYCLE: CameraMode[] = ['lounge', 'overhead', 'dramatic'];

export function App() {
  const [activeVoucher, setActiveVoucher] = useState<VoucherPayload | null>(() =>
    parseVoucherFromUrl()
  );

  useEffect(() => {
    const handlePop = () => setActiveVoucher(parseVoucherFromUrl());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  if (activeVoucher) {
    return (
      <VoucherPage
        voucher={activeVoucher}
        onPlayGame={() => {
          const cleanUrl = window.location.origin + window.location.pathname;
          window.history.pushState({}, '', cleanUrl);
          setActiveVoucher(null);
        }}
      />
    );
  }

  return (
    <GameView
      onOpenVoucherUrl={(url) => {
        window.history.pushState({}, '', url);
        setActiveVoucher(parseVoucherFromUrl());
      }}
    />
  );
}

function GameView({ onOpenVoucherUrl }: { onOpenVoucherUrl: (url: string) => void }) {
  const [gameState, setGameState] = useState<PersistedGameState>(() => loadPersistedState());
  const [pullPowerPct, setPullPowerPct] = useState<number>(0);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [catMessage, setCatMessage] = useState<string>(() =>
    CAT_DIALOGUE.welcome(loadPersistedState().giftConfig.catName)
  );
  const [toast, setToast] = useState<{
    title: string;
    subtitle: string;
    tone: 'gold' | 'rose' | 'teal';
  } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BilliardScene | null>(null);

  const liveBallsRef = useRef<BallState[]>(gameState.balls.map((b) => ({ ...b })));
  const stateRef = useRef<PersistedGameState>(gameState);
  const isMovingRef = useRef<boolean>(false);
  const shotTrackerRef = useRef<ShotRuntimeTracker | null>(null);
  const lastShotMetaRef = useRef<{
    aimAngleDeg: number;
    predictedChancePct: number;
    powerPct: number;
    luckyPawUsed: boolean;
    highStakes: boolean;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  stateRef.current = gameState;

  const showToast = useCallback(
    (title: string, subtitle: string, tone: 'gold' | 'rose' | 'teal' = 'gold', durationMs = 2400) => {
      setToast({ title, subtitle, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => setToast(null), durationMs);
    },
    []
  );

  useEffect(() => {
    soundEngine.setMuted(gameState.muted);
    savePersistedState(gameState);
  }, [gameState]);

  const aimPreview = useMemo(
    () =>
      computeAimPreview(
        gameState.balls,
        gameState.aimAngle,
        gameState.stakesMode,
        gameState.luckyPawActive
      ),
    [gameState.balls, gameState.aimAngle, gameState.stakesMode, gameState.luckyPawActive]
  );

  const lastTargetRef = useRef<string | null>(null);
  useEffect(() => {
    if (isMoving || gameState.phase !== 'playing' || gameState.ballInHand) return;
    if (aimPreview.targetBallId && aimPreview.targetBallId !== lastTargetRef.current) {
      lastTargetRef.current = aimPreview.targetBallId;
      if (aimPreview.hitChancePct >= 76) {
        setCatMessage(pickRandom(CAT_DIALOGUE.aimingHigh));
      } else if (aimPreview.hitChancePct >= 46) {
        setCatMessage(pickRandom(CAT_DIALOGUE.aimingMedium));
      } else {
        setCatMessage(pickRandom(CAT_DIALOGUE.aimingHard));
      }
    }
  }, [aimPreview.targetBallId, aimPreview.hitChancePct, isMoving, gameState.phase, gameState.ballInHand]);

  const finalizeShot = useCallback(() => {
    const tracker = shotTrackerRef.current;
    const meta = lastShotMetaRef.current;
    const curState = stateRef.current;
    if (!tracker || !meta) return;

    const ballsCopy = liveBallsRef.current.map((b) => ({
      ...b,
      vx: 0,
      vz: 0,
    }));

    let ballInHand = false;
    if (tracker.scratched) {
      const cue = ballsCopy.find((b) => b.number === 0);
      if (cue) {
        const spot = findSafeCueSpot(ballsCopy);
        cue.potted = false;
        cue.dropProgress = 0;
        cue.x = spot.x;
        cue.z = spot.z;
        ballInHand = true;
      }
    }

    const pottedCount = tracker.pottedDuringShot.length;
    const bonusNotes: string[] = [];
    let bonusEarnedThisShot = 0;

    let nextStreak = curState.streak;
    let nextCharge = curState.purrCharge;

    const anyBank = tracker.pottedDuringShot.some((p) => p.bankShot);
    const sharpCut =
      !tracker.scratched &&
      pottedCount > 0 &&
      tracker.firstHitCutAngleDeg !== null &&
      tracker.firstHitCutAngleDeg >= 30;
    const comboPot = !tracker.scratched && pottedCount >= 2;
    const wonJackpot = !tracker.scratched && tracker.pottedDuringShot.some((p) => p.ball.crown);

    const shotsSpent = tracker.scratched ? 2 : 1;
    const nextShotsTaken = Math.min(curState.maxShots, curState.shotsTaken + shotsSpent);
    const remainingBalls = ballsCopy.filter((b) => !b.potted && b.number !== 0).length;
    const roundComplete = nextShotsTaken >= curState.maxShots || remainingBalls === 0;

    if (tracker.scratched) {
      // White ball pocketed = foul: -1 extra chance and no bonus on this shot
      nextStreak = 0;
      bonusNotes.push('White Ball Foul (-1 Chance)');
      sceneRef.current?.setCatMood('oops', 2.2);
      setCatMessage(pickRandom(CAT_DIALOGUE.scratch));
      showToast(
        'White Ball Foul · -1 Chance',
        roundComplete
          ? 'Extra shot lost — round complete!'
          : 'Extra shot lost! Drag to place the white ball.',
        'rose',
        2600
      );
    } else if (pottedCount > 0) {
      nextStreak += 1;
      // +1 per ball potted — completely spoiler-free until the grand reveal!
      bonusEarnedThisShot = pottedCount;

      if (anyBank) bonusNotes.push('Bank Shot Magic!');
      if (sharpCut) bonusNotes.push(`Sharp ${tracker.firstHitCutAngleDeg}° Cut!`);
      if (comboPot) bonusNotes.push(`Double Pot (+${pottedCount}!)`);

      nextCharge = Math.min(2, nextCharge + 1);
      sceneRef.current?.setCatMood(wonJackpot || comboPot ? 'ecstatic' : 'happy', 3.2);
      setCatMessage(
        wonJackpot
          ? pickRandom(CAT_DIALOGUE.potJackpot)
          : anyBank
            ? pickRandom(CAT_DIALOGUE.potBank)
            : pickRandom(CAT_DIALOGUE.potNormal)
      );

      showToast(
        wonJackpot
          ? `CROWN BALL! +${bonusEarnedThisShot} Secret Bonus`
          : `+${bonusEarnedThisShot} Mystery Gift Bonus!`,
        bonusNotes.length > 0
          ? bonusNotes.join(' · ')
          : tracker.pottedDuringShot.map((p) => `#${p.ball.number} ${p.ball.name}`).join(', '),
        wonJackpot ? 'gold' : 'rose',
        2600
      );
    } else {
      nextStreak = 0;
      sceneRef.current?.setCatMood('oops', 2.0);
      setCatMessage(pickRandom(CAT_DIALOGUE.miss));
    }

    const shotRecord: ShotRecord = {
      shotNumber: nextShotsTaken,
      aimAngleDeg: Math.round(meta.aimAngleDeg),
      cutAngleDeg: tracker.firstHitCutAngleDeg,
      predictedChancePct: meta.predictedChancePct,
      powerPct: meta.powerPct,
      pottedBalls: tracker.scratched
        ? []
        : tracker.pottedDuringShot.map((p) => ({
            id: p.ball.id,
            number: p.ball.number,
            name: p.ball.name,
            bonus: 1,
          })),
      bankShot: !tracker.scratched && anyBank,
      sharpCut,
      comboPot,
      luckyPawUsed: meta.luckyPawUsed,
      highStakes: meta.highStakes,
      scratch: tracker.scratched,
      streakAfter: nextStreak,
      treatmentsEarned: bonusEarnedThisShot,
      bonusNotes,
      timestamp: Date.now(),
    };

    const nextBonusTotal = curState.bonusTreatments + bonusEarnedThisShot;
    const baseTreatments = Math.max(MIN_BASE_TREATMENTS, curState.giftConfig.baseTreatments);
    const nextTotalVisits = baseTreatments + nextBonusTotal;

    const nextLifetime = {
      gamesPlayed: curState.lifetimeStats.gamesPlayed + (roundComplete ? 1 : 0),
      bestTotalTreatments: Math.max(curState.lifetimeStats.bestTotalTreatments, nextTotalVisits),
      totalBallsPotted: curState.lifetimeStats.totalBallsPotted + (tracker.scratched ? 0 : pottedCount),
      bestCutAngleDeg: Math.max(
        curState.lifetimeStats.bestCutAngleDeg,
        !tracker.scratched && pottedCount > 0 ? (tracker.firstHitCutAngleDeg ?? 0) : 0
      ),
      bankShotsMade: curState.lifetimeStats.bankShotsMade + (!tracker.scratched && anyBank ? 1 : 0),
    };

    liveBallsRef.current = ballsCopy;
    shotTrackerRef.current = null;
    lastShotMetaRef.current = null;
    isMovingRef.current = false;
    setIsMoving(false);

    if (roundComplete) {
      soundEngine.playCelebrationFanfare();
      sceneRef.current?.setCatMood('ecstatic', 5);
    }

    setGameState((prev) => ({
      ...prev,
      phase: roundComplete ? 'celebration' : prev.phase,
      shotsTaken: nextShotsTaken,
      balls: ballsCopy,
      bonusTreatments: nextBonusTotal,
      streak: nextStreak,
      purrCharge: nextCharge,
      luckyPawActive: false,
      autoNudgeUsed: true,
      ballInHand: roundComplete ? false : ballInHand,
      // Zero auto-aim: keep the player's current cue angle!
      aimAngle: prev.aimAngle,
      shotHistory: [...prev.shotHistory, shotRecord],
      lifetimeStats: nextLifetime,
    }));
  }, [showToast]);

  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container) return;

    const scene = new BilliardScene(container, {
      onAimAngleChange: (angle) => {
        if (isMovingRef.current) return;
        setGameState((prev) => ({ ...prev, aimAngle: angle }));
      },
      onPlaceCueBall: (x, z, confirm) => {
        if (isMovingRef.current) return;
        const safe = findSafeCueSpot(liveBallsRef.current, { x, z });
        const nextBalls = liveBallsRef.current.map((b) =>
          b.number === 0 ? { ...b, x: safe.x, z: safe.z, potted: false, vx: 0, vz: 0 } : b
        );
        liveBallsRef.current = nextBalls;
        setGameState((prev) => ({
          ...prev,
          balls: nextBalls,
          ballInHand: confirm ? false : prev.ballInHand,
        }));
      },
      onBallHover: () => {},
    });

    sceneRef.current = scene;
    scene.setCameraMode(stateRef.current.cameraMode);
    scene.syncBalls(liveBallsRef.current);

    scene.startLoop((dt) => {
      const curState = stateRef.current;

      if (isMovingRef.current && shotTrackerRef.current) {
        const events = stepBilliardPhysics(liveBallsRef.current, dt, shotTrackerRef.current, {
          stakesMode: curState.stakesMode,
          luckyPawActive: curState.luckyPawActive,
          canAutoNudge: false,
        });

        if (events.ballHit > 0.08) {
          soundEngine.playBallClack(events.ballHit);
        }
        if (events.cushionHit > 0.08) {
          soundEngine.playCushionThud(events.cushionHit);
        }
        if (events.scratchedNow) {
          soundEngine.playScratchDrop();
        }
        for (const p of events.pottedBalls) {
          soundEngine.playPocketDrop(Boolean(p.ball.crown));
          scene.spawnPocketSparkles(p.pocket.x, p.pocket.z, Boolean(p.ball.crown));
          scene.setCatMood(p.ball.crown ? 'ecstatic' : 'happy', 2.4);
          confetti({
            particleCount: p.ball.crown ? 55 : 22,
            spread: p.ball.crown ? 72 : 48,
            origin: { x: 0.5, y: 0.45 },
            colors: ['#f7d294', '#f6b1c8', '#fff4e0', '#86e5d4'],
            disableForReducedMotion: true,
          });
        }
        soundEngine.updateRollingSound(events.totalRollingSpeed);
        if (events.autoNudgedBall) {
          soundEngine.playCatPurrMeow();
          scene.setCatMood('paw', 2.6);
          setCatMessage(pickRandom(CAT_DIALOGUE.autoNudge));
        }

        scene.syncBalls(liveBallsRef.current);

        const anyDropping = liveBallsRef.current.some(
          (b) => b.potted && (b.dropProgress ?? 1) < 0.98
        );
        if (!areBallsMoving(liveBallsRef.current) && !anyDropping) {
          soundEngine.updateRollingSound(0);
          finalizeShot();
        }
      }
    });

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [finalizeShot]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (!isMoving) {
      liveBallsRef.current = gameState.balls.map((b) => ({ ...b }));
      scene.syncBalls(liveBallsRef.current);
    }
    scene.setCameraMode(gameState.cameraMode);
    scene.updateAimDisplay(aimPreview, {
      visible: gameState.phase === 'playing' && !isMoving && gameState.shotsTaken < gameState.maxShots,
      powerPct: pullPowerPct,
      ballInHand: gameState.ballInHand,
      luckyPawActive: gameState.luckyPawActive,
    });
  }, [gameState, aimPreview, pullPowerPct, isMoving]);

  const handleStrikeWithPower = useCallback((powerPct: number) => {
    const curState = stateRef.current;
    if (
      isMovingRef.current ||
      curState.ballInHand ||
      curState.phase !== 'playing' ||
      curState.shotsTaken >= curState.maxShots
    ) {
      return;
    }

    const cue = liveBallsRef.current.find((b) => b.number === 0);
    if (!cue || cue.potted) return;

    const preview = computeAimPreview(
      liveBallsRef.current,
      curState.aimAngle,
      curState.stakesMode,
      curState.luckyPawActive
    );

    const clampedPct = Math.max(15, Math.min(100, powerPct));
    const power01 = clampedPct / 100;
    const speed = 1.6 + power01 * 5.95;
    cue.vx = Math.cos(curState.aimAngle) * speed;
    cue.vz = Math.sin(curState.aimAngle) * speed;

    shotTrackerRef.current = createShotTracker();
    lastShotMetaRef.current = {
      aimAngleDeg: (curState.aimAngle * 180) / Math.PI,
      predictedChancePct: preview.hitChancePct,
      powerPct: clampedPct,
      luckyPawUsed: curState.luckyPawActive,
      highStakes: curState.stakesMode === 'high-stakes',
    };

    isMovingRef.current = true;
    setIsMoving(true);
    setPullPowerPct(0);
    soundEngine.playCueStrike(power01);
    sceneRef.current?.triggerCueStrike(clampedPct);
    sceneRef.current?.setCatMood('watching', 3.0);
  }, []);

  // Desktop keyboard fallback (arrows to aim, Space for medium-strong strike)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showCustomize || gameState.phase !== 'playing') return;
      if (isMovingRef.current) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setGameState((prev) => ({ ...prev, aimAngle: prev.aimAngle - (e.shiftKey ? 0.06 : 0.014) }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setGameState((prev) => ({ ...prev, aimAngle: prev.aimAngle + (e.shiftKey ? 0.06 : 0.014) }));
      } else if (e.key === ' ' && !gameState.ballInHand) {
        e.preventDefault();
        handleStrikeWithPower(68);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.phase, gameState.ballInHand, showCustomize, handleStrikeWithPower]);

  const handleToggleCamera = () => {
    setGameState((prev) => {
      const idx = CAMERA_CYCLE.indexOf(prev.cameraMode);
      const next = CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length];
      return { ...prev, cameraMode: next };
    });
  };

  const handleActivateLuckyPaw = () => {
    if (isMoving || gameState.luckyPawActive || gameState.purrCharge <= 0) return;
    soundEngine.playCatPurrMeow();
    sceneRef.current?.setCatMood('paw', 2.8);
    setCatMessage(pickRandom(CAT_DIALOGUE.luckyPawOn));
    showToast(
      `${gameState.giftConfig.catName}'s Lucky Paw!`,
      '+10% pocket luck on this shot!',
      'gold',
      2200
    );
    setGameState((prev) => ({
      ...prev,
      purrCharge: Math.max(0, prev.purrCharge - 1),
      luckyPawActive: true,
      luckyPawUsesCount: prev.luckyPawUsesCount + 1,
    }));
  };

  const handleStartReposition = () => {
    if (isMoving || gameState.ballInHand || gameState.repositionsLeft <= 0) return;
    setGameState((prev) => ({
      ...prev,
      ballInHand: true,
      repositionsLeft: prev.repositionsLeft - 1,
    }));
  };

  const handleConfirmPlacement = () => {
    setGameState((prev) => ({
      ...prev,
      ballInHand: false,
    }));
  };

  const handleResetGame = () => {
    isMovingRef.current = false;
    setIsMoving(false);
    setPullPowerPct(0);
    const fresh = createFreshGameState(gameState.lifetimeStats, gameState.giftConfig, true);
    liveBallsRef.current = fresh.balls.map((b) => ({ ...b }));
    setGameState(fresh);
    setCatMessage(CAT_DIALOGUE.welcome(fresh.giftConfig.catName));
    showToast('Fresh 6-Shot Round!', 'Drag to aim, pull down & release the cue!', 'teal', 2200);
  };

  const handleSaveGiftConfig = (nextConfig: GiftConfig) => {
    setGameState((prev) => ({
      ...prev,
      giftConfig: {
        ...nextConfig,
        baseTreatments: Math.max(MIN_BASE_TREATMENTS, nextConfig.baseTreatments),
      },
    }));
    setCatMessage(CAT_DIALOGUE.welcome(nextConfig.catName));
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Full-viewport interactive 3D Three.js Billiard Table */}
      <div ref={canvasContainerRef} className="fixed inset-0 z-10 h-full w-full" />

      {/* Minimal Spoiler-Free Top HUD */}
      <HudOverlay
        state={gameState}
        aimPreview={aimPreview}
        catMessage={catMessage}
        toastMessage={toast}
        isMoving={isMoving}
        onToggleCamera={handleToggleCamera}
        onToggleMute={() => {
          const nextMuted = !gameState.muted;
          soundEngine.setMuted(nextMuted);
          if (!nextMuted) soundEngine.playCueStrike(0.45);
          setGameState((p) => ({ ...p, muted: nextMuted }));
        }}
        onOpenHistory={() => setShowHistory(true)}
        onOpenCustomize={() => setShowCustomize(true)}
        onResetGame={handleResetGame}
      />

      {/* Native 8-Ball Pool Mobile Edge Controls (Left Fine-Aim Wheel + Right Pull-to-Shoot Cue) */}
      {gameState.phase === 'playing' && (
        <MobilePoolControls
          isMoving={isMoving}
          ballInHand={gameState.ballInHand}
          shotsLeft={gameState.maxShots - gameState.shotsTaken}
          pullPowerPct={pullPowerPct}
          luckyCharge={gameState.purrCharge}
          luckyPawActive={gameState.luckyPawActive}
          repositionsLeft={gameState.repositionsLeft}
          onPullPowerChange={setPullPowerPct}
          onStrikeWithPower={handleStrikeWithPower}
          onNudgeAngleRad={(deltaRad) =>
            setGameState((prev) => ({ ...prev, aimAngle: prev.aimAngle + deltaRad }))
          }
          onActivateLuckyPaw={handleActivateLuckyPaw}
          onStartReposition={handleStartReposition}
          onConfirmPlacement={handleConfirmPlacement}
        />
      )}

      {/* Animated Modals (Surprise Botox Voucher ONLY reveals at end of game!) */}
      <AnimatePresence>
        {gameState.phase === 'welcome' && (
          <WelcomeModal
            key="welcome"
            giftConfig={gameState.giftConfig}
            hasInProgressGame={gameState.shotsTaken > 0}
            onStart={() => {
              soundEngine.unlock();
              soundEngine.playCatPurrMeow();
              setGameState((prev) => ({ ...prev, phase: 'playing' }));
            }}
            onCustomize={() => setShowCustomize(true)}
          />
        )}

        {gameState.phase === 'celebration' && (
          <CelebrationModal
            key="celebration"
            state={gameState}
            isPreviewOnly={false}
            onClose={() => {}}
            onPlayAgain={handleResetGame}
            onOpenVoucherUrl={onOpenVoucherUrl}
          />
        )}

        {showCustomize && (
          <CustomizeModal
            key="customize"
            config={gameState.giftConfig}
            onSave={handleSaveGiftConfig}
            onClose={() => setShowCustomize(false)}
          />
        )}

        {showHistory && (
          <ShotHistoryDrawer
            key="history"
            state={gameState}
            onClose={() => setShowHistory(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
