import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { VedicActor } from "./components/VedicActor";

type VedicPose = "idle" | "happy" | "pointing" | "thinking";
const poseAction = { idle: "idle", happy: "jump", pointing: "point", thinking: "think" } as const;
import { monthsKg2 } from "./content/months-kg2";

// Anime-inspired theme: bold outlines, bright cel colours, sparkles and speed lines.
const colours = ["#FF8FA3", "#FFB347", "#FFD84D", "#8BE28B", "#6EC6FF", "#B39DFF"];

function speak(text: string, muted: boolean) {
  if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    u.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // Sound is optional; the lesson works without it.
  }
}

export default function App() {
  const steps = monthsKg2.steps;
  const [active, setActive] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [pose, setPose] = useState<VedicPose>("idle");

  const choose = (i: number) => {
    setActive(i);
    setPose("happy");
    speak(steps[i].text, muted);
    setTimeout(() => setPose("idle"), 2600);
  };

  return (
    <div style={{ minHeight: "100vh", background: "radial-gradient(circle at 50% 0%, #FFF6DA, #FFE3C2)", fontFamily: "system-ui, sans-serif", padding: "16px", boxSizing: "border-box" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: 900, margin: "0 auto 12px" }}>
        <h1 style={{ margin: 0, fontSize: 28, color: "#2B2B2B", textShadow: "2px 2px 0 #FFD84D" }}>{monthsKg2.topic}</h1>
        <button
          onClick={() => setMuted((m) => !m)}
          aria-pressed={!muted}
          style={{ minWidth: 88, minHeight: 56, borderRadius: 28, border: "3px solid #2B2B2B", background: "#FFF", fontSize: 18, fontWeight: 700, cursor: "pointer" }}
        >
          {muted ? "Sound off" : "Sound on"}
        </button>
      </header>

      <main style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center", alignItems: "flex-start", maxWidth: 900, margin: "0 auto", boxSizing: "border-box", width: "100%" }}>
        <div style={{ width: 240, textAlign: "center" }}>
          <VedicActor action={poseAction[pose]} width={240} height={280} scale={1.05} />
          <AnimatePresence mode="wait">
            <motion.div
              key={active ?? "hello"}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              style={{ background: "#FFF", border: "3px solid #2B2B2B", borderRadius: 18, padding: 12, fontSize: 18, color: "#2B2B2B" }}
            >
              {active === null ? "Hello! Tap a month to learn it." : steps[active].text}
            </motion.div>
          </AnimatePresence>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, width: "min(560px, 100%)", boxSizing: "border-box" }}>
          {steps.map((s, i) => (
            <motion.button
              key={s.id}
              onClick={() => choose(i)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92, rotate: -2 }}
              animate={active === i ? { scale: [1, 1.12, 1] } : { scale: 1 }}
              transition={{ duration: 0.4 }}
              style={{
                minHeight: 92, borderRadius: 22, border: "3px solid #2B2B2B", cursor: "pointer",
                background: colours[i % colours.length], boxShadow: "4px 4px 0 #2B2B2B",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 700, color: "#2B2B2B" }}>{i + 1}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: "#2B2B2B", whiteSpace: "nowrap" }}>{s.title}</span>
              <span style={{ fontSize: 16, color: "#2B2B2B" }}>{s.hindi}</span>
            </motion.button>
          ))}
        </div>
      </main>
    </div>
  );
}
