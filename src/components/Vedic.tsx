import { motion } from "framer-motion";

export type VedicPose = "idle" | "happy" | "pointing" | "thinking";

// Vedic is a stick figure: simple round head, line body, limbs drawn as strokes.
// Motion: a gentle bob and a blink always run; the pose prop changes the arms and head.
export function Vedic({ pose = "idle", size = 220 }: { pose?: VedicPose; size?: number }) {
  const ink = "#2B2B2B";
  const stroke = { stroke: ink, strokeWidth: 6, strokeLinecap: "round" as const, fill: "none" };

  // Arm endpoints (shoulder at 120,120). Happy: both up. Pointing: right arm out. Thinking: right hand to chin.
  const leftArm = pose === "happy" ? "M120 120 L84 80" : "M120 120 L92 160";
  const rightArm =
    pose === "happy" ? "M120 120 L156 80" :
    pose === "pointing" ? "M120 120 L186 112" :
    pose === "thinking" ? "M120 120 L138 146" :
    "M120 120 L148 160";
  const headTilt = pose === "thinking" ? -8 : 0;

  return (
    <motion.svg
      viewBox="0 0 240 280"
      width={size}
      height={(size * 280) / 240}
      role="img"
      aria-label="Vedic the stick figure"
      initial={false}
      animate={{ y: [0, -4, 0] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
    >
      <ellipse cx="120" cy="268" rx="60" ry="7" fill={ink} opacity="0.12" />

      <path d="M120 96 L120 190" {...stroke} />
      <path d="M120 190 L96 262" {...stroke} />
      <path d="M120 190 L144 262" {...stroke} />

      <motion.path d={leftArm} {...stroke} animate={{ d: leftArm }} transition={{ type: "spring", stiffness: 140, damping: 14 }} />
      <motion.path d={rightArm} {...stroke} animate={{ d: rightArm }} transition={{ type: "spring", stiffness: 140, damping: 14 }} />

      <motion.g animate={{ rotate: headTilt }} transition={{ duration: 0.6 }} style={{ originX: "120px", originY: "70px" }}>
        <circle cx="120" cy="70" r="26" fill="#FFFFFF" stroke={ink} strokeWidth="6" />
        <motion.g
          animate={{ scaleY: [1, 1, 0.1, 1] }}
          transition={{ duration: 4, repeat: Infinity, times: [0, 0.94, 0.97, 1] }}
          style={{ originY: "66px" }}
        >
          <circle cx="111" cy="66" r="3.5" fill={ink} />
          <circle cx="129" cy="66" r="3.5" fill={ink} />
        </motion.g>
        {pose === "thinking" ? (
          <path d="M112 82 L128 82" {...stroke} strokeWidth={4} />
        ) : (
          <path d="M111 80 Q120 88 129 80" {...stroke} strokeWidth={4} />
        )}
      </motion.g>
    </motion.svg>
  );
}
