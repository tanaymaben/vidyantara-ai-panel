// Vedic's skeleton and movement library.
// A pose is a set of joint angles in degrees, measured from "straight down",
// positive toward the direction Vedic is facing. Vedic has no face: every
// feeling is carried by the body, so the rig has a two-part spine, a neck,
// shoulders and hips that rotate against each other, and feet that roll.

export type Pose = {
  torso: number; chest: number; head: number; twist: number;
  nearSh: number; nearEl: number; farSh: number; farEl: number;
  nearHip: number; nearKnee: number; nearFoot: number;
  farHip: number; farKnee: number; farFoot: number;
  lift: number;
};

export const LEN = { spineLow: 30, spineUp: 34, neck: 9, head: 17, upper: 30, fore: 27, hand: 9, thigh: 41, shin: 40, foot: 14, heel: 4, shoulder: 7, pelvis: 5 };
const D = Math.PI / 180;
const TAU = Math.PI * 2;

export const base = (): Pose => ({
  torso: 0, chest: 0, head: 0, twist: 0,
  nearSh: 6, nearEl: 10, farSh: -6, farEl: 10,
  nearHip: 4, nearKnee: 4, nearFoot: 0,
  farHip: -4, farKnee: 4, farFoot: 0,
  lift: 0,
});

// How each joint follows its target. Arms, chest and head are springs that
// overshoot a little and settle (follow-through); legs track tightly.
export type Follow = { rate: number } | { k: number; c: number };
export const FOLLOW: Record<keyof Pose, Follow> = {
  torso: { rate: 14 }, chest: { k: 150, c: 17 }, head: { k: 110, c: 14 }, twist: { rate: 13 },
  nearSh: { k: 170, c: 17 }, nearEl: { k: 200, c: 18 }, farSh: { k: 170, c: 17 }, farEl: { k: 200, c: 18 },
  nearHip: { rate: 42 }, nearKnee: { rate: 42 }, nearFoot: { rate: 30 },
  farHip: { rate: 42 }, farKnee: { rate: 42 }, farFoot: { rate: 30 },
  lift: { rate: 999 },
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
const easeOut = (v: number) => 1 - (1 - v) * (1 - v);
const mix = (a: Pose, b: Pose, k: number): Pose => {
  const out = { ...a };
  (Object.keys(a) as (keyof Pose)[]).forEach((key) => { out[key] = a[key] + (b[key] - a[key]) * k; });
  return out;
};

// One leg of a gait cycle. p in [0,1): 0 = heel strike, 0-0.5 stance, 0.5-1 swing.
// Stance: the foot lands on the heel, rolls flat, then peels off the toe while it
// travels back at an even speed. Swing: the knee folds to clear the ground and the
// toes lift ready for the next heel strike.
function gaitLeg(p: number, amp: number, stanceKnee: number, swingKnee: number, dip: number, roll: number) {
  p = ((p % 1) + 1) % 1;
  const reach = Math.sin(amp * D);
  if (p < 0.5) {
    const line = Math.asin(reach * (1 - 4 * p)) / D;
    const loading = Math.exp(-Math.pow((p - 0.09) / 0.07, 2));
    const knee = stanceKnee + 9 * loading + dip * Math.sin(Math.PI * (p / 0.5));
    const foot = p < 0.09 ? -roll * 0.7 * (1 - p / 0.09) : roll * ease(seg(p, 0.3, 0.5));
    return { hip: line + knee * 0.5, knee, foot };
  }
  const u = (p - 0.5) / 0.5;
  const line = -amp * Math.cos(Math.PI * ease(u));
  const knee = stanceKnee + swingKnee * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.1);
  const foot = roll * (1 - ease(seg(u, 0, 0.55))) * 1.3 - roll * 0.7 * ease(seg(u, 0.55, 1));
  return { hip: line + knee * 0.35, knee, foot };
}

export type Gait = { cycle: number; amp: number };
export const WALK: Gait = { cycle: 1.02, amp: 27 };
export const RUN: Gait = { cycle: 0.62, amp: 37 };

export function walk(t: number): Pose {
  const p = t / WALK.cycle;
  const near = gaitLeg(p, WALK.amp, 4, 62, 0, 24);
  const far = gaitLeg(p + 0.5, WALK.amp, 4, 62, 0, 24);
  const swing = Math.cos(TAU * p); // +1 when the near leg is forward
  return {
    ...base(),
    torso: 3 + 1.2 * Math.sin(2 * TAU * p), chest: 2, head: -4, twist: -0.9 * swing,
    nearSh: -24 * swing + 2, nearEl: 10 + 26 * (0.5 - 0.5 * swing),
    farSh: 24 * swing + 2, farEl: 10 + 26 * (0.5 + 0.5 * swing),
    nearHip: near.hip, nearKnee: near.knee, nearFoot: near.foot,
    farHip: far.hip, farKnee: far.knee, farFoot: far.foot,
  };
}

