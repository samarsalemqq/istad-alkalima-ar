// صور النصوص العربية.
// ViroText لا يُشكّل الحروف العربية (تظهر منفصلة ومعكوسة)، لذلك نعرض كل نص
// كصورة PNG عبر ViroImage. الصور وقائمتها تُولَّد بالأمر: npm run labels
import { AR_LABELS } from "./arLabels.generated";

export type ArLabelKey = keyof typeof AR_LABELS;

/** خصائص ViroImage لنصٍّ ما بارتفاع معيّن بالمتر (العرض يُحسب تلقائيًا). */
export const arLabel = (key: ArLabelKey, heightMeters: number) => ({
  source: AR_LABELS[key].source,
  height: heightMeters,
  width: heightMeters * AR_LABELS[key].aspect,
});

export type WordLabelState = "idle" | "found" | "wrong";

const WORD_SUFFIX: Record<WordLabelState, string> = {
  idle: "",
  found: "_found",
  wrong: "_wrong",
};

/** صورة كلمة من data/words.json: عادية، خضراء (صحيحة)، أو حمراء (خاطئة). */
export const wordLabel = (wordId: string, state: WordLabelState, heightMeters: number) =>
  arLabel(`word_${wordId}${WORD_SUFFIX[state]}` as ArLabelKey, heightMeters);
