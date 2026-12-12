// DRAFT content: the six fruit names are taken from the existing decks
// (Nursery and KG-I fruit decks). Confirm the list and the facts for KG-II
// before this goes in front of children.
import { LessonSchema, type Lesson } from "../engine/schema";

const raw = {
  id: "fruits-kg2",
  level: "PS3",
  topic: "Fruits",
  steps: [
    { id: "intro", title: "FRUITS", text: "Let's meet some fruits!", pose: "happy", image: "/lessons/fruits/intro.png" },
    { id: "apple", title: "APPLE", hindi: "सेब", text: "Apples are red and sweet.", pose: "pointing", image: "/lessons/fruits/apple.png" },
    { id: "mango", title: "MANGO", hindi: "आम", text: "Mangoes are yellow and juicy.", pose: "pointing", image: "/lessons/fruits/mango.png" },
    { id: "banana", title: "BANANA", hindi: "केला", text: "Bananas grow in bunches.", pose: "pointing", image: "/lessons/fruits/banana.png" },
    { id: "orange", title: "ORANGE", hindi: "संतरा", text: "Oranges are round and tangy.", pose: "pointing", image: "/lessons/fruits/orange.png" },
    { id: "grapes", title: "GRAPES", hindi: "अंगूर", text: "Grapes grow in bunches too.", pose: "pointing", image: "/lessons/fruits/grapes.png" },
    { id: "papaya", title: "PAPAYA", hindi: "पपीता", text: "Papayas are long and orange inside.", pose: "pointing", image: "/lessons/fruits/papaya.png" },
  ],
};

export const fruitsKg2: Lesson = LessonSchema.parse(raw);
