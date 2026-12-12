// Vedic's skeleton and movement library.
// A pose is a set of joint angles in degrees, measured from "straight down",
// positive toward the direction Vedic is facing. Actions return a target pose
// for a given time; the actor eases every joint toward it at its own rate, so
// arms and head trail slightly behind the body the way a person's do.

export type Pose = {
  torso: number; head: number; look: number;
  nearSh: number; nearEl: number; farSh: number; farEl: number;
  nearHip: number; nearKnee: number; farHip: number; farKnee: number;
  lift: number; smile: number; open: number;
};

export const LEN = { torso: 62, neck: 8, head: 20, upper: 30, fore: 28, thigh: 40, shin: 40, foot: 13 };
const D = Math.PI / 180;
const TAU = Math.PI * 2;

export const base = (): Pose => ({
  torso: 0, head: 0, look: 0.1,
  nearSh: 7, nearEl: 10, farSh: -7, farEl: 10,
  nearHip: 5, nearKnee: 4, farHip: -5, farKnee: 4,
  lift: 0, smile: 1, open: 0,
});

// How quickly each joint follows its target (higher = tighter).
export const RATE: Record<keyof Pose, number> = {
  torso: 14, head: 9, look: 7,
  nearSh: 15, nearEl: 13, farSh: 15, farEl: 13,
  nearHip: 42, nearKnee: 42, farHip: 42, farKnee: 42,
  lift: 999, smile: 8, open: 12,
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
// During stance the foot travels back at a constant speed so the body glides
// forward evenly over a planted foot; during swing the knee folds to clear the ground.
function gaitLeg(p: number, amp: number, stanceKnee: number, swingKnee: number, dip: number) {
  p = ((p % 1) + 1) % 1;
  const reach = Math.sin(amp * D);
  if (p < 0.5) {
    const hip = Math.asin(reach * (1 - 4 * p)) / D;
    const loading = Math.exp(-Math.pow((p - 0.09) / 0.07, 2));
    const knee = stanceKnee + 9 * loading + dip * Math.sin(Math.PI * (p / 0.5));
    return { hip: hip + knee * 0.5, knee };
  }
  const u = (p - 0.5) / 0.5;
  const hip = -amp * Math.cos(Math.PI * ease(u));
  const knee = stanceKnee + swingKnee * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 1.1);
  return { hip: hip + knee * 0.35, knee };
}

export type Gait = { cycle: number; amp: number };
export const WALK: Gait = { cycle: 1.0, amp: 25 };
export const RUN: Gait = { cycle: 0.62, amp: 36 };

export function walk(t: number): Pose {
  const p = t / WALK.cycle;
  const near = gaitLeg(p, WALK.amp, 5, 56, 0);
  const far = gaitLeg(p + 0.5, WALK.amp, 5, 56, 0);
  const swing = Math.cos(TAU * p);
  return {
    ...base(),
    torso: 3 + 1.2 * Math.sin(2 * TAU * p), head: -2, look: 1,
    nearSh: -19 * swing + 3, nearEl: 14 + 16 * (0.5 - 0.5 * swing),
    farSh: 19 * swing + 3, farEl: 14 + 16 * (0.5 + 0.5 * swing),
    nearHip: near.hip, nearKnee: near.knee, farHip: far.hip, farKnee: far.knee,
  };
}

export function run(t: number): Pose {
  const p = t / RUN.cycle;
  const near = gaitLeg(p, RUN.amp, 12, 92, 20);
  const far = gaitLeg(p + 0.5, RUN.amp, 12, 92, 20);
  const swing = Math.cos(TAU * p);
  const half = (((p % 0.5) + 0.5) % 0.5) / 0.5;
  return {
    ...base(),
    torso: 10 + 2 * Math.sin(2 * TAU * p), head: -6, look: 1,
    nearSh: -44 * swing + 6, nearEl: 82 + 12 * swing,
    farSh: 44 * swing + 6, farEl: 82 - 12 * swing,
    nearHip: near.hip, nearKnee: near.knee, farHip: far.hip, farKnee: far.knee,
    lift: 11 * Math.pow(1 - Math.sin(Math.PI * half), 2), open: 0.35,
  };
}

export function idle(t: number): Pose {
  const breath = Math.sin(t * 1.9);
  const sway = Math.sin(t * 0.55);
  return {
    ...base(),
    torso: 0.8 * Math.sin(t * 0.9), head: 2 * Math.sin(t * 0.7 + 1),
    nearSh: 7 + 1.6 * breath, farSh: -7 - 1.6 * breath,
    nearEl: 10 + 2 * breath, farEl: 10 + 2 * breath,
    nearHip: 5 + 2.5 * sway, farHip: -5 + 2.5 * sway,
    nearKnee: 4 + 2 * Math.max(0, sway), farKnee: 4 + 2 * Math.max(0, -sway),
  };
}

export function wave(t: number): Pose {
  const up = ease(seg(t, 0, 0.45));
  const flick = Math.sin(t * 9.5) * up;
  return {
    ...idle(t),
    torso: -2 * up, head: 4 * up, look: 0,
    nearSh: 7 + 122 * up, nearEl: 10 + 34 * up + 24 * flick,
    farSh: -9, open: 0.4 * up,
  };
}

