import { useEffect, useRef, useState } from "react";
import {
  ViroARScene,
  ViroBox,
  ViroImage,
  ViroMaterials,
  ViroNode,
  ViroARPlaneSelector,
  ViroAmbientLight,
  ViroSound,
} from "@reactvision/react-viro";
import { useGame } from "@/contexts/GameContext";
import { arLabel } from "./arLabels";
import { SceneProps, Viro3DPoint } from "./types";

// تخطيط الساحة (بالمتر، في إحداثيات الساحة: X يمين، Y أعلى، Z نحو اللاعب):
// لوحة السؤال واقفة على عمود في الخلف، وأمامها ثلاث دوائر على الأرض.
const QUESTION_WIDTH = 0.8;
const QUESTION_POSITION: Viro3DPoint = [0, 1.05, -0.6];
const POLE_HEIGHT = 0.95;
const CIRCLE_RADIUS = 0.4;
const CIRCLE_CENTERS: Viro3DPoint[] = [
  [-1.0, 0, 0.3],
  [0, 0, 0.55],
  [1.0, 0, 0.3],
];
const WORD_HEIGHT = 0.15;
const WORD_LIFT = 0.4; // ارتفاع الكلمة فوق دائرتها

/** يكفي أن يكون اللاعب داخل الدائرة بهامش صغير */
const INSIDE_MARGIN = 0.1;
/** مدة الوقوف داخل الدائرة لتُحتسب إجابة (حتى لا يُحتسب المرور العابر) */
const DWELL_MS = 800;
/** الجوال في يد اللاعب أمام جسمه؛ نقدّر مكان قدميه خلف الجوال بهذه المسافة */
const FEET_BEHIND_PHONE = 0.2;
/** مدة بقاء الدائرة خضراء والاحتفال قبل السؤال التالي */
const CELEBRATE_MS = 1300;

const SOUND_CELEBRATE = require("../../assets/sounds/celebrate.wav");
const SOUND_WRONG = require("../../assets/sounds/wrong.wav");
const SOUND_WIN = require("../../assets/sounds/win.wav");
const CIRCLES = [
  require("../../assets/images/circle_orange.png"),
  require("../../assets/images/circle_blue.png"),
  require("../../assets/images/circle_purple.png"),
];
const CIRCLE_CORRECT = require("../../assets/images/circle_correct.png");
const CIRCLE_WRONG = require("../../assets/images/circle_wrong.png");

ViroMaterials.createMaterials({
  questionPole: { diffuseColor: "#e2e8f0", lightingModel: "Constant" },
});

/** مكان الساحة في العالم: نقطة اللمس، ودورانها حول المحور الرأسي لتواجه اللاعب */
type Arena = { origin: Viro3DPoint; yawDeg: number };

const worldToArena = (p: Viro3DPoint, arena: Arena): Viro3DPoint => {
  const a = (arena.yawDeg * Math.PI) / 180;
  const dx = p[0] - arena.origin[0];
  const dz = p[2] - arena.origin[2];
  return [
    dx * Math.cos(a) - dz * Math.sin(a),
    p[1] - arena.origin[1],
    dx * Math.sin(a) + dz * Math.cos(a),
  ];
};

/** في أي دائرة يقف اللاعب؟ (رقمها، أو null) */
const circleAt = (feet: Viro3DPoint): number | null => {
  const i = CIRCLE_CENTERS.findIndex(
    (c) =>
      Math.hypot(feet[0] - c[0], feet[2] - c[2]) <
      CIRCLE_RADIUS + INSIDE_MARGIN,
  );
  return i === -1 ? null : i;
};

