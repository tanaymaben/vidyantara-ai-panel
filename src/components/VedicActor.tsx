import { useEffect, useRef, useState } from "react";
import { ACTIONS, LEN, RATE, RUN, WALK, base, solve, type ActionName, type Pose } from "../engine/vedicRig";

export type ScriptStep =
  | { a: "walk" | "run"; to: number }
  | { a: Exclude<ActionName, "walk" | "run">; d: number };

type Props = {
  width?: number;
  height?: number;
  scale?: number;
  /** Play one action on the spot (used inside lessons). */
  action?: Exclude<ActionName, "walk" | "run">;
  /** Or play a sequence of moves across the stage. */
  script?: ScriptStep[];
  startX?: number;
  loop?: boolean;
};

const INK = "#2B2B2B";
const FAR = "#8C8C8C";

export function VedicActor({ width = 240, height = 260, scale = 1, action = "idle", script, startX, loop = true }: Props) {
  const [, setFrame] = useState(0);
  const actionRef = useRef(action);
  const actionStart = useRef(0);
  const sim = useRef({
    t: 0, x: startX ?? width / 2, facing: 1, faceTarget: 1,
    pose: base(), step: 0, lastStep: -1, stepT: 0, turning: 0,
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
            if (want !== s.faceTarget) { s.faceTarget = want; s.turning = 0.38; s.stepT = 0; }
          }
          if (s.turning > 0) {
            s.turning -= dt; s.stepT = 0;
            target = ACTIONS.idle(s.t);
          } else {
            gait = step.a === "walk" ? WALK : RUN;
            target = ACTIONS[step.a](s.stepT);
            const passed = (step.to - s.x) * s.faceTarget <= 0;
            const half = ((s.stepT / gait.cycle) % 0.5) / 0.5;
            if (passed && Math.abs(half - 0.5) < 0.12) { s.step++; s.stepT = 0; }
          }
        } else {
          target = step.a === "jump" ? ACTIONS.jump(s.stepT, step.d) : ACTIONS[step.a](s.stepT);
          if (s.stepT >= step.d) { s.step++; s.stepT = 0; }
        }
        if (s.step >= script.length) {
          if (loop) { s.step = 0; s.lastStep = -1; s.stepT = 0; s.x = startX ?? width / 2; s.facing = 1; s.faceTarget = 1; s.stance = null; }
          else s.done = true;
        }
      } else {
        const local = s.t - actionStart.current;
        const name = actionRef.current;
        target = name === "jump" ? (local < 1.5 ? ACTIONS.jump(local, 1.5) : ACTIONS.cheer(local - 1.5)) : ACTIONS[name](local);
      }

      // 2. Ease every joint toward its target at its own rate (follow-through).
      (Object.keys(target) as (keyof Pose)[]).forEach((k) => {
        const rate = RATE[k];
        s.pose[k] = rate > 500 ? target[k] : s.pose[k] + (target[k] - s.pose[k]) * (1 - Math.exp(-rate * dt));
      });
      s.facing += (s.faceTarget - s.facing) * (1 - Math.exp(-11 * dt));

      // 3. Keep the supporting foot planted: the body moves over the foot, not the foot under the body.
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
  const pts = solve(s.pose, s.facing);
  const lowest = Math.max(pts.near.ankle.y, pts.far.ankle.y);
  const hipY = -(lowest + 4) - s.pose.lift; // feet rest on the ground unless airborne
  const groundY = height - 22;

  const foot = (ankle: { x: number; y: number }) => {
    const clearance = Math.max(0, lowest + s.pose.lift - ankle.y) + s.pose.lift;
    const pitch = Math.min(55, clearance * 2.6) * (Math.PI / 180);
    return { x: ankle.x + s.facing * Math.cos(pitch) * LEN.foot, y: ankle.y + Math.sin(pitch) * LEN.foot };
  };
  const line = (...p: { x: number; y: number }[]) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
  const limb = { fill: "none", strokeWidth: 6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  const blink = s.t % 3.7 < 0.12;
  const eyeShift = s.facing * s.pose.look * 6;
  const headTurn = s.facing * (s.pose.torso + s.pose.head);
  const h = pts.headC;
  const smile = s.pose.smile;
  const open = s.pose.open;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label="Vedic" style={{ overflow: "visible", maxWidth: "100%" }}>
      <ellipse cx={s.x} cy={groundY + 2} rx={(34 - s.pose.lift * 0.18) * scale} ry={5 * scale} fill={INK} opacity={0.13} />
      <g transform={`translate(${s.x.toFixed(2)} ${groundY}) scale(${scale}) translate(0 ${hipY.toFixed(2)})`}>
        {/* Far side first, in grey, for depth */}
        <polyline points={line(pts.shoulder, pts.far.elbow, pts.far.wrist)} stroke={FAR} {...limb} />
        <circle cx={pts.far.wrist.x} cy={pts.far.wrist.y} r={4} fill={FAR} />
        <polyline points={line(pts.hip, pts.far.knee, pts.far.ankle, foot(pts.far.ankle))} stroke={FAR} {...limb} />

        <polyline points={line(pts.hip, pts.shoulder)} stroke={INK} {...limb} />
        <polyline points={line(pts.hip, pts.near.knee, pts.near.ankle, foot(pts.near.ankle))} stroke={INK} {...limb} />

        {/* Head and face */}
        <g transform={`rotate(${headTurn.toFixed(2)} ${h.x.toFixed(2)} ${h.y.toFixed(2)})`}>
          <circle cx={h.x} cy={h.y} r={LEN.head} fill="#FFFFFF" stroke={INK} strokeWidth={6} />
          {blink ? (
            <>
              <line x1={h.x + eyeShift - 9} y1={h.y - 3} x2={h.x + eyeShift - 4} y2={h.y - 3} stroke={INK} strokeWidth={3} strokeLinecap="round" />
              <line x1={h.x + eyeShift + 4} y1={h.y - 3} x2={h.x + eyeShift + 9} y2={h.y - 3} stroke={INK} strokeWidth={3} strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx={h.x + eyeShift - 6.5} cy={h.y - 3} r={3} fill={INK} />
              <circle cx={h.x + eyeShift + 6.5} cy={h.y - 3} r={3} fill={INK} />
            </>
          )}
          {open > 0.25 ? (
            <ellipse cx={h.x + eyeShift} cy={h.y + 9} rx={5} ry={1.5 + open * 4} fill={INK} />
          ) : (
            <path d={`M${h.x + eyeShift - 7} ${h.y + 7} Q${h.x + eyeShift} ${h.y + 7 + 8 * smile} ${h.x + eyeShift + 7} ${h.y + 7}`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          )}
        </g>

        <polyline points={line(pts.shoulder, pts.near.elbow, pts.near.wrist)} stroke={INK} {...limb} />
        <circle cx={pts.near.wrist.x} cy={pts.near.wrist.y} r={4} fill={INK} />
      </g>
    </svg>
  );
}