export function run(t: number): Pose {
  const p = t / RUN.cycle;
  const near = gaitLeg(p, RUN.amp, 12, 96, 20, 34);
  const far = gaitLeg(p + 0.5, RUN.amp, 12, 96, 20, 34);
  const swing = Math.cos(TAU * p);
  const half = (((p % 0.5) + 0.5) % 0.5) / 0.5;
  return {
    ...base(),
    torso: 9 + 2 * Math.sin(2 * TAU * p), chest: 6, head: -10, twist: -1.2 * swing,
    nearSh: -48 * swing + 6, nearEl: 84 + 14 * swing,
    farSh: 48 * swing + 6, farEl: 84 - 14 * swing,
    nearHip: near.hip, nearKnee: near.knee, nearFoot: near.foot,
    farHip: far.hip, farKnee: far.knee, farFoot: far.foot,
    lift: 12 * Math.pow(1 - Math.sin(Math.PI * half), 2),
  };
}

// Standing still is never frozen: breathing lifts the chest and the weight
// drifts from one leg to the other.
export function idle(t: number): Pose {
  const breath = Math.sin(t * 1.9);
  const sway = Math.sin(t * 0.6);
  return {
    ...base(),
    torso: -1.6 * sway, chest: 1.8 * sway - 1.2 * breath, head: 1.5 * Math.sin(t * 0.7 + 1), twist: 0.25 * sway,
    nearSh: 6 + 1.6 * breath + 2 * sway, farSh: -6 - 1.6 * breath + 2 * sway,
    nearEl: 10 + 3 * breath, farEl: 10 + 3 * breath,
    nearHip: 4 + 3 * sway, farHip: -4 + 3 * sway,
    nearKnee: 4 + 7 * Math.max(0, sway), farKnee: 4 + 7 * Math.max(0, -sway),
  };
}

export function wave(t: number): Pose {
  const up = ease(seg(t, 0, 0.4));
  const beat = Math.sin(t * 8.5) * up;
  return mix(idle(t), {
    ...base(),
    torso: -2 + 1.5 * beat, chest: -4, head: 5, twist: 0.7,
    nearSh: 128 + 5 * beat, nearEl: 34 + 30 * beat,
    farSh: -14 - 3 * beat, farEl: 18,
    nearHip: 6, nearKnee: 3, farHip: -6, farKnee: 8,
  }, up);
}

export function namaste(t: number): Pose {
  const hands = ease(seg(t, 0, 0.45));
  const bow = ease(seg(t, 0.5, 1.0)) - ease(seg(t, 1.45, 1.9));
  return mix(idle(t), {
    ...base(),
    torso: 9 * bow, chest: 13 * bow, head: 12 * bow,
    nearSh: 36, nearEl: 116, farSh: 46, farEl: 118,
    nearHip: 4 + 3 * bow, nearKnee: 4 + 8 * bow, farHip: -4 + 3 * bow, farKnee: 4 + 8 * bow,
  }, hands);
}

// Hand to the chin, weight on the back leg, slow rocking.
export function think(t: number): Pose {
  const k = ease(seg(t, 0, 0.5));
  const rock = Math.sin(t * 1.4);
  return mix(idle(t), {
    ...base(),
    torso: -3 + rock, chest: 4, head: 9 + 2 * rock, twist: 0.4,
    nearSh: 45, nearEl: 124 + 3 * Math.sin(t * 2.3),
    farSh: 16, farEl: 86,
    nearHip: 10, nearKnee: 3, farHip: -5, farKnee: 11,
  }, k);
}

// Puzzled: one hand scratches the back of the head, the other rests on the hip.
export function scratch(t: number): Pose {
  const k = ease(seg(t, 0, 0.45));
  const rub = Math.sin(t * 13) * k;
  return mix(idle(t), {
    ...base(),
    torso: 2, chest: -3, head: 11, twist: 0.5,
    nearSh: 150, nearEl: 116 + 7 * rub,
    farSh: -26, farEl: 72,
    nearHip: 2, nearKnee: 9, farHip: -6, farKnee: 3,
  }, k);
}

// A lunge into the point, with the back arm thrown out for balance.
export function point(t: number): Pose {
  const k = easeOut(seg(t, 0, 0.28));
  return mix(idle(t), {
    ...base(),
    torso: 6, chest: 5, head: -6, twist: 1,
    nearSh: 98, nearEl: 3,
    farSh: -34, farEl: 24,
    nearHip: 19, nearKnee: 17, farHip: -17, farKnee: 4, farFoot: 16,
  }, k);
}

// A long stretch: arms overhead, back arched, up on the toes, then release.
export function stretch(t: number): Pose {
  const up = ease(seg(t, 0, 0.7)) - ease(seg(t, 1.5, 2.0));
  return mix(idle(t), {
    ...base(),
    torso: -5, chest: -9, head: -12, twist: 0,
    nearSh: 176, nearEl: 12, farSh: 166, farEl: 16,
    nearHip: 0, nearKnee: 1, nearFoot: 32, farHip: -3, farKnee: 1, farFoot: 32,
  }, up);
}

