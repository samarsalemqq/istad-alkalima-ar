// ألوان اللعبة مأخوذة من دوائر الأرض نفسها (assets/images/circle_*.png)
export const COLORS = {
  sky: "#E6F1FF",
  ink: "#1B1A4B",
  inkSoft: "rgba(27,26,75,0.68)",
  /** خلفية بطاقات الواجهة فوق الكاميرا */
  glass: "rgba(27,26,75,0.84)",
  sun: "#FFC83D",
  ringOrange: "#F97316",
  ringBlue: "#3B82F6",
  ringPurple: "#A855F7",
  correct: "#22C55E",
  wrong: "#EF4444",
  white: "#FFFFFF",
} as const;

export const RINGS = [COLORS.ringOrange, COLORS.ringBlue, COLORS.ringPurple] as const;

export const FONT = "Tajawal-Bold";
