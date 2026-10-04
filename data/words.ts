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

/** يختار `count` كلمات عشوائية مختلفة. */
export const pickRandomWords = (count: number): Word[] => {
  const pool = [...WORDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
};
