import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  ReactNode,
} from "react";
import LabelBatch from "@/components/LabelBatch";
import { fetchQuestions, gamehub, SCORES_ENABLED } from "@/lib/gamehub";
import {
  buildQuestions,
  draftsFromServer,
  labelSpecs,
  ROUND_SIZE,
  sampleRound,
  type ArImage,
  type Choice,
  type LabelSpec,
  type RoundQuestion,
} from "@/lib/round";

export const CORRECT_POINTS = 100;
// لا خصم على الخطأ: اللعبة للأطفال، والخطأ فرصة للمحاولة مرة أخرى
const WRONG_PENALTY = 0;
const WRONG_FLASH_MS = 700;
// إذا تأخر توليد صور النصوص نرجع للأسئلة التجريبية
const LABELS_TIMEOUT_MS = 10000;

export type GamePhase = "idle" | "loading" | "placing" | "playing" | "finished";
/** مصدر أسئلة الجولة: المنصة، أو الأسئلة التجريبية عند تعذّر الاتصال */
export type QuestionSource = "server" | "sample";

type GameState = {
  phase: GamePhase;
  /** هل وُضعت الساحة على الأرض (قد يحدث أثناء تحميل الأسئلة) */
  placed: boolean;
  questions: RoundQuestion[];
  source: QuestionSource | null;
  /** اختيارات السؤال الحالي */
  words: Choice[];
  /** معرّفات الأجوبة الصحيحة، بترتيب الأسئلة */
  questionOrder: string[];
  foundIds: string[];
  wrongId: string | null;
  score: number;
  celebrations: number;
};

type Action =
  | { type: "load"; newGame: boolean }
  | { type: "loaded"; questions: RoundQuestion[]; source: QuestionSource }
  | { type: "placed" }
  | { type: "answer"; id: string }
  | { type: "celebrate" }
  | { type: "clearWrong" }
  | { type: "leave" };

const idleState: GameState = {
  phase: "idle",
  placed: false,
  questions: [],
  source: null,
  words: [],
  questionOrder: [],
  foundIds: [],
  wrongId: null,
  score: 0,
  celebrations: 0,
};

const currentQuestion = (s: GameState) => s.questions[s.foundIds.length] ?? null;

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "load":
      // لعبة جديدة تبدأ من الصفر؛ الجولة الجديدة تبقى على نفس السطح والنقاط تتراكم
      return {
        ...idleState,
        phase: "loading",
        placed: action.newGame ? false : state.placed,
        score: action.newGame ? 0 : state.score,
        celebrations: action.newGame ? 0 : state.celebrations,
      };
    case "loaded":
      if (state.phase !== "loading") return state;
      return {
        ...state,
        phase: state.placed ? "playing" : "placing",
        questions: action.questions,
        source: action.source,
        words: action.questions[0]?.choices ?? [],
        questionOrder: action.questions.map((q) => q.correctId),
        foundIds: [],
        wrongId: null,
      };
    case "placed":
      if (state.phase === "placing") return { ...state, phase: "playing", placed: true };
      if (state.phase === "loading") return { ...state, placed: true };
      return state;
    case "answer": {
      if (state.phase !== "playing") return state;
      const question = currentQuestion(state);
      if (question && action.id === question.correctId) {
        const foundIds = [...state.foundIds, action.id];
        const finished = foundIds.length === state.questions.length;
        return {
          ...state,
          foundIds,
          wrongId: null,
          // السؤال التالي يأتي باختياراته الخاصة
          words: finished ? state.words : state.questions[foundIds.length].choices,
          score: state.score + CORRECT_POINTS,
          phase: finished ? "finished" : "playing",
        };
      }
      return {
        ...state,
        wrongId: action.id,
        score: Math.max(0, state.score - WRONG_PENALTY),
      };
    }
    case "celebrate":
      return { ...state, celebrations: state.celebrations + 1 };
    case "clearWrong":
      return state.wrongId ? { ...state, wrongId: null } : state;
    case "leave":
      return idleState;
  }
}

type GameContextType = GameState & {
  started: boolean;
  startGame: () => void;
  goHome: () => void;
  /** الخروج من اللعبة: يُبلغ تطبيق GameHub إن كانت مستضافة فيه، ويرجع لشاشة البداية */
  exitGame: () => void;
  /** السؤال الحالي (صورة نصه واختياراته) */
  question: RoundQuestion | null;
  /** الخيار الصحيح للسؤال الحالي */
  target: Choice | null;
  enterGame: () => void;
  leaveGame: () => void;
  surfacePlaced: () => void;
  answerWord: (id: string) => void;
  /** إجابة صحيحة وُضعت للتوّ: شغّل المفرقعات */
  celebrate: () => void;
  newRound: () => void;
};

