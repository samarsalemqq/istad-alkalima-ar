import { useEffect, useRef, useState } from "react";
import {
  ViroARScene,
  ViroImage,
  ViroARPlaneSelector,
  ViroAmbientLight,
} from "@reactvision/react-viro";
import { useGame } from "@/contexts/GameContext";
import { arLabel, wordLabel } from "./arLabels";
import { SceneProps, Viro3DPoint } from "./types";

const WORD_HEIGHT = 0.12; // ارتفاع بطاقة الكلمة بالمتر

// مواضع الكلمات حول نقطة اللمس (بالمتر، في إحداثيات السطح):
// X و Z على السطح نفسه، و Y هو الارتفاع فوقه.
const WORD_POSITIONS: Viro3DPoint[] = [
  [-0.35, 0.15, 0.1],
  [0, 0.3, -0.3],
  [0.35, 0.15, 0.1],
];

// مشهد الـAR للعبة «اصطد الكلمة»: يكتشف السطح ويعرض الكلمات عليه.
// منطق اللعبة (السؤال، النقاط، الصح والخطأ) في GameContext،
// والواجهة فوق الكاميرا في GameHud.
const WordHuntScene = (props: SceneProps = {}) => {
  const { sceneNavigator } = props;
  const { words, foundIds, wrongId, enterGame, leaveGame, surfacePlaced, tapWord } =
    useGame();

  // هل اكتشف ARKit سطحًا واحدًا على الأقل؟ (لتغيير التعليمات)
  const [planeDetected, setPlaneDetected] = useState(false);
  // هل اختار اللاعب سطحًا؟ (قبلها نعرض التعليمات، بعدها نعرض الكلمات)
  const [planeSelected, setPlaneSelected] = useState(false);

  const selectorRef = useRef<ViroARPlaneSelector>(null);

  // تبدأ اللعبة عند فتح المشهد وتنتهي عند الخروج منه
  useEffect(() => {
    enterGame();
    return leaveGame;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ViroARScene
      anchorDetectionTypes={["PlanesHorizontal"]}
      // ARKit يبلّغنا بكل سطح يكتشفه (anchor)، ونمرّره لمحدِّد الأسطح
      onAnchorFound={(a) => selectorRef.current?.handleAnchorFound(a)}
      onAnchorUpdated={(a) => selectorRef.current?.handleAnchorUpdated(a)}
      onAnchorRemoved={(a) => a && selectorRef.current?.handleAnchorRemoved(a)}
    >
      <ViroAmbientLight color="#ffffff" intensity={200} />

      {/* زر الرجوع: إحداثياته نسبةً لنقطة بداية الجلسة (بالمتر) */}
      <ViroImage
        {...arLabel("ui_back", 0.06)}
        position={[-0.2, 0.3, -0.7]}
        onClick={() => sceneNavigator?.pop()}
      />

      {/* التعليمات: مرفوعة للأعلى، ولا تستقبل اللمس حتى لا تحجب السطح خلفها */}
      {!planeSelected && (
        <ViroImage
          {...arLabel(planeDetected ? "ui_tap" : "ui_scan", 0.12)}
          position={[0, 0.5, -2]}
          ignoreEventHandling
        />
      )}

      {/* كل ما بداخل المحدِّد يُثبَّت على السطح، ومركزه نقطة لمس اللاعب */}
      <ViroARPlaneSelector
        ref={selectorRef}
        minHeight={0.1}
        minWidth={0.1}
        onPlaneDetected={() => {
          setPlaneDetected(true);
          return true;
        }}
        onPlaneSelected={() => {
          setPlaneSelected(true);
          surfacePlaced();
        }}
      >
        {words.map((w, i) => {
          const state = foundIds.includes(w.id)
            ? "found"
            : wrongId === w.id
              ? "wrong"
              : "idle";
          return (
            <ViroImage
              key={w.id}
              {...wordLabel(w.id, state, WORD_HEIGHT)}
              position={WORD_POSITIONS[i % WORD_POSITIONS.length]}
              transformBehaviors={["billboardY"]}
              onClick={() => tapWord(w.id)}
            />
          );
        })}
      </ViroARPlaneSelector>
    </ViroARScene>
  );
};

export default WordHuntScene;
