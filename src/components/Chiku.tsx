import { motion, type Variants } from "framer-motion";

export type ChikuPose = "idle" | "happy" | "pointing" | "thinking";

// Tiggy the Tiger is drawn as layered SVG parts so each part can move on its own.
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

  // Arm angles in degrees. Negative lifts the arm up outward.
  const leftArm = pose === "happy" ? 150 : 10;
  const rightArm = pose === "happy" ? -150 : pose === "pointing" ? -70 : -10;
  const headTilt = pose === "thinking" ? -10 : 0;

  return (
    <motion.svg
      viewBox="0 -30 240 310"
      width={size}
      height={(size * 310) / 240}
      role="img"
      aria-label="Tiggy the Tiger"
      initial={false}
      animate={pose === "happy" ? "happy" : "rest"}
      variants={hop}
    >
      <defs>
        <radialGradient id="body" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#F4A04A" />
          <stop offset="100%" stopColor="#E98B2E" />
        </radialGradient>
        <radialGradient id="cheek" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F7A8B8" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F7A8B8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scarf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3FC1B0" />
          <stop offset="100%" stopColor="#238F82" />
        </linearGradient>
      </defs>

      {/* Shadow */}
      <ellipse cx="120" cy="268" rx="72" ry="8" fill="#000" opacity="0.12" />

      {/* Body breathes */}
      <motion.g variants={breathe} animate="rest" style={{ originY: "260px" }}>
        <ellipse cx="120" cy="204" rx="62" ry="70" fill="url(#body)" stroke="#5A3A1E" strokeWidth="3" />
        <ellipse cx="120" cy="210" rx="36" ry="38" fill="#FFF3E0" opacity="0.9" />
        <ellipse cx="90" cy="268" rx="22" ry="11" fill="#E98B2E" stroke="#5A3A1E" strokeWidth="3" />
        <ellipse cx="150" cy="268" rx="22" ry="11" fill="#E98B2E" stroke="#5A3A1E" strokeWidth="3" />

        {/* Fun polka-dot dress */}
        <path d="M74 150 Q120 162 166 150 L190 262 Q120 276 50 262 Z" fill="#FF6FA5" stroke="#5A3A1E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M80 160 Q120 170 160 160" stroke="#FFD84D" strokeWidth="6" fill="none" strokeLinecap="round" />
        <circle cx="92" cy="200" r="6" fill="#FFF3E0" />
        <circle cx="120" cy="222" r="6" fill="#FFF3E0" />
        <circle cx="148" cy="200" r="6" fill="#FFF3E0" />
        <circle cx="106" cy="246" r="5" fill="#FFF3E0" />
        <circle cx="136" cy="246" r="5" fill="#FFF3E0" />
        <path d="M82 168 Q74 180 80 196" stroke="#FFF3E0" strokeWidth="3" fill="none" />
        {/* Arms: rotate from the shoulder using a CSS transform with a transition */}
        <g
          style={{
            transform: `rotate(${leftArm}deg)`,
            transformOrigin: "64px 190px",
            transformBox: "view-box",
            transition: "transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <ellipse cx="54" cy="210" rx="14" ry="32" fill="#E98B2E" stroke="#5A3A1E" strokeWidth="3" />
        </g>
        <g
          style={{
            transform: `rotate(${rightArm}deg)`,
            transformOrigin: "176px 190px",
            transformBox: "view-box",
            transition: "transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <ellipse cx="186" cy="210" rx="14" ry="32" fill="#E98B2E" stroke="#5A3A1E" strokeWidth="3" />
        </g>
      </motion.g>

      {/* Head with tilt */}
      <motion.g animate={{ rotate: headTilt }} transition={{ duration: 0.6 }} style={{ originX: "120px", originY: "120px" }}>
        {/* Ears (wiggle) */}
        <motion.g variants={earWiggle} animate="animate" style={{ originX: "92px", originY: "90px" }}>
          <circle cx="88" cy="56" r="20" fill="#F4A04A" stroke="#5A3A1E" strokeWidth="3" />
          <circle cx="88" cy="56" r="10" fill="#FFF3E0" />
        </motion.g>
        <motion.g variants={earWiggle} animate="animate" style={{ originX: "148px", originY: "90px" }}>
          <circle cx="152" cy="56" r="20" fill="#F4A04A" stroke="#5A3A1E" strokeWidth="3" />
          <circle cx="152" cy="56" r="10" fill="#FFF3E0" />
        </motion.g>

        {/* Head */}
        <ellipse cx="120" cy="120" rx="66" ry="58" fill="url(#body)" stroke="#5A3A1E" strokeWidth="3" />

        {/* Tiger stripes and white muzzle */}
        <path d="M120 66 L114 82 L120 84 L126 82 Z" fill="#5A3A1E" />
        <path d="M96 74 Q104 84 100 96" stroke="#5A3A1E" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M144 74 Q136 84 140 96" stroke="#5A3A1E" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M70 118 Q80 116 84 124" stroke="#5A3A1E" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M170 118 Q160 116 156 124" stroke="#5A3A1E" strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="120" cy="140" rx="30" ry="20" fill="#FFF3E0" />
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
        <ellipse cx="120" cy="134" rx="6" ry="4.5" fill="#3A2412" />
        <path d="M108 146 Q120 158 132 146" stroke="#3A2412" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </motion.g>

      {/* Scarf sits at the neck, drawn after the head so it shows */}
      <path d="M72 170 Q120 186 168 170 L162 186 Q120 200 78 186 Z" fill="url(#scarf)" />
      <rect x="150" y="182" width="14" height="30" rx="7" fill="#238F82" />
    </motion.svg>
  );
}