// مشهد الـAR: لوحة سؤال في الغرفة وثلاث دوائر على الأرض.
// اللاعب يمشي ويقف داخل دائرة الجواب الصحيح.
// منطق اللعبة في GameContext، والواجهة فوق الكاميرا في GameHud.
const WordHuntScene = (_props: SceneProps = {}) => {
  const {
    phase,
    words,
    question,
    target,
    foundIds,
    wrongId,
    celebrations,
    enterGame,
    leaveGame,
    surfacePlaced,
    answerWord,
    celebrate,
  } = useGame();

  const [planeDetected, setPlaneDetected] = useState(false);
  const [arena, setArena] = useState<Arena | null>(null);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);
  const [wrongCount, setWrongCount] = useState(0);

  const selectorRef = useRef<ViroARPlaneSelector>(null);
  const cameraPosition = useRef<Viro3DPoint>([0, 0, 0]);
  // متابعة الوقوف داخل الدوائر
  const dwell = useRef<{ circle: number | null; since: number }>({
    circle: null,
    since: 0,
  });
  // بعد كل سؤال جديد أو خطأ: يجب أن يخرج اللاعب من الدوائر أولًا قبل احتساب إجابة جديدة
  const needsExit = useRef(true);
  const lastQuestionKey = useRef("");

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

  const questionKey = `${celebrations - foundIds.length}:${foundIds.length}:${target?.id ?? ""}`;

  const handleAnswer = (circle: number) => {
    const word = words[circle];
    if (!word || !target || celebratingId || phase !== "playing") return;
    needsExit.current = true;
    if (word.id === target.id) {
      celebrate();
      setCelebratingId(word.id);
    } else {
      answerWord(word.id);
      setWrongCount((n) => n + 1);
    }
  };

  // مع كل حركة للكاميرا: هل يقف اللاعب داخل دائرة؟
  const handleCameraMove = (position: Viro3DPoint, forward?: Viro3DPoint) => {
    cameraPosition.current = position;
    if (!arena || phase !== "playing" || celebratingId) return;

    if (lastQuestionKey.current !== questionKey) {
      lastQuestionKey.current = questionKey;
      needsExit.current = true;
      dwell.current = { circle: null, since: 0 };
    }

    // مكان القدمين: خلف الجوال قليلًا، في اتجاه النظر الأفقي
    let feet: Viro3DPoint = position;
    if (forward) {
      const len = Math.hypot(forward[0], forward[2]);
      if (len > 0.01) {
        feet = [
          position[0] - (forward[0] / len) * FEET_BEHIND_PHONE,
          position[1],
          position[2] - (forward[2] / len) * FEET_BEHIND_PHONE,
        ];
      }
    }

    const circle = circleAt(worldToArena(feet, arena));
    const now = Date.now();

    if (circle === null) {
      needsExit.current = false;
      dwell.current = { circle: null, since: 0 };
      return;
    }
    if (needsExit.current) return;

    if (dwell.current.circle !== circle) {
      dwell.current = { circle, since: now };
    } else if (now - dwell.current.since >= DWELL_MS) {
      dwell.current = { circle: null, since: 0 };
      handleAnswer(circle);
    }
  };

  const showArena = arena && phase === "playing" && question && target;

  return (
    <ViroARScene
      anchorDetectionTypes={["PlanesHorizontal"]}
      onAnchorFound={(a) => selectorRef.current?.handleAnchorFound(a)}
      onAnchorUpdated={(a) => selectorRef.current?.handleAnchorUpdated(a)}
      onAnchorRemoved={(a) => a && selectorRef.current?.handleAnchorRemoved(a)}
      onCameraTransformUpdate={(t) => {
        if (t?.position) handleCameraMove(t.position, t.forward);
      }}
    >
      <ViroAmbientLight color="#ffffff" intensity={200} />

      {/*
        كل عنصر يظهر ويختفي داخل ViroNode ثابت خاص به: جسر Viro القديم يتعطّل
        (insertReactSubview خارج الحدود) إذا أُضيف عنصر وحُذف آخر في نفس الأب
        وفي نفس التحديث، كما يحدث عند نهاية الجولة. لا تضع عناصر شرطية هنا مباشرة.
        paused={false} ضروري: الصوت في ViroReact يبدأ متوقفًا افتراضيًا.
      */}
      <ViroNode>
        {celebrations > 0 && phase !== "finished" && (
          <ViroSound
            key={`celebrate-${celebrations}`}
            source={SOUND_CELEBRATE}
            paused={false}
            volume={1}
          />
        )}
      </ViroNode>
      <ViroNode>
        {wrongCount > 0 && (
          <ViroSound
            key={`wrong-${wrongCount}`}
            source={SOUND_WRONG}
            paused={false}
            volume={1}
          />
        )}
      </ViroNode>
      <ViroNode>
        {phase === "finished" && (
          <ViroSound
            key={`win-${celebrations}`}
            source={SOUND_WIN}
            paused={false}
            volume={1}
          />
        )}
      </ViroNode>

      <ViroNode>
        {!arena && (
          <ViroImage
            {...arLabel(planeDetected ? "ui_tap" : "ui_scan", 0.12)}
            position={[0, 0.5, -2]}
            ignoreEventHandling
          />
        )}
      </ViroNode>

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
          // الساحة تواجه مكان اللاعب لحظة وضعها
          const yawDeg =
            (Math.atan2(cam[0] - origin[0], cam[2] - origin[2]) * 180) /
            Math.PI;
          setArena({ origin, yawDeg });
          surfacePlaced();
        }}
      />

      <ViroNode>
        {showArena && (
          <ViroNode position={arena.origin} rotation={[0, arena.yawDeg, 0]}>
            {/* لوحة السؤال على عمود؛ اللوحة تدور لتواجه اللاعب أينما وقف */}
            <ViroBox
              position={[
                QUESTION_POSITION[0],
                POLE_HEIGHT / 2,
                QUESTION_POSITION[2],
              ]}
              width={0.035}
              height={POLE_HEIGHT}
              length={0.035}
              materials={["questionPole"]}
            />
            <ViroNode
              position={QUESTION_POSITION}
              transformBehaviors={["billboardY"]}
            >
              <ViroImage
                key={question.id}
                source={question.prompt.source}
                width={QUESTION_WIDTH}
                height={QUESTION_WIDTH / question.prompt.aspect}
                ignoreEventHandling
              />
            </ViroNode>

            {/* الدوائر على الأرض، وفوق كل دائرة كلمتها */}
            {words.map((w, i) => {
              const center = CIRCLE_CENTERS[i % CIRCLE_CENTERS.length];
              const state =
                celebratingId === w.id
                  ? "found"
                  : wrongId === w.id
                    ? "wrong"
                    : "idle";
              const circleSource =
                state === "found"
                  ? CIRCLE_CORRECT
                  : state === "wrong"
                    ? CIRCLE_WRONG
                    : CIRCLES[i];
              return (
                <ViroNode key={`${questionKey}-${w.id}`} position={center}>
                  <ViroImage
                    source={circleSource}
                    width={CIRCLE_RADIUS * 2}
                    height={CIRCLE_RADIUS * 2}
                    position={[0, 0.01, 0]}
                    rotation={[-90, 0, 0]}
                    ignoreEventHandling
                  />
                  <ViroNode
                    position={[0, WORD_LIFT, 0]}
                    transformBehaviors={["billboardY"]}
                  >
                    <ViroImage
                      source={w.labels[state].source}
                      height={WORD_HEIGHT}
                      width={WORD_HEIGHT * w.labels[state].aspect}
                      ignoreEventHandling
                    />
                  </ViroNode>
                </ViroNode>
              );
            })}
          </ViroNode>
        )}
      </ViroNode>
    </ViroARScene>
  );
};

export default WordHuntScene;
