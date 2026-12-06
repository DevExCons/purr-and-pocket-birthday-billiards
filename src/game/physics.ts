import {
  BALL_RADIUS,
  HALF_LENGTH,
  HALF_WIDTH,
  POCKETS,
} from './config';
import { AimPreview, BallState, Pocket, StakesMode, Vec2 } from './types';

export interface PhysicsEvents {
  ballHit: number; // max impact speed this step
  cushionHit: number; // max cushion speed this step
  pottedBalls: { ball: BallState; pocket: Pocket; cushionBeforePot: boolean }[];
  autoNudgedBall: BallState | null;
}

export interface ShotRuntimeTracker {
  firstHitBallId: string | null;
  firstHitCutAngleDeg: number | null;
  cueCushionBounces: number;
  ballCushionBounces: Record<string, number>;
  pottedDuringShot: { ball: BallState; pocket: Pocket; bankShot: boolean }[];
  scratched: boolean;
  autoNudged: boolean;
}

export function createShotTracker(): ShotRuntimeTracker {
  return {
    firstHitBallId: null,
    firstHitCutAngleDeg: null,
    cueCushionBounces: 0,
    ballCushionBounces: {},
    pottedDuringShot: [],
    scratched: false,
    autoNudged: false,
  };
}

/**
 * Effective pocket capture radius based on prize value (difficulty), stakes mode, and Cat's Lucky Paw.
 * Higher prize amount -> tighter pocket capture precision ("chance to hit the ball in the hole based on the amount").
 */
export function getEffectivePocketRadius(
  pocket: Pocket,
  ball: BallState,
  stakesMode: StakesMode,
  luckyPawActive: boolean
): number {
  if (ball.number === 0) {
    // Cue ball has slightly forgiving scratch prevention unless clearly into pocket
    return pocket.radius * 0.88;
  }
  // Base scale: easy warmup ball ~1.12x generous, Crown Ball ~0.84x tight precision
  let scale = 1.15 - ball.difficulty * 0.36;
  if (stakesMode === 'high-stakes') {
    scale *= 0.86;
  }
  if (luckyPawActive) {
    scale *= 1.24;
  }
  return pocket.radius * scale;
}

/**
 * Checks whether any ball is still moving on the table.
 */
export function areBallsMoving(balls: BallState[]): boolean {
  for (const b of balls) {
    if (b.potted) continue;
    if (Math.hypot(b.vx, b.vz) > 0.015) return true;
  }
  return false;
}

/**
 * Advance billiard rigid-body physics by dt seconds using sub-steps to prevent tunneling.
 */
