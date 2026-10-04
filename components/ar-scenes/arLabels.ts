// صور النصوص العربية.
// ViroText لا يُشكّل الحروف العربية (تظهر منفصلة ومعكوسة)، لذلك نعرض كل نص
// كصورة PNG جاهزة عبر ViroImage. `aspect` = العرض ÷ الارتفاع لكل صورة.
export const AR_LABELS = {
  word_lugha: { source: require("../../assets/words/word_lugha.png"), aspect: 1.346 },
  word_lugha_found: { source: require("../../assets/words/word_lugha_found.png"), aspect: 1.346 },
  ui_back: { source: require("../../assets/words/ui_back.png"), aspect: 1.624 },
  ui_hint: { source: require("../../assets/words/ui_hint.png"), aspect: 8.206 },
  ui_scan: { source: require("../../assets/words/ui_scan.png"), aspect: 7.878 },
  ui_tap: { source: require("../../assets/words/ui_tap.png"), aspect: 6.709 },
  ui_welldone: { source: require("../../assets/words/ui_welldone.png"), aspect: 2.38 },
  ui_title: { source: require("../../assets/words/ui_title.png"), aspect: 3.471 },
} as const;

export type ArLabelKey = keyof typeof AR_LABELS;

/** خصائص ViroImage لنصٍّ ما بارتفاع معيّن بالمتر (العرض يُحسب تلقائيًا). */
export const arLabel = (key: ArLabelKey, heightMeters: number) => ({
  source: AR_LABELS[key].source,
  height: heightMeters,
  width: heightMeters * AR_LABELS[key].aspect,
});
