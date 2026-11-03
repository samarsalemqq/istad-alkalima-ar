import type { ImageSourcePropType } from "react-native";
import type { Question } from "@ksaa-nlp/gamehub-react-native-sdk";
import { AR_LABELS } from "@/components/ar-scenes/arLabels.generated";
import type { WordLabelState } from "@/components/ar-scenes/arLabels";
import { SAMPLE_QUESTIONS } from "@/data/sampleRound";

/** صورة نص لمشهد الـAR، ونسبة عرضها إلى ارتفاعها */
export type ArImage = { source: ImageSourcePropType; aspect: number };

/** خيار في دائرة: نصه وصوره الثلاث (عادي، صحيح، خطأ) */
export type Choice = { id: string; text: string; labels: Record<WordLabelState, ArImage> };

export type RoundQuestion = { id: string; prompt: ArImage; choices: Choice[]; correctId: string };

/** سؤال من المنصة قبل توليد صوره */
export type QuestionDraft = { id: string; prompt: string; choices: string[]; answer: string };

export type LabelStyle = "definition" | WordLabelState;
export type LabelSpec = { key: string; text: string; style: LabelStyle };

export const ROUND_SIZE = 5;
const CHOICE_COUNT = 3;
// الجواب يظهر فوق دائرة؛ الأجوبة الطويلة لا تناسبها
const MAX_ANSWER_LENGTH = 16;
const STATES: WordLabelState[] = ["idle", "found", "wrong"];

const shuffle = <T,>(items: T[]): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * يحوّل أسئلة المنصة إلى أسئلة بثلاثة خيارات.
 * إذا لم يكن للسؤال خيارات، تُؤخذ الخيارات الخاطئة من أجوبة الأسئلة الأخرى.
 */
export function draftsFromServer(questions: Question[]): QuestionDraft[] {
  const usable = questions.filter((q) => {
    const answer = q.answer?.trim() ?? "";
    return q.prompt?.trim() && answer && answer.length <= MAX_ANSWER_LENGTH;
  });
  const pool = [...new Set(usable.map((q) => q.answer.trim()))];
  // الجولة دائمًا ROUND_SIZE أسئلة؛ إذا لم تكفِ أسئلة المنصة نستخدم الأسئلة التجريبية
  if (usable.length < ROUND_SIZE || pool.length < CHOICE_COUNT) return [];

  return usable.slice(0, ROUND_SIZE).map((q) => {
    const answer = q.answer.trim();
    const own = (q.choices ?? []).map((c) => c.trim()).filter((c) => c && c !== answer);
    const others = own.length >= CHOICE_COUNT - 1 ? own : pool.filter((a) => a !== answer);
    const wrong = shuffle([...new Set(others)]).slice(0, CHOICE_COUNT - 1);
    return { id: q.id, prompt: q.prompt.trim(), answer, choices: shuffle([answer, ...wrong]) };
  });
}

const promptKey = (qid: string) => `p:${qid}`;
const choiceKey = (qid: string, i: number, state: WordLabelState) => `c:${qid}:${i}:${state}`;

/** قائمة الصور المطلوب توليدها لأسئلة المنصة */
export function labelSpecs(drafts: QuestionDraft[]): LabelSpec[] {
  return drafts.flatMap((d) => [
    { key: promptKey(d.id), text: d.prompt, style: "definition" as const },
    ...d.choices.flatMap((text, i) =>
      STATES.map((state) => ({ key: choiceKey(d.id, i, state), text, style: state })),
    ),
  ]);
}

/** يبني أسئلة الجولة من النصوص وصورها المولَّدة؛ يرجع null إذا نقصت صورة */
export function buildQuestions(
  drafts: QuestionDraft[],
  images: Record<string, ArImage>,
): RoundQuestion[] | null {
  const questions: RoundQuestion[] = [];
  for (const d of drafts) {
    const prompt = images[promptKey(d.id)];
    if (!prompt) return null;
    const choices: Choice[] = [];
    for (const [i, text] of d.choices.entries()) {
      const labels = Object.fromEntries(
        STATES.map((state) => [state, images[choiceKey(d.id, i, state)]]),
      ) as Record<WordLabelState, ArImage>;
      if (STATES.some((state) => !labels[state])) return null;
      choices.push({ id: `${d.id}:${i}`, text, labels });
    }
    const correct = choices[d.choices.indexOf(d.answer)];
    questions.push({ id: d.id, prompt, choices, correctId: correct.id });
  }
  return questions;
}

/** الأسئلة التجريبية بصورها الجاهزة (تعمل بدون إنترنت) */
export function sampleRound(): RoundQuestion[] {
  const image = (key: string): ArImage => AR_LABELS[key as keyof typeof AR_LABELS];
  return SAMPLE_QUESTIONS.map((q) => {
    const choices = shuffle(q.choices).map((w) => ({
      id: `${q.target.id}:${w.id}`,
      text: w.word,
      labels: {
        idle: image(`word_${w.id}`),
        found: image(`word_${w.id}_found`),
        wrong: image(`word_${w.id}_wrong`),
      },
    }));
    return {
      id: q.target.id,
      prompt: image(`def_${q.target.id}`),
      choices,
      correctId: `${q.target.id}:${q.target.id}`,
    };
  });
}
