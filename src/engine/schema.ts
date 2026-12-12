import { z } from "zod";

// One lesson step: a card the character talks through.
export const StepSchema = z.object({
  id: z.string(),
  title: z.string(),              // large heading on screen, e.g. "APPLE"
  text: z.string(),               // short line shown and spoken
  hindi: z.string().optional(),   // Hindi label, Unicode only (no legacy fonts)
  image: z.string(),              // path under /public/lessons/...
  audio: z.string().optional(),   // optional narration clip
  pose: z.enum(["idle", "happy", "pointing", "thinking"]).default("idle"),
});

// A topic lesson, e.g. "Fruits" for KG-II.
export const LessonSchema = z.object({
  id: z.string(),                 // e.g. "fruits-kg2"
  level: z.enum(["PS1", "PS2", "PS3"]),
  topic: z.string(),
  steps: z.array(StepSchema).min(1),
});

export type Step = z.infer<typeof StepSchema>;
export type Lesson = z.infer<typeof LessonSchema>;
