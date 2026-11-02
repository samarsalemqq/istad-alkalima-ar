import wordsJson from "./words.json";

export type Word = {
  /** معرّف لاتيني فريد، يُستخدم في أسماء ملفات الصور */
  id: string;
  /** الكلمة كما تظهر للّاعب (بالتشكيل) */
  word: string;
  /** التعريف الذي سيُعرض كسؤال */
  definition: string;
};

// لإضافة كلمة: أضيفيها في words.json ثم شغّلي `npm run labels` لتوليد صورتها.
export const WORDS: Word[] = wordsJson;