const GameContext = createContext<GameContextType | undefined>(undefined);

type LabelJob = {
  specs: LabelSpec[];
  resolve: (images: Record<string, ArImage>) => void;
  reject: (error: unknown) => void;
};

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, idleState);
  const [started, setStarted] = useState(false);
  const [labelJob, setLabelJob] = useState<LabelJob | null>(null);
  // يزيد مع كل تحميل أو خروج، فتُهمل نتيجة أي تحميل قديم
  const loadId = useRef(0);

  // إخفاء اللون الأحمر بعد لحظة
  useEffect(() => {
    if (!state.wrongId) return;
    const timer = setTimeout(() => dispatch({ type: "clearWrong" }), WRONG_FLASH_MS);
    return () => clearTimeout(timer);
  }, [state.wrongId]);

  // حفظ النقاط في المنصة عند نهاية الجولة (بعد تسجيل اللعبة فقط)
  useEffect(() => {
    if (!SCORES_ENABLED || state.phase !== "finished" || state.source !== "server") return;
    gamehub.submitScore(state.score, { questions: state.questions.length });
  }, [state.phase, state.source, state.score, state.questions.length]);

  /** يولّد صور النصوص عبر LabelBatch، مع حد أقصى للانتظار */
  const renderLabels = useCallback(
    (specs: LabelSpec[]) =>
      new Promise<Record<string, ArImage>>((resolve, reject) => {
        const timer = setTimeout(() => {
          setLabelJob(null);
          reject(new Error("label rendering timed out"));
        }, LABELS_TIMEOUT_MS);
        setLabelJob({
          specs,
          resolve: (images) => {
            clearTimeout(timer);
            setLabelJob(null);
            resolve(images);
          },
          reject: (error) => {
            clearTimeout(timer);
            setLabelJob(null);
            reject(error);
          },
        });
      }),
    [],
  );

  /** أسئلة من المنصة، أو الأسئلة التجريبية إذا تعذّر ذلك */
  const loadRound = useCallback(
    async (newGame: boolean) => {
      const id = ++loadId.current;
      dispatch({ type: "load", newGame });

      let questions: RoundQuestion[] | null = null;
      try {
        const drafts = draftsFromServer(await fetchQuestions(ROUND_SIZE * 3));
        if (drafts.length > 0 && id === loadId.current) {
          questions = buildQuestions(drafts, await renderLabels(labelSpecs(drafts)));
        }
      } catch (error) {
        console.warn("GameHub questions unavailable, using sample round", error);
      }
      if (id !== loadId.current) return;

      const source: QuestionSource = questions ? "server" : "sample";
      if (SCORES_ENABLED && source === "server") gamehub.startSession();
      dispatch({ type: "loaded", questions: questions ?? sampleRound(), source });
    },
    [renderLabels],
  );

  // دوال ثابتة المرجع (لا تتغير بين مرات العرض) ليصح استخدامها في useEffect
  const actions = useMemo(
    () => ({
      startGame: () => setStarted(true),
      goHome: () => setStarted(false),
      exitGame: () => {
        gamehub.requestClose();
        setStarted(false);
      },
      enterGame: () => {
        loadRound(true);
      },
      leaveGame: () => {
        loadId.current++;
        dispatch({ type: "leave" });
      },
      surfacePlaced: () => dispatch({ type: "placed" }),
      answerWord: (id: string) => dispatch({ type: "answer", id }),
      celebrate: () => dispatch({ type: "celebrate" }),
      newRound: () => {
        loadRound(false);
      },
    }),
    [loadRound],
  );

  const value = useMemo<GameContextType>(() => {
    const question = currentQuestion(state);
    return {
      ...state,
      ...actions,
      started,
      question,
      target: state.words.find((w) => w.id === question?.correctId) ?? null,
    };
  }, [state, started, actions]);

  return (
    <GameContext.Provider value={value}>
      {/* قبل الشاشات حتى تغطيه فلا يراه اللاعب */}
      {labelJob && (
        <LabelBatch specs={labelJob.specs} onDone={labelJob.resolve} onError={labelJob.reject} />
      )}
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