export function stepBilliardPhysics(
  balls: BallState[],
  dt: number,
  tracker: ShotRuntimeTracker,
  options: {
    stakesMode: StakesMode;
    luckyPawActive: boolean;
    canAutoNudge: boolean;
  }
): PhysicsEvents {
  const events: PhysicsEvents = {
    ballHit: 0,
    cushionHit: 0,
    pottedBalls: [],
    autoNudgedBall: null,
  };

  const clampedDt = Math.min(dt, 0.035);
  const subSteps = 6;
  const subDt = clampedDt / subSteps;

  const minX = -HALF_LENGTH + BALL_RADIUS;
  const maxX = HALF_LENGTH - BALL_RADIUS;
  const minZ = -HALF_WIDTH + BALL_RADIUS;
  const maxZ = HALF_WIDTH - BALL_RADIUS;

  for (let step = 0; step < subSteps; step++) {
    // 1. Move active balls & apply smooth velvet rolling friction
    for (const ball of balls) {
      if (ball.potted) {
        if ((ball.dropProgress ?? 1) < 1) {
          ball.dropProgress = Math.min(1, (ball.dropProgress ?? 0) + subDt * 4.5);
        }
        continue;
      }

      ball.x += ball.vx * subDt;
      ball.z += ball.vz * subDt;

      // Subtle Lucky Paw pocket magnetism when near a pocket lip
      if (ball.number !== 0) {
        for (const pocket of POCKETS) {
          const dx = pocket.x - ball.x;
          const dz = pocket.z - ball.z;
          const dist = Math.hypot(dx, dz);
          const effR = getEffectivePocketRadius(pocket, ball, options.stakesMode, options.luckyPawActive);

          // Gentle gravity funnel right at pocket rim
          if (dist < effR * 1.38 && dist > 0.001) {
            const pullStrength = options.luckyPawActive ? 2.1 : 0.85 * (1.2 - ball.difficulty * 0.5);
            const factor = (1 - dist / (effR * 1.38)) * pullStrength;
            ball.vx += (dx / dist) * factor * subDt;
            ball.vz += (dz / dist) * factor * subDt;
          }
        }
      }

      // Exponential + linear felt rolling drag for authentic stop curve
      const speed = Math.hypot(ball.vx, ball.vz);
      if (speed > 0.0001) {
        const drag = Math.exp(-0.72 * subDt);
        const linearSlow = 0.28 * subDt;
        const nextSpeed = Math.max(0, speed * drag - linearSlow);
        if (nextSpeed < 0.012) {
          ball.vx = 0;
          ball.vz = 0;
        } else {
          const ratio = nextSpeed / speed;
          ball.vx *= ratio;
          ball.vz *= ratio;
        }
      }
    }

    // 2. Pocket capture check BEFORE cushion bounce so balls entering pocket mouths drop cleanly
    for (const ball of balls) {
      if (ball.potted) continue;
      for (const pocket of POCKETS) {
        const dist = Math.hypot(ball.x - pocket.x, ball.z - pocket.z);
        const effR = getEffectivePocketRadius(pocket, ball, options.stakesMode, options.luckyPawActive);

        // Prize-based jaw bounce: high-value balls hit too hard & off-center can rattle out!
        const speed = Math.hypot(ball.vx, ball.vz);
        const jawPenalty = ball.number !== 0 && speed > 4.8 && !options.luckyPawActive ? ball.difficulty * 0.022 : 0;

        if (dist < effR - jawPenalty) {
          ball.potted = true;
          ball.pottedInPocket = pocket.id;
          ball.dropProgress = 0;
          ball.vx = (pocket.x - ball.x) * 2.2;
          ball.vz = (pocket.z - ball.z) * 2.2;

          if (ball.number === 0) {
            tracker.scratched = true;
          } else {
            const bounced = (tracker.ballCushionBounces[ball.id] ?? 0) > 0;
            tracker.pottedDuringShot.push({ ball, pocket, bankShot: bounced });
            events.pottedBalls.push({ ball, pocket, cushionBeforePot: bounced });
          }
          break;
        }
      }
    }

    // 3. Cushion collisions (skipping open pocket mouths)
    for (const ball of balls) {
      if (ball.potted) continue;

      const nearPocketMouth = POCKETS.some(
        (p) => Math.hypot(ball.x - p.x, ball.z - p.z) < p.radius * 1.15
      );

      if (!nearPocketMouth) {
        let hitCushion = false;
        let impactSpeed = 0;
        const restitution = 0.82;

        if (ball.x < minX) {
          ball.x = minX;
          impactSpeed = Math.abs(ball.vx);
          ball.vx = Math.abs(ball.vx) * restitution;
          hitCushion = true;
        } else if (ball.x > maxX) {
          ball.x = maxX;
          impactSpeed = Math.abs(ball.vx);
          ball.vx = -Math.abs(ball.vx) * restitution;
          hitCushion = true;
        }

        if (ball.z < minZ) {
          ball.z = minZ;
          impactSpeed = Math.max(impactSpeed, Math.abs(ball.vz));
          ball.vz = Math.abs(ball.vz) * restitution;
          hitCushion = true;
        } else if (ball.z > maxZ) {
          ball.z = maxZ;
          impactSpeed = Math.max(impactSpeed, Math.abs(ball.vz));
          ball.vz = -Math.abs(ball.vz) * restitution;
          hitCushion = true;
        }

        if (hitCushion && impactSpeed > 0.08) {
          events.cushionHit = Math.max(events.cushionHit, impactSpeed);
          if (ball.number === 0) {
            tracker.cueCushionBounces += 1;
          } else {
            tracker.ballCushionBounces[ball.id] = (tracker.ballCushionBounces[ball.id] ?? 0) + 1;
          }
        }
      } else {
        // Clamp softly to outer rail limit so balls can't escape through pocket lip
        const outerX = HALF_LENGTH + 0.08;
        const outerZ = HALF_WIDTH + 0.08;
        if (Math.abs(ball.x) > outerX) {
          ball.x = Math.sign(ball.x) * outerX;
          ball.vx *= -0.5;
        }
        if (Math.abs(ball.z) > outerZ) {
          ball.z = Math.sign(ball.z) * outerZ;
          ball.vz *= -0.5;
        }
      }
    }

    // 4. Elastic ball-to-ball collisions with true billiard angle logic
    const minDist = BALL_RADIUS * 2;
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (a.potted) continue;

      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (b.potted) continue;

        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist < minDist && dist > 0.00001) {
          const nx = dx / dist;
          const nz = dz / dist;

          // Positional separation
          const overlap = (minDist - dist) * 0.502;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;

          // Relative velocity along line of centers
          const rvx = a.vx - b.vx;
          const rvz = a.vz - b.vz;
          const velAlongNormal = rvx * nx + rvz * nz;

          if (velAlongNormal > 0) {
            // Track exact cut angle on cue ball's first contact using unit collision normal (nx, nz)!
            if (tracker.firstHitBallId === null && (a.number === 0 || b.number === 0)) {
              const cue = a.number === 0 ? a : b;
              const obj = a.number === 0 ? b : a;
              const cueSpeed = Math.hypot(cue.vx, cue.vz);
              if (cueSpeed > 0.05) {
                const dirX = cue.vx / cueSpeed;
                const dirZ = cue.vz / cueSpeed;
                // (nx, nz) points from a -> b; flip sign if cue is b
                const sign = a.number === 0 ? 1 : -1;
                const toObjX = nx * sign;
                const toObjZ = nz * sign;
                const dot = Math.max(-1, Math.min(1, dirX * toObjX + dirZ * toObjZ));
                tracker.firstHitBallId = obj.id;
                tracker.firstHitCutAngleDeg = Math.round((Math.acos(Math.abs(dot)) * 180) / Math.PI);
              }
            }

            const restitution = 0.94;
            const impulse = ((1 + restitution) / 2) * velAlongNormal;
            a.vx -= impulse * nx;
            a.vz -= impulse * nz;
            b.vx += impulse * nx;
            b.vz += impulse * nz;

            events.ballHit = Math.max(events.ballHit, velAlongNormal);
          }
        }
      }
    }
  }

  // 5. Cute Cat Auto-Nudge: once per game, if everything is nearly stopped and a prize ball is hanging right on a pocket lip!
  if (options.canAutoNudge && !tracker.autoNudged && !areBallsMoving(balls)) {
    for (const ball of balls) {
      if (ball.potted || ball.number === 0) continue;
      for (const pocket of POCKETS) {
        const dist = Math.hypot(ball.x - pocket.x, ball.z - pocket.z);
        if (dist < pocket.radius * 1.75) {
          // Mochi gently taps it in!
          const dx = pocket.x - ball.x;
          const dz = pocket.z - ball.z;
          const len = Math.max(0.001, Math.hypot(dx, dz));
          ball.vx = (dx / len) * 1.15;
          ball.vz = (dz / len) * 1.15;
          tracker.autoNudged = true;
          events.autoNudgedBall = ball;
          break;
        }
      }
      if (events.autoNudgedBall) break;
    }
  }

  return events;
}

