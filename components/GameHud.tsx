import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useGame } from "@/contexts/GameContext";

/**
 * واجهة اللعبة فوق الكاميرا: النقاط، السؤال، ونتيجة الجولة.
 * واجهة React Native عادية (ليست داخل مشهد الـAR)، لذلك يظهر النص العربي
 * فيها صحيحًا ويبقى ثابتًا على الشاشة مهما تحرّك الجوال.
 */
export default function GameHud() {
  const insets = useSafeAreaInsets();
  const { phase, score, target, foundIds, words, newRound } = useGame();

  if (phase === "idle") return null;

  return (
    // box-none: اللمسات تمرّ إلى مشهد الـAR إلا على الأزرار
    <View
      pointerEvents="box-none"
      style={[styles.root, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
    >
      <View pointerEvents="none" style={styles.scorePill}>
        <Text style={styles.scoreText}>{score}</Text>
        <Text style={styles.scoreLabel}>نقطة</Text>
      </View>

      {phase === "playing" && target && (
        <View pointerEvents="none" style={styles.card}>
          <Text style={styles.cardCaption}>
            ابحثي عن الكلمة التي تعني · {foundIds.length + 1} من {words.length}
          </Text>
          <Text style={styles.question}>{target.definition}</Text>
        </View>
      )}

      {phase === "finished" && (
        <View style={styles.finished}>
          <View style={styles.card}>
            <Text style={styles.question}>أحسنتِ! اصطدتِ كل الكلمات</Text>
            <Text style={styles.cardCaption}>نتيجتك: {score} نقطة</Text>
          </View>
          <Pressable
            onPress={newRound}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>جولة جديدة</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 16,
  },
  scorePill: {
    alignSelf: "flex-start",
    flexDirection: "row-reverse",
    alignItems: "baseline",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(20,24,38,0.82)",
  },
  scoreText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  scoreLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 14,
  },
  card: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 20,
    backgroundColor: "rgba(20,24,38,0.82)",
    gap: 6,
  },
  cardCaption: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 14,
    textAlign: "center",
    writingDirection: "rtl",
  },
  question: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
    lineHeight: 32,
    textAlign: "center",
    writingDirection: "rtl",
  },
  finished: {
    flex: 1,
    justifyContent: "space-between",
  },
  button: {
    alignSelf: "center",
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 999,
    backgroundColor: "#166534",
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
});
