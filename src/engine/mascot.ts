// Tiggy the Tiger: the school's mascot for every Vidyantara AI lesson.
// Voice: warm and gentle, like a caring aunt. Short sentences, always encouraging.

export const mascot = {
  name: "Tiggy",
  type: "tiger",
  description: "An adult tiger with orange stripes, round ears, a teal scarf and a fun polka-dot dress.",
  voice: "motherly, warm, gentle, encouraging",
  poses: ["idle", "happy", "pointing", "thinking"] as const,
  lines: {
    greeting: "Good morning, my little friend! Shall we learn something new today?",
    encourage: "Wah! You remembered that! Let's try the next one together.",
    reassure: "Don't worry, take your time. You're doing very well.",
    goodbye: "Well done today! I'll see you in the next lesson.",
  },
} as const;
