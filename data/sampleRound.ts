import { WORDS, type Word } from "./words";

// جولة العرض: خمسة أسئلة ثابتة (بطول الجولة ROUND_SIZE) لطلاب الابتدائي، ولكل سؤال ثلاث كلمات خاصة به.
// نص السؤال هو حقل "definition" للكلمة المطلوبة في data/words.json.
// لتغيير الأسئلة: عدّل المعرّفات هنا.
const SAMPLE: { target: string; others: [string, string] }[] = [
  { target: "saghir", others: ["taweel", "qawi"] }, // ما ضدّ كلمة «كبير»؟
  { target: "barid", others: ["jameel", "saree"] }, // ما ضدّ كلمة «حارّ»؟
  { target: "tuffah", others: ["jazar", "khubz"] }, // أيّها فاكهة؟
  { target: "saree", others: ["qawi", "jameel"] }, // ما ضدّ كلمة «بطيء»؟
  { target: "jazar", others: ["tuffah", "khubz"] }, // أيّها من الخُضار؟
];

const byId = (id: string): Word => {
  const word = WORDS.find((w) => w.id === id);
  if (!word) throw new Error(`sampleRound: unknown word id "${id}"`);
  return word;
};

export type SampleQuestion = { target: Word; choices: Word[] };

export const SAMPLE_QUESTIONS: SampleQuestion[] = SAMPLE.map((q) => ({
  target: byId(q.target),
  choices: [q.target, ...q.others].map(byId),
}));
