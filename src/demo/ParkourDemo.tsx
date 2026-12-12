import { VedicActor, type ScriptStep } from "../components/VedicActor";

// A short parkour course: vault a box, bound, front flip into a roll,
// slide under a bar, a standing backflip, then back through the course.
const W = 1320, H = 360, GROUND = H - 22;
const BOX = { x: 280, w: 56, h: 46 };
const BAR = { x: 1050, w: 84, clear: 114 };

const course: ScriptStep[] = [
  { a: "sprint", to: BOX.x - 75 }, { a: "vault", d: 0.62, dist: 150 },
  { a: "sprint", to: 400 }, { a: "leap", d: 0.6, dist: 150 },
  { a: "sprint", to: 600 }, { a: "frontflip", d: 0.8, dist: 140 }, { a: "tumble", d: 0.55, dist: 100 },
  { a: "sprint", to: BAR.x - 130 }, { a: "slide", d: 1.05, dist: 265 },
  { a: "sprint", to: 1240 }, { a: "idle", d: 0.35 }, { a: "backflip", d: 1.0 }, { a: "cheer", d: 1.0 },
  // The way back: under the bar and over the box again, facing the other way.
  { a: "sprint", to: BAR.x + 130 }, { a: "slide", d: 1.05, dist: 265 },
  { a: "sprint", to: BOX.x + 75 }, { a: "vault", d: 0.62, dist: 150 },
  { a: "sprint", to: -90 },
];

export function ParkourDemo({ loop = true }: { loop?: boolean }) {
  const scenery = (
    <g>
      <rect x={0} y={GROUND} width={W} height={H - GROUND} fill="#EADCC2" />
      <rect x={BOX.x - BOX.w / 2} y={GROUND - BOX.h} width={BOX.w} height={BOX.h} rx={4} fill="#D9A441" stroke="#1E1E1E" strokeWidth={4} />
      <rect x={BAR.x - BAR.w / 2} y={GROUND - BAR.clear - 14} width={BAR.w} height={14} rx={4} fill="#4BA3C7" stroke="#1E1E1E" strokeWidth={4} />
      <line x1={BAR.x - BAR.w / 2 + 8} y1={0} x2={BAR.x - BAR.w / 2 + 8} y2={GROUND - BAR.clear - 14} stroke="#1E1E1E" strokeWidth={4} />
      <line x1={BAR.x + BAR.w / 2 - 8} y1={0} x2={BAR.x + BAR.w / 2 - 8} y2={GROUND - BAR.clear - 14} stroke="#1E1E1E" strokeWidth={4} />
    </g>
  );
  return (
    <div style={{ width: W, height: H, background: "#FFF8EC", overflow: "hidden" }}>
      <VedicActor width={W} height={H} scale={1} script={course} startX={-60} loop={loop} backdrop={scenery} />
    </div>
  );
}
