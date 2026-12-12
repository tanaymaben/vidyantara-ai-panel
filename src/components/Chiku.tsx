import { motion, type Variants } from "framer-motion";

export type ChikuPose = "idle" | "happy" | "pointing" | "thinking";

// Chiku is drawn as layered SVG parts so each part can move on its own.
// Motion: breathing and blinking always run; ears wiggle now and then;
// the pose prop switches the arms and head for the lesson moment.
export function Chiku({ pose = "idle", size = 260 }: { pose?: ChikuPose; size?: number }) {
  const breathe: Variants = {
    rest: { scaleY: [1, 1.03, 1], transition: { duration: 3, repeat: Infinity, ease: "easeInOut" } },
  };
  const blink = {
    animate: { scaleY: [1, 1, 0.1, 1], transition: { duration: 4, repeat: Infinity, times: [0, 0.94, 0.97, 1] } },
  };
  const earWiggle = {
    animate: { rotate: [0, -6, 0, 4, 0], transition: { duration: 5, repeat: Infinity, times: [0, 0.1, 0.2, 0.3, 1] } },
  };
  const hop = {
    happy: { y: [0, -18, 0, -8, 0], transition: { duration: 1.2, repeat: 1 } },
  };

  const armRight = pose === "pointing" ? 0 : pose === "happy" ? -35 : 15;
  const headTilt = pose === "thinking" ? -10 : 0;

  return (
    <motion.svg
      viewBox="0 0 240 280"
      width={size}
      height={(size * 280) / 240}
      role="img"
      aria-label="Chiku the Bunny"
      initial={false}
      animate={pose === "happy" ? "happy" : "rest"}
      variants={hop}
    >
      <defs>
        <radialGradient id="body" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="100%" stopColor="#EFE4D0" />
        </radialGradient>
        <radialGradient id="cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F7A8B8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F7A8B8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scarf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F08A3E" />
          <stop offset="100%" stopColor="#D66A22" />
        </linearGradient>
      </defs>

      {/* Shadow */}
      <ellipse cx="120" cy="268" rx="72" ry="8" fill="#000" opacity="0.12" />

      {/* Body breathes */}
      <motion.g variants={breathe} animate="rest" style={{ originY: "260px" }}>
        <ellipse cx="120" cy="190" rx="70" ry="72" fill="url(#body)" stroke="#B9A98A" strokeWidth="3" />
        {/* Tummy */}
        <ellipse cx="120" cy="205" rx="38" ry="40" fill="#FFFFFF" opacity="0.7" />
        {/* Feet */}
        <ellipse cx="88" cy="255" rx="22" ry="11" fill="#EFE4D0" stroke="#B9A98A" strokeWidth="3" />
        <ellipse cx="152" cy="255" rx="22" ry="11" fill="#EFE4D0" stroke="#B9A98A" strokeWidth="3" />

        {/* Scarf */}
        <path d="M62 128 Q120 150 178 128 L172 146 Q120 166 68 146 Z" fill="url(#scarf)" />
        <rect x="150" y="140" width="16" height="36" rx="8" fill="#D66A22" />

        {/* Arms */}
        <motion.g
          animate={{ rotate: armRight }}
          transition={{ type: "spring", stiffness: 120, damping: 12 }}
          style={{ originX: "170px", originY: "190px" }}
        >
          <ellipse cx="180" cy="200" rx="13" ry="30" fill="#EFE4D0" stroke="#B9A98A" strokeWidth="3" />
        </motion.g>
        <ellipse cx="60" cy="200" rx="13" ry="30" fill="#EFE4D0" stroke="#B9A98A" strokeWidth="3" />
      </motion.g>

      {/* Head with tilt */}
      <motion.g animate={{ rotate: headTilt }} transition={{ duration: 0.6 }} style={{ originX: "120px", originY: "120px" }}>
        {/* Ears (wiggle) */}
        <motion.g variants={earWiggle} animate="animate" style={{ originX: "95px", originY: "90px" }}>
          <ellipse cx="92" cy="50" rx="18" ry="58" fill="#FFFDF7" stroke="#B9A98A" strokeWidth="3" />
          <ellipse cx="92" cy="50" rx="9" ry="42" fill="#F7B6C2" />
        </motion.g>
        <motion.g variants={earWiggle} animate="animate" style={{ originX: "148px", originY: "90px" }}>
          <ellipse cx="148" cy="50" rx="18" ry="58" fill="#FFFDF7" stroke="#B9A98A" strokeWidth="3" />
          <ellipse cx="148" cy="50" rx="9" ry="42" fill="#F7B6C2" />
        </motion.g>

        {/* Head */}
        <ellipse cx="120" cy="120" rx="66" ry="58" fill="url(#body)" stroke="#B9A98A" strokeWidth="3" />

        {/* Cheeks */}
        <circle cx="82" cy="138" r="13" fill="url(#cheek)" />
        <circle cx="158" cy="138" r="13" fill="url(#cheek)" />

        {/* Eyes with blink */}
        <motion.g variants={blink} animate="animate" style={{ originY: "118px" }}>
          <ellipse cx="96" cy="118" rx="9" ry="11" fill="#2B2B2B" />
          <ellipse cx="144" cy="118" rx="9" ry="11" fill="#2B2B2B" />
          <circle cx="99" cy="114" r="3.2" fill="#FFFFFF" />
          <circle cx="147" cy="114" r="3.2" fill="#FFFFFF" />
        </motion.g>

        {/* Nose and smile */}
        <ellipse cx="120" cy="136" rx="5" ry="4" fill="#E88C9A" />
        <path d="M108 146 Q120 158 132 146" stroke="#2B2B2B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </motion.g>
    </motion.svg>
  );
}
