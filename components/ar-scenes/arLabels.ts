// ViroText لا يُشكّل الحروف العربية (تظهر منفصلة ومعكوسة)، لذلك نعرض كل نص
// كصورة PNG عبر ViroImage. الصور وقائمتها تُولَّد بالأمر: npm run labels
import { AR_LABELS } from "./arLabels.generated";

export type ArLabelKey = keyof typeof AR_LABELS;

export const arLabel = (key: ArLabelKey, heightMeters: number) => ({
  source: AR_LABELS[key].source,
  height: heightMeters,
  width: heightMeters * AR_LABELS[key].aspect,
});

/** حالة صورة الكلمة: عادية، خضراء (صحيحة)، أو حمراء (خاطئة) */
export type WordLabelState = "idle" | "found" | "wrong";
