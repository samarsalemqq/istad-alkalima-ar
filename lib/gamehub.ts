import { createSdk, type Question } from "@ksaa-nlp/gamehub-react-native-sdk";

// رابط منصة GameHub (يشمل /api)
export const GAMEHUB_API_URL = "https://games.ksaa.gov.sa/api";

// مؤقتًا: أسئلة لعبة «rocket» للتجربة (قراءة فقط) حتى تُسجَّل «اصطد الكلمة» في المنصة.
// بعد التسجيل: ضع هنا الـslug الخاص باللعبة.
export const GAME_SLUG = "rocket";

// إرسال النقاط معطّل حتى يكون للعبة slug خاص بها، حتى لا تُسجَّل نقاط في لعبة أخرى
export const SCORES_ENABLED = false;

export const gamehub = createSdk({
  apiBaseUrl: GAMEHUB_API_URL,
  gameSlug: GAME_SLUG,
  requestTimeoutMs: 8000,
});

/** أسئلة من المنصة؛ ترجع قائمة فارغة عند انقطاع الإنترنت أو أي خطأ */
export function fetchQuestions(limit: number): Promise<Question[]> {
  return gamehub.getQuestions({ limit });
}