export function namaste(t: number): Pose {
  const hands = ease(seg(t, 0, 0.45));
  const bow = ease(seg(t, 0.45, 0.95)) - ease(seg(t, 1.35, 1.8));
  return {
    ...idle(t),
    torso: 15 * bow, head: 9 * bow, look: 0,
    nearSh: 7 + 31 * hands, nearEl: 10 + 104 * hands,
    farSh: -7 + 41 * hands, farEl: 10 + 108 * hands,
    nearKnee: 4 + 5 * bow, farKnee: 4 + 5 * bow, smile: 1,
  };
}

export function think(t: number): Pose {
  const k = ease(seg(t, 0, 0.5));
  return mix(idle(t), {
    ...base(),
    torso: -2, head: -9 + 2.5 * Math.sin(t * 1.3), look: 0.7,
    nearSh: 42, nearEl: 128 + 3 * Math.sin(t * 2.2),
    farSh: 14, farEl: 84,
    nearHip: 9, nearKnee: 3, farHip: -4, farKnee: 9,
    smile: 0.15,
  }, k);
}

export function point(t: number): Pose {
  const k = easeOut(seg(t, 0, 0.3));
  const settle = 4 * Math.sin(t * 7) * Math.exp(-t * 2.4);
  return mix(idle(t), {
    ...base(),
    torso: 5, head: 2, look: 1,
    nearSh: 97 + settle, nearEl: 4,
    farSh: -14, farEl: 22,
    nearHip: 15, nearKnee: 9, farHip: -13, farKnee: 4,
    open: 0.3,
  }, k);
}

export function cheer(t: number): Pose {
  const pump = Math.sin(t * 8.5);
  const bounce = Math.abs(Math.sin(t * 8.5));
  return {
    ...base(),
    torso: -3 + 2 * pump, head: -4, look: 0.2,
    nearSh: 158 + 10 * pump, nearEl: 16 + 14 * bounce,
    farSh: 150 - 10 * pump, farEl: 16 + 14 * (1 - bounce),
    nearHip: 7 + 9 * bounce, nearKnee: 6 + 20 * bounce,
    farHip: -3 + 9 * bounce, farKnee: 6 + 20 * bounce,
    open: 0.8,
  };
}

// A full jump: crouch with arms back (anticipation), drive up, tuck in the air,
// absorb the landing, then rise into a cheer.
export function jump(t: number, duration = 1.5): Pose {
  const u = clamp01(t / duration);
  const crouch: Pose = { ...base(), torso: 22, head: -8, look: 0.8, nearSh: -55, nearEl: 26, farSh: -46, farEl: 26, nearHip: 50, nearKnee: 98, farHip: 45, farKnee: 92, smile: 0.6 };
  const stretch: Pose = { ...base(), torso: -3, head: -6, look: 0.5, nearSh: 172, nearEl: 6, farSh: 164, farEl: 8, nearHip: 2, nearKnee: 2, farHip: -3, farKnee: 2, open: 1 };
  const landing: Pose = { ...base(), torso: 14, head: -4, look: 0.6, nearSh: 68, nearEl: 30, farSh: 56, farEl: 30, nearHip: 40, nearKnee: 80, farHip: 36, farKnee: 74, open: 0.5 };
  if (u < 0.28) return mix(idle(t), crouch, ease(seg(u, 0, 0.26)));
  if (u < 0.4) return mix(crouch, stretch, easeOut(seg(u, 0.28, 0.4)));
  if (u < 0.8) {
    const v = seg(u, 0.4, 0.8);
    const tuck = Math.sin(Math.PI * v);
    return { ...stretch, nearHip: 2 + 34 * tuck, nearKnee: 2 + 60 * tuck, farHip: -3 + 14 * tuck, farKnee: 2 + 44 * tuck, lift: 78 * 4 * v * (1 - v) };
  }
  if (u < 0.9) return mix(stretch, landing, easeOut(seg(u, 0.8, 0.9)));
  return mix(landing, cheer(0), ease(seg(u, 0.9, 1)));
}

export const ACTIONS = { idle, walk, run, wave, namaste, think, point, cheer, jump };
export type ActionName = keyof typeof ACTIONS;

// Forward kinematics: joint positions relative to the hip. facing is -1..1.
export function solve(p: Pose, facing: number) {
  const dir = (deg: number, len: number) => ({ x: facing * Math.sin(deg * D) * len, y: Math.cos(deg * D) * len });
  const add = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: a.x + b.x, y: a.y + b.y });
  const hip = { x: 0, y: 0 };
  const up = (deg: number, len: number) => ({ x: facing * Math.sin(deg * D) * len, y: -Math.cos(deg * D) * len });
  const shoulder = add(hip, up(p.torso, LEN.torso));
  const headC = add(shoulder, up(p.torso + p.head, LEN.neck + LEN.head));
  const arm = (sh: number, el: number) => {
    const elbow = add(shoulder, dir(sh, LEN.upper));
    return { elbow, wrist: add(elbow, dir(sh + el, LEN.fore)) };
  };
  const leg = (h: number, k: number) => {
    const knee = add(hip, dir(h, LEN.thigh));
    return { knee, ankle: add(knee, dir(h - k, LEN.shin)) };
  };
  return { hip, shoulder, headC, near: { ...arm(p.nearSh, p.nearEl), ...leg(p.nearHip, p.nearKnee) }, far: { ...arm(p.farSh, p.farEl), ...leg(p.farHip, p.farKnee) } };
}