/**
 * Raycast a circle of radius R from (ox, oz) along unit (dx, dz) against inner table cushions.
 */
function raycastToCushion(
  ox: number,
  oz: number,
  dx: number,
  dz: number
): { t: number; point: Vec2; normal: Vec2 } {
  const minX = -HALF_LENGTH + BALL_RADIUS;
  const maxX = HALF_LENGTH - BALL_RADIUS;
  const minZ = -HALF_WIDTH + BALL_RADIUS;
  const maxZ = HALF_WIDTH - BALL_RADIUS;

  let bestT = 100;
  let normal: Vec2 = { x: 0, z: 0 };

  if (dx < -1e-6) {
    const t = (minX - ox) / dx;
    if (t > 0.001 && t < bestT) {
      bestT = t;
      normal = { x: 1, z: 0 };
    }
  } else if (dx > 1e-6) {
    const t = (maxX - ox) / dx;
    if (t > 0.001 && t < bestT) {
      bestT = t;
      normal = { x: -1, z: 0 };
    }
  }

  if (dz < -1e-6) {
    const t = (minZ - oz) / dz;
    if (t > 0.001 && t < bestT) {
      bestT = t;
      normal = { x: 0, z: 1 };
    }
  } else if (dz > 1e-6) {
    const t = (maxZ - oz) / dz;
    if (t > 0.001 && t < bestT) {
      bestT = t;
      normal = { x: 0, z: -1 };
    }
  }

  return {
    t: bestT,
    point: { x: ox + dx * bestT, z: oz + dz * bestT },
    normal,
  };
}

