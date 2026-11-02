import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  ReactNode,
} from "react";
import { SAMPLE_QUESTIONS } from "@/data/sampleRound";
import type { Word } from "@/data/words";

const CORRECT_POINTS = 100;
// لا خصم على الخطأ: اللعبة للأطفال، والخطأ فرصة للمحاولة مرة أخرى
const WRONG_PENALTY = 0;
const WRONG_FLASH_MS = 700;

export type GamePhase = "idle" | "placing" | "playing" | "finished";

type GameState = {
  phase: GamePhase;
  /** اختيارات السؤال الحالي */
  words: Word[];
  /** الكلمات المطلوبة في الجولة، بترتيب الأسئلة */
  questionOrder: string[];
  /** اختيارات كل سؤال، بمعرّف كلمته المطلوبة */
  choicesByTarget: Record<string, Word[]>;
  foundIds: string[];
  wrongId: string | null;
  score: number;
  celebrations: number;
};

type Action =
  | { type: "enter" }
  | { type: "placed" }
  | { type: "answer"; id: string }
  | { type: "celebrate" }
  | { type: "clearWrong" }
  | { type: "newRound" }
  | { type: "leave" };

// الجولة = أسئلة العرض الثابتة (data/sampleRound.ts)؛ لكل سؤال اختياراته الخاصة
const freshRound = (phase: GamePhase, score: number): GameState => {
  const choicesByTarget: Record<string, Word[]> = {};
  for (const q of SAMPLE_QUESTIONS) choicesByTarget[q.target.id] = q.choices;
  const questionOrder = SAMPLE_QUESTIONS.map((q) => q.target.id);
  return {
    phase,
    words: choicesByTarget[questionOrder[0]],
    questionOrder,
    choicesByTarget,
    foundIds: [],
    wrongId: null,
    score,
    celebrations: 0,
  };
};

const idleState: GameState = {
  phase: "idle",
  words: [],
  questionOrder: [],
  choicesByTarget: {},
  foundIds: [],
  wrongId: null,
  score: 0,
  celebrations: 0,
};

const currentTargetId = (s: GameState) =>
  s.questionOrder.find((id) => !s.foundIds.includes(id)) ?? null;

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "enter":
      return freshRound("placing", 0);
    case "placed":
      return state.phase === "placing" ? { ...state, phase: "playing" } : state;
    case "answer": {
      if (state.phase !== "playing") return state;
      if (action.id === currentTargetId(state)) {
        const foundIds = [...state.foundIds, action.id];
        const finished = foundIds.length === state.questionOrder.length;
        return {
          ...state,
          foundIds,
          wrongId: null,
          // السؤال التالي يأتي باختياراته الخاصة
          words: finished
            ? state.words
            : state.choicesByTarget[state.questionOrder[foundIds.length]],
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
    case "newRound":
      // جولة جديدة على نفس السطح، والنقاط تتراكم
      return { ...freshRound("playing", state.score), celebrations: state.celebrations };
    case "leave":
      return idleState;
  }
}

type GameContextType = GameState & {
  started: boolean;
  startGame: () => void;
  goHome: () => void;
  target: Word | null;
  enterGame: () => void;
  leaveGame: () => void;
  surfacePlaced: () => void;
  answerWord: (id: string) => void;
  /** إجابة صحيحة وُضعت للتوّ: شغّل المفرقعات */
  celebrate: () => void;
  newRound: () => void;
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, idleState);
  const [started, setStarted] = useState(false);

  // إخفاء اللون الأحمر بعد لحظة
  useEffect(() => {
    if (!state.wrongId) return;
    const timer = setTimeout(() => dispatch({ type: "clearWrong" }), WRONG_FLASH_MS);
    return () => clearTimeout(timer);
  }, [state.wrongId]);

  // دوال ثابتة المرجع (لا تتغير بين مرات العرض) ليصح استخدامها في useEffect
  const actions = useMemo(
    () => ({
      startGame: () => setStarted(true),
      goHome: () => setStarted(false),
      enterGame: () => dispatch({ type: "enter" }),
      leaveGame: () => dispatch({ type: "leave" }),
      surfacePlaced: () => dispatch({ type: "placed" }),
      answerWord: (id: string) => dispatch({ type: "answer", id }),
      celebrate: () => dispatch({ type: "celebrate" }),
      newRound: () => dispatch({ type: "newRound" }),
    }),
    [],
  );

  const value = useMemo<GameContextType>(() => {
    const targetId = currentTargetId(state);
    return {
      ...state,
      ...actions,
      started,
      target: state.words.find((w) => w.id === targetId) ?? null,
    };
  }, [state, started, actions]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
