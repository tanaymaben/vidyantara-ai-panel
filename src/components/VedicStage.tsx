import { useEffect, useState } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import { Vedic, type VedicPose } from "./Vedic";

// Vedic travels across the stage through a sequence of movements:
// walk, hop, skip, spin, point, jump and cheer, then walk off.
// Each step is an awaited animation, so the order stays fixed.
export function VedicStage({ width = 420, height = 300, size = 160 }: { width?: number; height?: number; size?: number }) {
  const x = useMotionValue(-size);
  const y = useMotionValue(0);
  const rotate = useMotionValue(0);
  const [pose, setPose] = useState<VedicPose>("idle");
  const [running, setRunning] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

    async function run() {
      x.set(-size); y.set(0); rotate.set(0);
      setPose("idle");

      // 1. Walk in with a gentle bob
      await Promise.all([
        animate(x, width * 0.25, { duration: 1.8, ease: "linear" }),
        animate(y, [0, -8, 0, -8, 0], { duration: 1.8, ease: "easeInOut" }),
      ]);
      if (cancelled) return;

      // 2. Point at the fruit
      setPose("pointing");
      await wait(900);
      if (cancelled) return;
      setPose("idle");

      // 3. Hop forward
      await Promise.all([
        animate(x, width * 0.45, { duration: 0.9, ease: "easeOut" }),
        animate(y, [0, -70, 0], { duration: 0.9, ease: "easeOut" }),
      ]);
      if (cancelled) return;

      // 4. Skip: two small hops while moving on
      await Promise.all([
        animate(x, width * 0.62, { duration: 1.1, ease: "linear" }),
        animate(y, [0, -28, 0, -28, 0], { duration: 1.1, ease: "easeInOut" }),
      ]);
      if (cancelled) return;

      // 5. Spin on the spot
      await animate(rotate, 360, { duration: 1.2, ease: "easeInOut" });
      rotate.set(0);
      if (cancelled) return;

      // 6. Jump and cheer
      setPose("happy");
      await animate(y, [0, -90, 0], { duration: 1, ease: "easeOut" });
      if (cancelled) return;
      setPose("idle");

      // 7. Walk off to the right
      await Promise.all([
        animate(x, width + size, { duration: 1.8, ease: "linear" }),
        animate(y, [0, -8, 0, -8, 0], { duration: 1.8, ease: "easeInOut" }),
      ]);
      if (!cancelled) setRunning(false);
    }

    run();
    return () => { cancelled = true; };
  }, [x, y, rotate, width, size]);

  return (
    <div style={{ position: "relative", width, height, overflow: "hidden" }} aria-live="polite">
      <motion.div style={{ position: "absolute", left: 0, top: height - size - 20, x, y, rotate }}>
        <Vedic pose={pose} size={size} />
      </motion.div>
      {!running && <span style={{ position: "absolute", bottom: 4, right: 8, fontSize: 12 }}>done</span>}
    </div>
  );
}
