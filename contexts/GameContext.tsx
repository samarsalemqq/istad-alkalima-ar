import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  ReactNode,
} from "react";
import { pickRandomWords, Word } from "@/data/words";

export const WORDS_PER_ROUND = 3;
const CORRECT_POINTS = 100;
const WRONG_PENALTY = 25;
const WRONG_FLASH_MS = 700;

export type GamePhase = "idle" | "placing" | "playing" | "finished";

type GameState = {
  phase: GamePhase;
  words: Word[];
  questionOrder: string[];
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

const shuffle = <T,>(items: T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const freshRound = (phase: GamePhase, score: number): GameState => {
  const words = pickRandomWords(WORDS_PER_ROUND);
  return {
    phase,
    words,
    questionOrder: shuffle(words.map((w) => w.id)),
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
        return {
          ...state,
          foundIds,
          wrongId: null,
          score: state.score + CORRECT_POINTS,
          phase: foundIds.length === state.words.length ? "finished" : "playing",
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
