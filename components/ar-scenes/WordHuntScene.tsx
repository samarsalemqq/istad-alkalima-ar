import { useState, useRef } from "react";
import {
  ViroARScene,
  ViroImage,
  ViroARPlaneSelector,
  ViroAmbientLight,
} from "@reactvision/react-viro";
import { arLabel } from "./arLabels";
import { SceneProps } from "./types";

// اليوم ١ من «اصطد الكلمة»:
// اكتشاف سطح → الضغط عليه → تظهر كلمة «لغة» فوقه → الضغط على الكلمة.
const WordHuntScene = (props: SceneProps = {}) => {
  const { sceneNavigator } = props;

  // هل اختار اللاعب سطحًا؟ (قبلها نعرض التعليمات، بعدها نعرض الكلمة)
  const [planeSelected, setPlaneSelected] = useState(false);
  // هل اكتشف ARKit سطحًا واحدًا على الأقل؟ (لتغيير التعليمات)
  const [planeDetected, setPlaneDetected] = useState(false);
  // هل ضغط اللاعب على الكلمة؟
  const [found, setFound] = useState(false);

  const selectorRef = useRef<ViroARPlaneSelector>(null);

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

      {/* كل ما بداخل المحدِّد يُثبَّت على السطح الذي يختاره اللاعب */}
      <ViroARPlaneSelector
        ref={selectorRef}
        minHeight={0.1}
        minWidth={0.1}
        onPlaneDetected={(plane) => {
          console.log("[WordHunt] plane detected", plane.width, plane.height);
          setPlaneDetected(true);
          return true;
        }}
        onPlaneSelected={() => {
          console.log("[WordHunt] plane selected");
          setPlaneSelected(true);
        }}
      >
        {/* الكلمة: 15 سم فوق السطح، وتدور لتواجه اللاعب دائمًا */}
        <ViroImage
          {...arLabel(found ? "word_lugha_found" : "word_lugha", 0.15)}
          position={[0, 0.15, 0]}
          transformBehaviors={["billboardY"]}
          onClick={() => setFound(true)}
        />

        {found && (
          <ViroImage
            {...arLabel("ui_welldone", 0.08)}
            position={[0, 0.32, 0]}
            transformBehaviors={["billboardY"]}
          />
        )}
      </ViroARPlaneSelector>
    </ViroARScene>
  );
};

export default WordHuntScene;
