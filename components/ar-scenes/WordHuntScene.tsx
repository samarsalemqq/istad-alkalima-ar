import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ViroARScene,
  ViroImage,
  ViroNode,
  ViroARPlaneSelector,
  ViroAmbientLight,
  ViroSound,
} from "@reactvision/react-viro";
import { useGame } from "@/contexts/GameContext";
import type { Word } from "@/data/words";
import {
  arLabel,
  arLabelByWidth,
  wordLabel,
  type ArLabelKey,
  type WordLabelState,
} from "./arLabels";
import { SceneProps, Viro3DPoint } from "./types";


const DEFINITION_WIDTH = 0.7;
const DEFINITION_POSITION: Viro3DPoint = [0, 0.62, 0];
const CARD_HEIGHT = 0.1;
const SLOT_POSITION: Viro3DPoint = [0, 0.42, 0];
const CHOICE_POSITIONS: Viro3DPoint[] = [
  [-0.27, 0.22, 0.02],
  [0, 0.22, 0.02],
  [0.27, 0.22, 0.02],
];

const SNAP_X = 0.1;
const SNAP_Y = 0.07;
const AFTER_RELEASE_MS = 80;
const CELEBRATE_MS = 900;

const SOUND_CELEBRATE = require("../../assets/sounds/celebrate.wav");
const SOUND_WRONG = require("../../assets/sounds/wrong.wav");
const SOUND_WIN = require("../../assets/sounds/win.wav");

type Board = { origin: Viro3DPoint; yawDeg: number };

const worldToBoard = (p: Viro3DPoint, board: Board): Viro3DPoint => {
  const a = (board.yawDeg * Math.PI) / 180;
  const dx = p[0] - board.origin[0];
  const dz = p[2] - board.origin[2];
  return [
    dx * Math.cos(a) - dz * Math.sin(a),
    p[1] - board.origin[1],
    dx * Math.sin(a) + dz * Math.cos(a),
  ];
};

const projectOnBoard = (card: Viro3DPoint, camera: Viro3DPoint): Viro3DPoint => {
  const depth = camera[2] - card[2];
  if (Math.abs(depth) < 0.001) return card;
  const t = camera[2] / depth;
  return [
    camera[0] + (card[0] - camera[0]) * t,
    camera[1] + (card[1] - camera[1]) * t,
    0,
  ];
};

const insideSlot = (p: Viro3DPoint) =>
  Math.abs(p[0] - SLOT_POSITION[0]) < SNAP_X && Math.abs(p[1] - SLOT_POSITION[1]) < SNAP_Y;

type ChoiceCardProps = {
  word: Word;
  state: WordLabelState;
  home: Viro3DPoint;
  board: Board;
  /** آخر موضع للكاميرا بإحداثيات العالم */
  cameraPosition: RefObject<Viro3DPoint>;
  disabled: boolean;
  onDropInSlot: (id: string) => void;
  onReleasedOutside: () => void;
};

const ChoiceCard = ({
  word,
  state,
  home,
  board,
  cameraPosition,
  disabled,
  onDropInSlot,
  onReleasedOutside,
}: ChoiceCardProps) => {
  const dragged = useRef(false);
  const overSlot = useRef(false);
  const settled = useRef(false);

  const handleDrag = (pos: Viro3DPoint) => {
    if (disabled || settled.current) return;
    dragged.current = true;
    const card = worldToBoard(pos, board);
    const camera = worldToBoard(cameraPosition.current, board);
    overSlot.current = insideSlot(projectOnBoard(card, camera));
  };

  const handleRelease = () => {
    if (disabled || settled.current || !dragged.current) return;
    settled.current = true;
    const inSlot = overSlot.current;
    setTimeout(() => (inSlot ? onDropInSlot(word.id) : onReleasedOutside()), AFTER_RELEASE_MS);
  };

  return (
    <ViroImage
      {...wordLabel(word.id, state, CARD_HEIGHT)}
      position={home}
      dragType="FixedDistance"
      onDrag={handleDrag}
      onClickState={(clickState) => {
        if (clickState === 2) handleRelease(); // 2 = رفع الإصبع
      }}
    />
  );
};

