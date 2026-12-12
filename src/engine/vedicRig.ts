// Vedic's skeleton and movement library.
// A pose is a set of joint angles in degrees, measured from "straight down",
// positive toward the direction Vedic is facing. Vedic has no face: every
// feeling is carried by the body, so the rig has a two-part spine, a neck,
// shoulders and hips that rotate against each other, and feet that roll.

export type Pose = {
  torso: number; chest: number; neck: number; head: number; twist: number;
  nearShrug: number; farShrug: number;
  nearSh: number; nearEl: number; nearWrist: number;
  farSh: number; farEl: number; farWrist: number;
  nearHip: number; nearKnee: number; nearFoot: number;
  farHip: number; farKnee: number; farFoot: number;
  lift: number;
  /** Whole-body rotation in degrees; positive tips the head forward (flips and rolls). */
  roll: number;
};

export const LEN = { spineSeg: 16, neck: 10, head: 17, upper: 30, fore: 27, hand: 9, thigh: 41, shin: 40, foot: 14, heel: 4, shoulder: 7, pelvis: 5 };
const D = Math.PI / 180;
const TAU = Math.PI * 2;

export const base = (): Pose => ({
  torso: 0, chest: 0, neck: 0, head: 0, twist: 0,
  nearShrug: 0, farShrug: 0,
  nearSh: 6, nearEl: 10, nearWrist: 8, farSh: -6, farEl: 10, farWrist: 8,
  nearHip: 4, nearKnee: 4, nearFoot: 0,
  farHip: -4, farKnee: 4, farFoot: 0,
  lift: 0, roll: 0,
});

// How each joint follows its target. Arms, chest and head are springs that
// overshoot a little and settle (follow-through); legs track tightly.
export type Follow = { rate: number } | { k: number; c: number };
export const FOLLOW: Record<keyof Pose, Follow> = {
  torso: { rate: 14 }, chest: { k: 150, c: 17 }, neck: { k: 130, c: 15 }, head: { k: 110, c: 14 }, twist: { rate: 13 },
  nearShrug: { k: 190, c: 18 }, farShrug: { k: 190, c: 18 },
  nearSh: { k: 170, c: 17 }, nearEl: { k: 200, c: 18 }, nearWrist: { k: 160, c: 13 },
  farSh: { k: 170, c: 17 }, farEl: { k: 200, c: 18 }, farWrist: { k: 160, c: 13 },
  nearHip: { rate: 42 }, nearKnee: { rate: 42 }, nearFoot: { rate: 30 },
  farHip: { rate: 42 }, farKnee: { rate: 42 }, farFoot: { rate: 30 },
  lift: { rate: 999 }, roll: { rate: 999 },
};

// How far each joint can bend, in degrees, matching a real body.
export const LIMIT: Partial<Record<keyof Pose, [number, number]>> = {
  torso: [-20, 70], chest: [-25, 50], neck: [-35, 40], head: [-30, 35], twist: [-1.3, 1.3],
  nearShrug: [-0.3, 1], farShrug: [-0.3, 1],
  nearSh: [-70, 185], farSh: [-70, 185], nearEl: [0, 150], farEl: [0, 150], nearWrist: [-70, 80], farWrist: [-70, 80],
  nearHip: [-35, 125], farHip: [-35, 125], nearKnee: [0, 150], farKnee: [0, 150], nearFoot: [-25, 50], farFoot: [-25, 50],
};
export function limit(p: Pose): Pose {
  const out = { ...p };
  (Object.keys(LIMIT) as (keyof Pose)[]).forEach((k) => { const [lo, hi] = LIMIT[k]!; out[k] = Math.max(lo, Math.min(hi, out[k])); });
  return out;
}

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
export const SPRINT: Gait = { cycle: 0.46, amp: 40 };
export const GAITS = { walk: WALK, run: RUN, sprint: SPRINT };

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
    nearShrug: 0.12 - 0.12 * breath, farShrug: 0.12 - 0.12 * breath, neck: 1.5 * breath,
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
    nearSh: 128 + 5 * beat, nearEl: 34 + 22 * beat, nearWrist: 34 * beat, nearShrug: 0.6, neck: 4,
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
    nearSh: 36, nearEl: 116, nearWrist: 28, farSh: 46, farEl: 118, farWrist: 16, neck: 8 * bow,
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
    nearSh: 176, nearEl: 12, farSh: 166, farEl: 16, nearShrug: 1, farShrug: 1, neck: -8, nearWrist: -30, farWrist: -30,
    nearHip: 0, nearKnee: 1, nearFoot: 32, farHip: -3, farKnee: 1, farFoot: 32,
  }, up);
}

