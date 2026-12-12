import { useEffect, useRef, useState } from "react";
import { ACTIONS, FOLLOW, GAITS, LEN, base, limit, solve, type ActionName, type Pose } from "../engine/vedicRig";

type GaitName = "walk" | "run" | "sprint";
export type ScriptStep =
  | { a: GaitName; to: number }
  /** dist carries Vedic forward during the move (leaps, flips, vaults, slides). */
  | { a: Exclude<ActionName, GaitName>; d: number; dist?: number };

type Props = {
  width?: number;
  height?: number;
  scale?: number;
  /** Play one action on the spot (used inside lessons). */
  action?: Exclude<ActionName, GaitName>;
  /** Or play a sequence of moves across the stage. */
  script?: ScriptStep[];
  startX?: number;
  loop?: boolean;
  /** Scenery drawn behind Vedic, in the same coordinates as the stage. */
  backdrop?: React.ReactNode;
};

const INK = "#1E1E1E";
const FAR = "#7A7A7A";
const zero = (): Pose => { const z = base(); (Object.keys(z) as (keyof Pose)[]).forEach((k) => { z[k] = 0; }); return z; };

export function VedicActor({ width = 240, height = 260, scale = 1, action = "idle", script, startX, loop = true, backdrop }: Props) {
  const [, setFrame] = useState(0);
  const actionRef = useRef(action);
  const actionStart = useRef(0);
  const sim = useRef({
    t: 0, x: startX ?? width / 2, facing: 1, faceTarget: 1,
    pose: base(), vel: zero(), handNear: 16, handFar: 4,
    step: 0, lastStep: -1, stepT: 0, turning: 0,
    stance: null as null | "near" | "far", plantX: 0, done: false,
  });

  useEffect(() => {
    if (actionRef.current !== action) { actionRef.current = action; actionStart.current = sim.current.t; }
  }, [action]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const s = sim.current;

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      s.t += dt;
      s.stepT += dt;

      // 1. Decide the target pose for this moment.
      let target: Pose;
      let gait: null | { cycle: number } = null;
      if (script && !s.done) {
        const step = script[s.step];
        if ("to" in step) {
          if (s.lastStep !== s.step) {
            // Choose the direction once, when the move begins.
            s.lastStep = s.step;
            const want = Math.sign(step.to - s.x) || 1;
            if (want !== s.faceTarget) { s.faceTarget = want; s.turning = 0.4; s.stepT = 0; }
          }
          if (s.turning > 0) {
            s.turning -= dt; s.stepT = 0;
            target = ACTIONS.idle(s.t);
          } else {
            gait = GAITS[step.a];
            target = ACTIONS[step.a](s.stepT);
            const passed = (step.to - s.x) * s.faceTarget <= 0;
            const half = ((s.stepT / gait.cycle) % 0.5) / 0.5;
            // A walk finishes on a balanced step; a run flows straight into the next move.
            if (passed && (step.a !== "walk" || Math.abs(half - 0.5) < 0.12)) { s.step++; s.stepT = 0; }
          }
        } else {
          target = ACTIONS[step.a](s.stepT, step.d);
          if (step.dist) s.x += s.faceTarget * step.dist * (dt / step.d);
          if (s.stepT >= step.d) { s.step++; s.stepT = 0; }
        }
        if (s.step >= script.length) {
          if (loop) { s.step = 0; s.lastStep = -1; s.stepT = 0; s.x = startX ?? width / 2; s.facing = 1; s.faceTarget = 1; s.stance = null; }
          else s.done = true;
        }
      } else {
        const local = s.t - actionStart.current;
        const name = actionRef.current;
        target = name === "jump" ? (local < 1.6 ? ACTIONS.jump(local, 1.6) : ACTIONS.cheer(local - 1.6)) : ACTIONS[name](local);
      }

      target = limit(target);

      // 2. Move every joint toward its target. Springs overshoot and settle; legs track tightly.
      (Object.keys(target) as (keyof Pose)[]).forEach((key) => {
        const f = FOLLOW[key];
        if ("rate" in f) {
          s.pose[key] = f.rate > 500 ? target[key] : s.pose[key] + (target[key] - s.pose[key]) * (1 - Math.exp(-f.rate * dt));
        } else {
          s.vel[key] += (f.k * (target[key] - s.pose[key]) - f.c * s.vel[key]) * dt;
          s.pose[key] += s.vel[key] * dt;
        }
      });
      s.facing += (s.faceTarget - s.facing) * (1 - Math.exp(-11 * dt));
      // Hands trail the forearms, so a swing ends with a small flick of the wrist.
      const lag = 1 - Math.exp(-16 * dt);
      s.handNear += (s.pose.nearSh + s.pose.nearEl + s.pose.nearWrist - s.handNear) * lag;
      s.handFar += (s.pose.farSh + s.pose.farEl + s.pose.farWrist - s.handFar) * lag;

      // 3. Keep the supporting foot planted: the body travels over the foot.
      if (gait) {
        const p = ((s.stepT / gait.cycle) % 1 + 1) % 1;
        const stance = p < 0.5 ? "near" : "far";
        const foot = solve(s.pose, s.facing)[stance].ankle.x * scale;
        if (stance !== s.stance) { s.plantX = s.x + foot; s.stance = stance; }
        s.x = s.plantX - foot;
      } else {
        s.stance = null;
      }

      setFrame((f) => (f + 1) % 1e6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [script, loop, scale, startX, width]);

  // ---- Draw ----
  const s = sim.current;
  const k = solve(s.pose, s.facing);
  const hipY = -k.lowest - s.pose.lift; // the lowest part of a foot rests on the ground unless airborne
  const groundY = height - 22;
  const line = (...p: { x: number; y: number }[]) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
  const limb = { fill: "none", strokeWidth: 7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const hand = (wrist: { x: number; y: number }, angle: number) => {
    const d = k.down(angle, LEN.hand);
    return { x: wrist.x + d.x, y: wrist.y + d.y };
  };

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label="Vedic" style={{ overflow: "visible", maxWidth: "100%" }}>
      {backdrop}
      <ellipse cx={s.x} cy={groundY + 2} rx={Math.max(14, 34 - s.pose.lift * 0.2) * scale} ry={5 * scale} fill={INK} opacity={0.13} />
      <g transform={`translate(${s.x.toFixed(2)} ${groundY}) scale(${scale}) translate(0 ${hipY.toFixed(2)})`}>
        {/* Far side first, in grey, for depth */}
        <polyline points={line(k.far.shoulder, k.far.elbow, k.far.wrist)} stroke={FAR} {...limb} />
        <polyline points={line(k.far.wrist, hand(k.far.wrist, s.handFar))} stroke={FAR} {...limb} strokeWidth={8} />
        <polyline points={line(k.far.hip, k.far.knee, k.far.ankle)} stroke={FAR} {...limb} />
        <polyline points={line(k.far.heel, k.far.toe)} stroke={FAR} {...limb} />

        {/* Spine, shoulders and pelvis */}
        <polyline points={line(k.far.hip, k.near.hip)} stroke={INK} {...limb} />
        <polyline points={line(...k.spine)} stroke={INK} {...limb} strokeWidth={8} />
        <polyline points={line(k.far.shoulder, k.near.shoulder)} stroke={INK} {...limb} />
        <polyline points={line(k.neck, k.neckTop, k.headC)} stroke={INK} {...limb} />
        <circle cx={k.headC.x} cy={k.headC.y} r={LEN.head} fill={INK} />

        {/* Near side on top */}
        <polyline points={line(k.near.hip, k.near.knee, k.near.ankle)} stroke={INK} {...limb} />
        <polyline points={line(k.near.heel, k.near.toe)} stroke={INK} {...limb} />
        <polyline points={line(k.near.shoulder, k.near.elbow, k.near.wrist)} stroke={INK} {...limb} />
        <polyline points={line(k.near.wrist, hand(k.near.wrist, s.handNear))} stroke={INK} {...limb} strokeWidth={8} />
      </g>
    </svg>
  );
}
