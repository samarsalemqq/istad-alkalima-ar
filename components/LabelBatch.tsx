import { useRef } from "react";
import { StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import { captureRef } from "react-native-view-shot";
import type { ArImage, LabelSpec, LabelStyle } from "@/lib/round";

const BACKGROUNDS: Record<LabelStyle, string> = {
  idle: "rgba(20,24,38,0.82)",
  found: "rgba(22,101,52,0.92)",
  wrong: "rgba(153,27,27,0.92)",
  definition: "rgba(20,24,38,0.88)",
};

type Props = {
  specs: LabelSpec[];
  onDone: (images: Record<string, ArImage>) => void;
  onError: (error: unknown) => void;
};


export default function LabelBatch({ specs, onDone, onError }: Props) {
  const views = useRef<Record<string, View | null>>({});
  const sizes = useRef<Record<string, { width: number; height: number }>>({});
  const started = useRef(false);

  const captureAll = async () => {
    const images: Record<string, ArImage> = {};
    for (const spec of specs) {
      const view = views.current[spec.key];
      const size = sizes.current[spec.key];
      if (!view || !size) continue;
      const uri = await captureRef(view, { format: "png", result: "tmpfile" });
      images[spec.key] = { source: { uri }, aspect: size.width / size.height };
    }
    onDone(images);
  };

  const handleLayout = (key: string) => (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    sizes.current[key] = { width, height };
    // نصوّر بعد أن تأخذ كل البطاقات مقاساتها
    if (!started.current && Object.keys(sizes.current).length === specs.length) {
      started.current = true;
      requestAnimationFrame(() => {
        captureAll().catch(onError);
      });
    }
  };

  return (
    <View pointerEvents="none" style={styles.stage}>
      {specs.map((spec) => {
        const isDefinition = spec.style === "definition";
        return (
          <View
            key={spec.key}
            ref={(view) => {
              views.current[spec.key] = view;
            }}
            collapsable={false}
            onLayout={handleLayout(spec.key)}
            style={[
              isDefinition ? styles.definitionCard : styles.wordCard,
              { backgroundColor: BACKGROUNDS[spec.style] },
            ]}
          >
            <Text style={isDefinition ? styles.definitionText : styles.wordText}>
              {spec.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    position: "absolute",
    top: 0,
    left: 0,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-start",
    gap: 8,
  },
  wordCard: {
    height: 98,
    paddingHorizontal: 28,
    borderRadius: 27,
    justifyContent: "center",
  },
  wordText: {
    fontFamily: "Tajawal-Bold",
    fontSize: 56,
    color: "#ffffff",
    writingDirection: "rtl",
  },
  definitionCard: {
    width: 380,
    paddingHorizontal: 24,
    paddingVertical: 18,
    borderRadius: 20,
  },
  definitionText: {
    fontFamily: "Tajawal-Bold",
    fontSize: 30,
    lineHeight: 44,
    color: "#ffffff",
    textAlign: "center",
    writingDirection: "rtl",
  },
});