/**
 * Check if a ray from (ox, oz) along unit (dx, dz) enters any pocket before hitting a rail.
 */
function findPocketAlongRay(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  ball: BallState,
  stakesMode: StakesMode,
  luckyPawActive: boolean,
  maxDist: number
): { pocket: Pocket; dist: number; alignmentScore: number } | null {
  let best: { pocket: Pocket; dist: number; alignmentScore: number } | null = null;
  for (const pocket of POCKETS) {
    const toPx = pocket.x - ox;
    const toPz = pocket.z - oz;
    const proj = toPx * dx + toPz * dz;
    if (proj <= 0.02 || proj > maxDist + 0.25) continue;

    const perpX = toPx - dx * proj;
    const perpZ = toPz - dz * proj;
    const perpDist = Math.hypot(perpX, perpZ);

    const effR = getEffectivePocketRadius(pocket, ball, stakesMode, luckyPawActive);
    if (perpDist <= effR * 1.12) {
      const alignmentScore = Math.max(0, 1 - perpDist / (effR * 1.12));
      if (!best || proj < best.dist) {
        best = { pocket, dist: proj, alignmentScore };
      }
    }
  }
  return best;
}

/**
 * Computes full billiard aiming geometry:
 * - Cue ball raycast to first object ball (exact Ghost Ball contact)
 * - True billiard cut angle (0°..89°)
 * - Object ball travel vector + 1-rail bank reflection preview
 * - Cue ball post-impact tangent deflection vector
 * - Dynamic Hit Chance % driven by prize amount (difficulty), cut angle, travel distance, bank shot, stakes mode & Lucky Paw
 */
