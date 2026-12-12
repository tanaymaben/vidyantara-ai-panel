// Months of the Year, KG-II. English and Hindi names are standard transliterations.
// Each month is one step; the app shows them as a grid and Chiku reads them out.
import { LessonSchema, type Lesson } from "../engine/schema";

const months = [
  ["January", "जनवरी"], ["February", "फ़रवरी"], ["March", "मार्च"], ["April", "अप्रैल"],
  ["May", "मई"], ["June", "जून"], ["July", "जुलाई"], ["August", "अगस्त"],
  ["September", "सितंबर"], ["October", "अक्टूबर"], ["November", "नवंबर"], ["December", "दिसंबर"],
];

const raw = {
  id: "months-kg2",
  level: "PS3",
  topic: "Months of the Year",
  steps: months.map(([en, hi], i) => ({
    id: en.toLowerCase(),
    title: en.toUpperCase(),
    hindi: hi,
    text: `${en} is month number ${i + 1}. Can you say it with me?`,
    image: `/lessons/months/${String(i + 1).padStart(2, "0")}.png`,
    pose: "pointing" as const,
  })),
};

export const monthsKg2: Lesson = LessonSchema.parse(raw);