export function cheer(t: number): Pose {
  const pump = Math.sin(t * 8.5);
  const bounce = Math.abs(Math.sin(t * 8.5));
  return {
    ...base(),
    torso: -3 + 2 * pump, chest: -5, head: -8, twist: 0.6 * pump,
    nearSh: 156 + 12 * pump, nearEl: 18 + 40 * (0.5 - 0.5 * pump),
    farSh: 148 - 12 * pump, farEl: 18 + 40 * (0.5 + 0.5 * pump),
    nearHip: 6 + 10 * bounce, nearKnee: 6 + 22 * bounce, nearFoot: 14 * (1 - bounce),
    farHip: -3 + 10 * bounce, farKnee: 6 + 22 * bounce, farFoot: 14 * (1 - bounce),
  };
}

// A full jump: deep crouch with the arms thrown back (anticipation), a drive
// up through the toes, a tuck in the air, an absorbed landing, then a cheer.
export function jump(t: number, duration = 1.6): Pose {
  const u = clamp01(t / duration);
  const crouch: Pose = { ...base(), torso: 14, chest: 15, head: -14, nearSh: -62, nearEl: 22, farSh: -52, farEl: 22, nearHip: 54, nearKnee: 104, farHip: 49, farKnee: 98 };
  const drive: Pose = { ...base(), torso: -4, chest: -6, head: -8, nearSh: 174, nearEl: 6, farSh: 165, farEl: 8, nearHip: 1, nearKnee: 1, nearFoot: 42, farHip: -3, farKnee: 1, farFoot: 42 };
  const landing: Pose = { ...base(), torso: 10, chest: 10, head: -8, nearSh: 72, nearEl: 34, farSh: 58, farEl: 34, nearHip: 44, nearKnee: 86, farHip: 39, farKnee: 80 };
  if (u < 0.3) return mix(idle(t), crouch, ease(seg(u, 0, 0.27)));
  if (u < 0.4) return mix(crouch, drive, easeOut(seg(u, 0.3, 0.4)));
  if (u < 0.78) {
    const v = seg(u, 0.4, 0.78);
    const tuck = Math.sin(Math.PI * v);
    return { ...drive, nearHip: 1 + 40 * tuck, nearKnee: 1 + 70 * tuck, farHip: -3 + 16 * tuck, farKnee: 1 + 50 * tuck, lift: 84 * 4 * v * (1 - v) };
  }
  if (u < 0.9) return mix({ ...drive, nearFoot: 0, farFoot: 0 }, landing, easeOut(seg(u, 0.78, 0.9)));
  return mix(landing, cheer(0), ease(seg(u, 0.9, 1)));
}

export const ACTIONS = { idle, walk, run, wave, namaste, think, scratch, point, stretch, cheer, jump };
export type ActionName = keyof typeof ACTIONS;

type P = { x: number; y: number };
const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });

// Forward kinematics: joint positions relative to the centre of the hips. facing is -1..1.
export function solve(p: Pose, facing: number) {
  const down = (deg: number, len: number): P => ({ x: facing * Math.sin(deg * D) * len, y: Math.cos(deg * D) * len });
  const up = (deg: number, len: number): P => ({ x: facing * Math.sin(deg * D) * len, y: -Math.cos(deg * D) * len });
  const hipC: P = { x: 0, y: 0 };
  const waist = add(hipC, up(p.torso, LEN.spineLow));
  const neck = add(waist, up(p.torso + p.chest, LEN.spineUp));
  const headC = add(neck, up(p.torso + p.chest + p.head, LEN.neck + LEN.head));
  // Shoulders rotate one way, hips the other.
  const shOff = facing * p.twist * LEN.shoulder;
  const hipOff = -facing * p.twist * 0.6 * LEN.pelvis;
  const arm = (off: number, sh: number, el: number) => {
    const shoulder = { x: neck.x + off, y: neck.y + 2 };
    const elbow = add(shoulder, down(sh, LEN.upper));
    return { shoulder, elbow, wrist: add(elbow, down(sh + el, LEN.fore)), foreAngle: sh + el };
  };
  const leg = (off: number, h: number, k: number, pitch: number) => {
    const hip = { x: hipC.x + off, y: hipC.y };
    const knee = add(hip, down(h, LEN.thigh));
    const ankle = add(knee, down(h - k, LEN.shin));
    const dir: P = { x: facing * Math.cos(pitch * D), y: Math.sin(pitch * D) };
    return {
      hip, knee, ankle,
      toe: { x: ankle.x + dir.x * LEN.foot, y: ankle.y + dir.y * LEN.foot },
      heel: { x: ankle.x - dir.x * LEN.heel, y: ankle.y - dir.y * LEN.heel },
    };
  };
  const near = { ...arm(shOff, p.nearSh, p.nearEl), ...leg(hipOff, p.nearHip, p.nearKnee, p.nearFoot) };
  const far = { ...arm(-shOff, p.farSh, p.farEl), ...leg(-hipOff, p.farHip, p.farKnee, p.farFoot) };
  const lowest = Math.max(near.ankle.y, near.toe.y, near.heel.y, far.ankle.y, far.toe.y, far.heel.y);
  return { hipC, waist, neck, headC, near, far, lowest, down };
}