export function computeAimPreview(
  balls: BallState[],
  aimAngle: number,
  stakesMode: StakesMode,
  luckyPawActive: boolean
): AimPreview {
  const cue = balls.find((b) => b.number === 0);
  const dx = Math.cos(aimAngle);
  const dz = Math.sin(aimAngle);

  if (!cue || cue.potted) {
    return {
      aimAngle,
      cueStart: { x: 0, z: 0 },
      cueEnd: { x: 0, z: 0 },
      ghostBall: null,
      targetBallId: null,
      targetBallNumber: null,
      targetBallName: null,
      targetTreatmentBonus: 0,
      targetTrajectoryEnd: null,
      targetBankPoint: null,
      targetBankEnd: null,
      cueDeflectionEnd: null,
      cutAngleDeg: null,
      hitChancePct: 0,
      aimedPocketId: null,
      isBankShot: false,
      difficultyLabel: 'Wild Shot',
    };
  }

  const cushionHit = raycastToCushion(cue.x, cue.z, dx, dz);
  let bestT = cushionHit.t;
  let hitBall: BallState | null = null;

  // Sweep circle of radius 2*BALL_RADIUS against every active object ball
  const hitR = BALL_RADIUS * 2;
  for (const ball of balls) {
    if (ball.potted || ball.number === 0) continue;
    const fx = ball.x - cue.x;
    const fz = ball.z - cue.z;
    const proj = fx * dx + fz * dz;
    if (proj <= 0) continue;

    const perpSq = fx * fx + fz * fz - proj * proj;
    if (perpSq >= hitR * hitR) continue;

    const t = proj - Math.sqrt(hitR * hitR - perpSq);
    if (t > 0.001 && t < bestT) {
      bestT = t;
      hitBall = ball;
    }
  }

  const cueStart = { x: cue.x, z: cue.z };
  const cueEnd = { x: cue.x + dx * bestT, z: cue.z + dz * bestT };

  if (!hitBall) {
    return {
      aimAngle,
      cueStart,
      cueEnd,
      ghostBall: null,
      targetBallId: null,
      targetBallNumber: null,
      targetBallName: null,
      targetTreatmentBonus: 0,
      targetTrajectoryEnd: null,
      targetBankPoint: null,
      targetBankEnd: null,
      cueDeflectionEnd: null,
      cutAngleDeg: null,
      hitChancePct: 6,
      aimedPocketId: null,
      isBankShot: false,
      difficultyLabel: 'Wild Shot',
    };
  }

  // Exact Ghost Ball position & line-of-centers object ball direction
  const ghostBall = { x: cueEnd.x, z: cueEnd.z };
  const ox = hitBall.x - ghostBall.x;
  const oz = hitBall.z - ghostBall.z;
  const oLen = Math.max(0.0001, Math.hypot(ox, oz));
  const odx = ox / oLen;
  const odz = oz / oLen;

  // True Cut Angle between cue direction and object ball travel direction
  const cosCut = Math.max(0, Math.min(1, dx * odx + dz * odz));
  const cutAngleDeg = Math.round((Math.acos(cosCut) * 180) / Math.PI);

  // Cue ball 90-degree tangent deflection direction
  const cross = dx * odz - dz * odx;
  const sign = cross >= 0 ? -1 : 1;
  const tangX = -odz * sign;
  const tangZ = odx * sign;
  const deflectionLen = Math.min(0.65, Math.sin((cutAngleDeg * Math.PI) / 180) * 0.72 + 0.14);
  const cueDeflectionEnd = {
    x: ghostBall.x + tangX * deflectionLen,
    z: ghostBall.z + tangZ * deflectionLen,
  };

  // Trace object ball trajectory to cushion / pocket
  const objCushion = raycastToCushion(hitBall.x, hitBall.z, odx, odz);
  const directPocket = findPocketAlongRay(
    hitBall.x,
    hitBall.z,
    odx,
    odz,
    hitBall,
    stakesMode,
    luckyPawActive,
    objCushion.t
  );

  let targetTrajectoryEnd: Vec2;
  let targetBankPoint: Vec2 | null = null;
  let targetBankEnd: Vec2 | null = null;
  let aimedPocketId: number | null = null;
  let isBankShot = false;
  let pocketAlignment = 0;
  let objTravelDist = objCushion.t;

  if (directPocket) {
    targetTrajectoryEnd = { x: directPocket.pocket.x, z: directPocket.pocket.z };
    aimedPocketId = directPocket.pocket.id;
    pocketAlignment = directPocket.alignmentScore;
    objTravelDist = directPocket.dist;
  } else {
    targetTrajectoryEnd = objCushion.point;
    // Reflect off cushion for bank shot preview!
    const dotN = odx * objCushion.normal.x + odz * objCushion.normal.z;
    const rdx = odx - 2 * dotN * objCushion.normal.x;
    const rdz = odz - 2 * dotN * objCushion.normal.z;
    const bankCushion = raycastToCushion(objCushion.point.x, objCushion.point.z, rdx, rdz);
    const bankPocket = findPocketAlongRay(
      objCushion.point.x,
      objCushion.point.z,
      rdx,
      rdz,
      hitBall,
      stakesMode,
      luckyPawActive,
      bankCushion.t
    );

    targetBankPoint = objCushion.point;
    if (bankPocket) {
      targetBankEnd = { x: bankPocket.pocket.x, z: bankPocket.pocket.z };
      aimedPocketId = bankPocket.pocket.id;
      isBankShot = true;
      pocketAlignment = bankPocket.alignmentScore * 0.76;
      objTravelDist = objCushion.t + bankPocket.dist;
    } else {
      const previewLen = Math.min(bankCushion.t, 1.15);
      targetBankEnd = {
        x: objCushion.point.x + rdx * previewLen,
        z: objCushion.point.z + rdz * previewLen,
      };
    }
  }

  // Dynamic Hit Chance % based on:
  // 1) Ball Precision Tier / Difficulty (higher numbered balls -> tighter pocket precision!)
  // 2) Cut Angle (steeper cut reduces chance)
  // 3) Distance to target + distance to pocket
  // 4) Pocket alignment (direct vs bank vs non-pocket)
  // 5) Precision Stakes toggle (-12%) & Cat's Lucky Paw (+20%)
  let chance = 12;
  if (aimedPocketId !== null) {
    const difficultyPenalty = hitBall.difficulty * 30;
    const cutPenalty = (cutAngleDeg / 75) * 28;
    const distPenalty = Math.min(18, (bestT + objTravelDist) * 3.4);
    const bankPenalty = isBankShot ? 16 : 0;
    const alignBonus = pocketAlignment * 16;

    chance = 94 - difficultyPenalty - cutPenalty - distPenalty - bankPenalty + alignBonus;
    if (stakesMode === 'high-stakes') chance -= 12;
    if (luckyPawActive) chance += 20;
  } else {
    // Not aimed directly at a pocket (could still carom or combo)
    chance = Math.max(8, 22 - cutAngleDeg * 0.18 - hitBall.difficulty * 10);
    if (luckyPawActive) chance += 8;
  }

  const hitChancePct = Math.round(Math.max(5, Math.min(99, chance)));

  let difficultyLabel: AimPreview['difficultyLabel'] = 'Wild Shot';
  if (hitChancePct >= 80) difficultyLabel = 'Locked In';
  else if (hitChancePct >= 62) difficultyLabel = 'Sweet Angle';
  else if (hitChancePct >= 42) difficultyLabel = 'Tricky Cut';
  else if (hitChancePct >= 22) difficultyLabel = 'High Risk';

  return {
    aimAngle,
    cueStart,
    cueEnd,
    ghostBall,
    targetBallId: hitBall.id,
    targetBallNumber: hitBall.number,
    targetBallName: hitBall.name,
    targetTreatmentBonus: hitBall.treatmentBonus,
    targetTrajectoryEnd,
    targetBankPoint,
    targetBankEnd,
    cueDeflectionEnd,
    cutAngleDeg,
    hitChancePct,
    aimedPocketId,
    isBankShot,
    difficultyLabel,
  };
}