export function cheer(t: number): Pose {
  const pump = Math.sin(t * 8.5);
  const bounce = Math.abs(Math.sin(t * 8.5));
  return {
    ...base(),
    torso: -3 + 2 * pump, chest: -5, head: -8, twist: 0.6 * pump, nearShrug: 0.7, farShrug: 0.7,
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

// ---------- Parkour ----------
// Fast, committed movement. These moves travel: the actor carries Vedic
// forward by a set distance while the pose, the height and the body rotation
// play out. Because Vedic always rests on his lowest point, a tucked body that
// rotates on the ground rolls along it, and a leaning body slides on its hip.

export function sprint(t: number): Pose {
  const p = t / SPRINT.cycle;
  const near = gaitLeg(p, SPRINT.amp, 14, 108, 22, 38);
  const far = gaitLeg(p + 0.5, SPRINT.amp, 14, 108, 22, 38);
  const swing = Math.cos(TAU * p);
  const half = (((p % 0.5) + 0.5) % 0.5) / 0.5;
  return {
    ...base(),
    torso: 15 + 2 * Math.sin(2 * TAU * p), chest: 8, neck: -6, head: -14, twist: -1.3 * swing,
    nearSh: -58 * swing + 8, nearEl: 92 + 10 * swing, farSh: 58 * swing + 8, farEl: 92 - 10 * swing,
    nearHip: near.hip, nearKnee: near.knee, nearFoot: near.foot,
    farHip: far.hip, farKnee: far.knee, farFoot: far.foot,
    lift: 15 * Math.pow(1 - Math.sin(Math.PI * half), 2),
  };
}

const CROUCH: Pose = { ...base(), torso: 14, chest: 15, head: -14, nearSh: -62, nearEl: 22, farSh: -52, farEl: 22, nearHip: 54, nearKnee: 104, farHip: 49, farKnee: 98 };
const DRIVE: Pose = { ...base(), torso: -4, chest: -6, head: -8, nearSh: 174, nearEl: 6, farSh: 165, farEl: 8, nearShrug: 0.8, farShrug: 0.8, nearHip: 1, nearKnee: 1, nearFoot: 42, farHip: -3, farKnee: 1, farFoot: 42 };
const ABSORB: Pose = { ...base(), torso: 22, chest: 16, head: -16, nearSh: 62, nearEl: 38, farSh: 50, farEl: 38, nearHip: 62, nearKnee: 104, farHip: 56, farKnee: 98 };
const TUCK: Pose = { ...base(), torso: 30, chest: 48, neck: 30, head: 22, nearSh: 56, nearEl: 112, farSh: 46, farEl: 112, nearHip: 118, nearKnee: 142, farHip: 110, farKnee: 138 };
const arc = (v: number, height: number) => height * 4 * v * (1 - v);

// A long bound: push off one leg, split in the air, reach both feet forward, absorb.
export function leap(t: number, d = 0.6): Pose {
  const u = clamp01(t / d);
  const take: Pose = { ...base(), torso: 18, chest: 6, head: -14, nearSh: -50, nearEl: 40, farSh: 60, farEl: 60, nearHip: 55, nearKnee: 60, farHip: -25, farKnee: 8, farFoot: 40 };
  const split: Pose = { ...base(), torso: 10, chest: -4, head: -10, twist: 0.8, nearSh: -45, nearEl: 30, farSh: 100, farEl: 20, nearHip: 72, nearKnee: 24, nearFoot: -10, farHip: -42, farKnee: 46, farFoot: 30 };
  const reach: Pose = { ...base(), torso: 22, chest: 12, head: -16, nearSh: 85, nearEl: 10, farSh: 75, farEl: 10, nearHip: 80, nearKnee: 22, nearFoot: -15, farHip: 72, farKnee: 26, farFoot: -15 };
  const lift = arc(seg(u, 0.12, 0.84), 62);
  if (u < 0.5) return { ...mix(take, split, easeOut(seg(u, 0.1, 0.3))), lift };
  if (u < 0.82) return { ...mix(split, reach, ease(seg(u, 0.5, 0.8))), lift };
  return { ...mix(reach, ABSORB, easeOut(seg(u, 0.82, 0.94))), lift };
}

// A forward roll along the ground, used to carry speed out of a landing.
export function tumble(t: number, d = 0.55): Pose {
  const u = clamp01(t / d);
  const k = ease(seg(u, 0, 0.16)) - ease(seg(u, 0.82, 1));
  return { ...mix(ABSORB, TUCK, k), roll: 360 * seg(u, 0.04, 0.93) };
}

// A running front flip: punch off the ground, tuck tight, open for the landing.
export function frontflip(t: number, d = 0.8): Pose {
  const u = clamp01(t / d);
  if (u < 0.16) return mix(CROUCH, DRIVE, easeOut(seg(u, 0.04, 0.16)));
  if (u < 0.86) {
    const v = seg(u, 0.16, 0.86);
    return { ...mix(DRIVE, TUCK, Math.pow(Math.sin(Math.PI * v), 0.6)), roll: 360 * (0.5 * v + 0.5 * ease(v)), lift: arc(v, 104) };
  }
  return { ...mix(DRIVE, ABSORB, easeOut(seg(u, 0.86, 0.96))), nearFoot: 0, farFoot: 0 };
}

// A standing backflip: sink, throw the arms, tuck over backwards, stick the landing.
export function backflip(t: number, d = 1.0): Pose {
  const u = clamp01(t / d);
  if (u < 0.28) return mix(idle(t), CROUCH, ease(seg(u, 0, 0.25)));
  if (u < 0.36) return mix(CROUCH, DRIVE, easeOut(seg(u, 0.28, 0.36)));
  if (u < 0.86) {
    const v = seg(u, 0.36, 0.86);
    return { ...mix(DRIVE, TUCK, Math.pow(Math.sin(Math.PI * v), 0.6)), roll: -360 * (0.5 * v + 0.5 * ease(v)), lift: arc(v, 100) };
  }
  if (u < 0.94) return { ...mix(DRIVE, ABSORB, easeOut(seg(u, 0.86, 0.93))), nearFoot: 0, farFoot: 0 };
  return mix(ABSORB, idle(t), ease(seg(u, 0.94, 1)));
}

// Drop onto the hip and slide feet-first under an obstacle, then pop back up.
export function slide(t: number, d = 0.8): Pose {
  const u = clamp01(t / d);
  const low: Pose = { ...base(), roll: -68, torso: 4, chest: 12, neck: 24, head: 18, nearSh: -72, nearEl: 12, farSh: 35, farEl: 30, nearHip: 30, nearKnee: 4, nearFoot: -10, farHip: 72, farKnee: 114 };
  const k = easeOut(seg(u, 0, 0.14)) - ease(seg(u, 0.87, 1));
  return mix(ABSORB, low, k);
}

// A kong vault: dive forward, plant both hands on the obstacle, pull the knees
// through between the arms, and land running. `box` is the obstacle height.
export function vault(t: number, d = 0.62, box = 46): Pose {
  const u = clamp01(t / d);
  const dive: Pose = { ...base(), roll: 40, torso: 8, chest: 6, head: -20, nearSh: 62, nearEl: 6, farSh: 56, farEl: 6, nearHip: -18, nearKnee: 30, farHip: -30, farKnee: 45, nearFoot: 30, farFoot: 30 };
  const over: Pose = { ...base(), roll: 52, torso: 6, chest: 20, head: -22, nearSh: 52, nearEl: 4, farSh: 46, farEl: 4, nearHip: 145, nearKnee: 150, farHip: 138, farKnee: 148 };
  const out: Pose = { ...base(), roll: -8, torso: 6, chest: 4, head: -8, nearSh: -32, nearEl: 22, farSh: -22, farEl: 22, nearHip: 74, nearKnee: 24, farHip: 66, farKnee: 28 };
  const lift = (box + 4) * Math.min(ease(seg(u, 0.04, 0.26)), 1 - ease(seg(u, 0.6, 0.92)));
  if (u < 0.5) return { ...mix(dive, over, ease(seg(u, 0.2, 0.48))), lift };
  if (u < 0.86) return { ...mix(over, out, ease(seg(u, 0.5, 0.84))), lift };
  return { ...mix(out, ABSORB, easeOut(seg(u, 0.86, 0.97))), lift };
}

// "I don't know": shoulders lift toward the ears, forearms open with the hands
// turned up, the head tips, then everything drops back.
export function shrug(t: number): Pose {
  const k = easeOut(seg(t, 0, 0.3)) - ease(seg(t, 1.2, 1.7));
  return mix(idle(t), {
    ...base(),
    torso: -2, chest: -3, neck: 6, head: 10, twist: 0.3,
    nearShrug: 1, farShrug: 1,
    nearSh: 24, nearEl: 96, nearWrist: -52, farSh: 10, farEl: 104, farWrist: -52,
    nearHip: 5, nearKnee: 6, farHip: -5, farKnee: 6,
  }, k);
}

// "Yes": two clear nods, led by the head with the neck following.
export function nod(t: number): Pose {
  const beat = Math.max(0, Math.sin(t * 9)) * (t < 1.4 ? 1 : 0);
  return { ...idle(t), head: 22 * beat, neck: 10 * beat, chest: 2 * beat };
}

// Bend down, pick something up from the ground, stand and hold it up.
export function pickup(t: number): Pose {
  const downK = ease(seg(t, 0, 0.9)) - ease(seg(t, 1.2, 2.0));
  const show = ease(seg(t, 1.5, 2.3));
  const bent: Pose = {
    ...base(),
    torso: 48, chest: 38, neck: -18, head: -14, twist: 0.6,
    nearSh: 28, nearEl: 6, nearWrist: 10, farSh: -30, farEl: 30,
    nearHip: 84, nearKnee: 112, farHip: 60, farKnee: 104, farFoot: 26,
  };
  const holding: Pose = {
    ...base(),
    torso: -2, chest: -3, neck: 4, head: 6, twist: 0.5, nearShrug: 0.4,
    nearSh: 76, nearEl: 58, nearWrist: -24, farSh: -10, farEl: 14,
  };
  return mix(mix(idle(t), holding, show), bent, downK);
}

export const ACTIONS = { idle, walk, run, sprint, wave, namaste, think, scratch, point, stretch, shrug, nod, pickup, cheer, jump, leap, tumble, frontflip, backflip, slide, vault };
export type ActionName = keyof typeof ACTIONS;

type P = { x: number; y: number };
const add = (a: P, b: P): P => ({ x: a.x + b.x, y: a.y + b.y });

// Forward kinematics: joint positions relative to the centre of the hips. facing is -1..1.
export function solve(p: Pose, facing: number) {
  const down = (deg: number, len: number): P => ({ x: facing * Math.sin(deg * D) * len, y: Math.cos(deg * D) * len });
  const up = (deg: number, len: number): P => ({ x: facing * Math.sin(deg * D) * len, y: -Math.cos(deg * D) * len });
  const hipC: P = { x: 0, y: 0 };
  // The spine is four short segments; the chest bend is spread along it so the back curves.
  const bend = p.chest / 3;
  const s1 = add(hipC, up(p.torso, LEN.spineSeg));
  const s2 = add(s1, up(p.torso + bend, LEN.spineSeg));
  const s3 = add(s2, up(p.torso + 2 * bend, LEN.spineSeg));
  const neck = add(s3, up(p.torso + p.chest, LEN.spineSeg));
  const neckTop = add(neck, up(p.torso + p.chest + p.neck, LEN.neck));
  const headC = add(neckTop, up(p.torso + p.chest + p.neck + p.head, LEN.head));
  const spine = [hipC, s1, s2, s3, neck];
  // Shoulders rotate one way, hips the other.
  const shOff = facing * p.twist * LEN.shoulder;
  const hipOff = -facing * p.twist * 0.6 * LEN.pelvis;
  const arm = (off: number, shrugBy: number, sh: number, el: number) => {
    const shoulder = { x: neck.x + off + facing * shrugBy * 1.5, y: neck.y + 3 - shrugBy * 7 };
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
  const rawNear = { ...arm(shOff, p.nearShrug, p.nearSh, p.nearEl), ...leg(hipOff, p.nearHip, p.nearKnee, p.nearFoot) };
  const rawFar = { ...arm(-shOff, p.farShrug, p.farSh, p.farEl), ...leg(-hipOff, p.farHip, p.farKnee, p.farFoot) };

  // Whole-body rotation about the centre of mass (just above the hips).
  const a = p.roll * facing * D;
  const cos = Math.cos(a), sin = Math.sin(a);
  const turnV = (v: P): P => ({ x: v.x * cos - v.y * sin, y: v.x * sin + v.y * cos });
  const turn = (q: P): P => add(s1, turnV({ x: q.x - s1.x, y: q.y - s1.y }));
  const side = (r: typeof rawNear) => ({
    shoulder: turn(r.shoulder), elbow: turn(r.elbow), wrist: turn(r.wrist), foreAngle: r.foreAngle,
    hip: turn(r.hip), knee: turn(r.knee), ankle: turn(r.ankle), toe: turn(r.toe), heel: turn(r.heel),
  });
  const near = side(rawNear);
  const far = side(rawFar);
  const out = { hipC: turn(hipC), spine: spine.map(turn), neck: turn(neck), neckTop: turn(neckTop), headC: turn(headC) };

  // Vedic rests on whatever part of him is lowest: feet, hands, hip, back or head.
  const ys = [out.headC.y + LEN.head, out.hipC.y + 4, ...out.spine.map((q) => q.y + 4)];
  [near, far].forEach((r) => ys.push(r.ankle.y + 3.5, r.toe.y + 3.5, r.heel.y + 3.5, r.knee.y + 3, r.elbow.y + 3, r.wrist.y + 7));
  const lowest = Math.max(...ys);
  const downTurned = (deg: number, len: number): P => turnV(down(deg, len));
  return { ...out, near, far, lowest, down: downTurned };
}