const WordHuntScene = (_props: SceneProps = {}) => {
  const {
    phase,
    words,
    target,
    foundIds,
    wrongId,
    enterGame,
    leaveGame,
    surfacePlaced,
    answerWord,
    celebrate,
    celebrations,
  } = useGame();

  const [planeDetected, setPlaneDetected] = useState(false);
  const [board, setBoard] = useState<Board | null>(null);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);
  const [resetCount, setResetCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);

  const selectorRef = useRef<ViroARPlaneSelector>(null);
  const cameraPosition = useRef<Viro3DPoint>([0, 0, 0]);

  useEffect(() => {
    enterGame();
    return leaveGame;
  }, [enterGame, leaveGame]);

  useEffect(() => {
    if (!celebratingId) return;
    const timer = setTimeout(() => {
      answerWord(celebratingId);
      setCelebratingId(null);
    }, CELEBRATE_MS);
    return () => clearTimeout(timer);
  }, [celebratingId, answerWord]);

  const handleDrop = (id: string) => {
    if (celebratingId || phase !== "playing" || !target) return;
    if (id === target.id) {
      celebrate(); 
      setCelebratingId(id); // الكلمة تختفي من الأسفل وتظهر خضراء في المربع لحظة
    } else {
      answerWord(id); 
      setWrongCount((n) => n + 1); 
      setResetCount((n) => n + 1); 
    }
  };

  const showBoard = board && phase === "playing" && target;

  return (
    <ViroARScene
      anchorDetectionTypes={["PlanesHorizontal"]}
      onAnchorFound={(a) => selectorRef.current?.handleAnchorFound(a)}
      onAnchorUpdated={(a) => selectorRef.current?.handleAnchorUpdated(a)}
      onAnchorRemoved={(a) => a && selectorRef.current?.handleAnchorRemoved(a)}
      onCameraTransformUpdate={(t) => {
        if (t?.position) cameraPosition.current = t.position;
      }}
    >
      <ViroAmbientLight color="#ffffff" intensity={200} />

      {celebrations > 0 && phase !== "finished" && (
        <ViroSound key={`celebrate-${celebrations}`} source={SOUND_CELEBRATE} paused={false} volume={1} />
      )}
      {wrongCount > 0 && <ViroSound key={`wrong-${wrongCount}`} source={SOUND_WRONG} paused={false} volume={1} />}
      {phase === "finished" && <ViroSound key={`win-${celebrations}`} source={SOUND_WIN} paused={false} volume={1} />}

      {!board && (
        <ViroImage
          {...arLabel(planeDetected ? "ui_tap" : "ui_scan", 0.12)}
          position={[0, 0.5, -2]}
          ignoreEventHandling
        />
      )}

      <ViroARPlaneSelector
        ref={selectorRef}
        minHeight={0.1}
        minWidth={0.1}
        onPlaneDetected={() => {
          setPlaneDetected(true);
          return true;
        }}
        onPlaneSelected={(plane, tapPosition) => {
          const origin = (tapPosition ?? plane.position) as Viro3DPoint;
          const cam = cameraPosition.current;
          const yawDeg =
            (Math.atan2(cam[0] - origin[0], cam[2] - origin[2]) * 180) / Math.PI;
          setBoard({ origin, yawDeg });
          surfacePlaced();
        }}
      />

      {showBoard && (
        <ViroNode position={board.origin} rotation={[0, board.yawDeg, 0]}>
          <ViroImage
            {...arLabelByWidth(`def_${target.id}` as ArLabelKey, DEFINITION_WIDTH)}
            position={DEFINITION_POSITION}
            ignoreEventHandling
          />

          <ViroImage
            {...(celebratingId
              ? wordLabel(celebratingId, "found", CARD_HEIGHT)
              : arLabel("ui_slot", CARD_HEIGHT))}
            position={SLOT_POSITION}
            ignoreEventHandling
          />

          <ViroNode key={`${target.id}-${foundIds.length}-${resetCount}`}>
            {words.map((w, i) =>
              w.id === celebratingId ? null : (
                <ChoiceCard
                  key={w.id}
                  word={w}
                  state={wrongId === w.id ? "wrong" : "idle"}
                  home={CHOICE_POSITIONS[i % CHOICE_POSITIONS.length]}
                  board={board}
                  cameraPosition={cameraPosition}
                  disabled={celebratingId !== null}
                  onDropInSlot={handleDrop}
                  onReleasedOutside={() => setResetCount((n) => n + 1)}
                />
              ),
            )}
          </ViroNode>
        </ViroNode>
      )}
    </ViroARScene>
  );
};

export default WordHuntScene;