/**
 * Find a safe non-overlapping spot on the table to place/reposition the cue ball.
 */
export function findSafeCueSpot(balls: BallState[], preferred?: Vec2): Vec2 {
  const candidates: Vec2[] = [];
  if (preferred) {
    candidates.push({
      x: Math.max(-HALF_LENGTH + 0.25, Math.min(HALF_LENGTH - 0.25, preferred.x)),
      z: Math.max(-HALF_WIDTH + 0.25, Math.min(HALF_WIDTH - 0.25, preferred.z)),
    });
  }
  candidates.push(
    { x: -1.15, z: 0.05 },
    { x: -0.9, z: -0.45 },
    { x: -0.9, z: 0.45 },
    { x: 0.0, z: 0.0 },
    { x: 0.85, z: 0.0 },
    { x: -1.45, z: 0.0 },
    { x: 0.4, z: -0.5 },
    { x: 0.4, z: 0.5 }
  );

  for (const spot of candidates) {
    const blocked = balls.some(
      (b) => !b.potted && b.number !== 0 && Math.hypot(b.x - spot.x, b.z - spot.z) < BALL_RADIUS * 2.5
    );
    if (!blocked) return spot;
  }

  return { x: -1.1, z: 0 };
}

/**
 * Computes the ghost-ball aim angle to pot a specific ball into its best pocket,
 * with a small optional offset so the player still feels the joy of fine-tuning.
 */
export function computePocketAimForBall(
  balls: BallState[],
  targetBall: BallState,
  humanOffsetRad = 0
): number | null {
  const cue = balls.find((b) => b.number === 0);
  if (!cue || cue.potted || targetBall.potted) return null;

  let bestAngle: number | null = null;
  let bestScore = -Infinity;

  for (const pocket of POCKETS) {
    const toPx = pocket.x - targetBall.x;
    const toPz = pocket.z - targetBall.z;
    const pDist = Math.hypot(toPx, toPz);
    if (pDist < 0.05) continue;
    const pdx = toPx / pDist;
    const pdz = toPz / pDist;

    // Ghost ball sits 2*R behind the target ball opposite the pocket vector
    const gx = targetBall.x - pdx * (BALL_RADIUS * 2);
    const gz = targetBall.z - pdz * (BALL_RADIUS * 2);

    const cToGx = gx - cue.x;
    const cToGz = gz - cue.z;
    const cDist = Math.hypot(cToGx, cToGz);
    if (cDist < 0.05) continue;

    const cdx = cToGx / cDist;
    const cdz = cToGz / cDist;

    // Cut angle dot product (must be < 72 degrees to be playable)
    const dot = cdx * pdx + cdz * pdz;
    if (dot < 0.3) continue;

    const angle = Math.atan2(cdz, cdx);
    const preview = computeAimPreview(balls, angle, 'standard', false);
    if (preview.targetBallId !== targetBall.id) continue;

    const score = preview.hitChancePct + (preview.aimedPocketId === pocket.id ? 35 : 0) - cDist * 4;
    if (score > bestScore) {
      bestScore = score;
      bestAngle = angle + humanOffsetRad;
    }
  }

  if (bestAngle !== null) return bestAngle;
  return Math.atan2(targetBall.z - cue.z, targetBall.x - cue.x);
}

/**
 * Computes a welcoming, playable pocket-aligned aim angle across active prize balls.
 */
export function getSuggestedAimAngle(balls: BallState[]): number {
  const cue = balls.find((b) => b.number === 0);
  if (!cue || cue.potted) return 0;

  let bestAngle: number | null = null;
  let bestScore = -Infinity;

  for (const b of balls) {
    if (b.potted || b.number === 0) continue;
    const candidate = computePocketAimForBall(balls, b, 0);
    if (candidate === null) continue;
    const preview = computeAimPreview(balls, candidate, 'standard', false);
    if (preview.targetBallId === b.id && preview.aimedPocketId !== null) {
      // Slightly prefer clear, inviting shots so each turn opens with an inspiring line
      const score = preview.hitChancePct + (b.number <= 5 ? 8 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestAngle = candidate;
      }
    }
  }

  if (bestAngle !== null) return bestAngle;

  // Fallback: point at closest active ball
  let bestBall: BallState | null = null;
  let bestDist = Infinity;
  for (const b of balls) {
    if (b.potted || b.number === 0) continue;
    const d = Math.hypot(b.x - cue.x, b.z - cue.z);
    if (d < bestDist) {
      bestDist = d;
      bestBall = b;
    }
  }
  if (!bestBall) return 0;
  return Math.atan2(bestBall.z - cue.z, bestBall.x - cue.x);
}
