import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Fireworks from "@/components/Fireworks";
import { useGame } from "@/contexts/GameContext";

/**
 * واجهة اللعبة فوق الكاميرا: النقاط، التعليمات، ونتيجة الجولة.
 * واجهة React Native عادية (ليست داخل مشهد الـAR)، لذلك يظهر النص العربي
 * فيها صحيحًا ويبقى ثابتًا على الشاشة مهما تحرّك الجوال.
 */
export default function GameHud() {
  const insets = useSafeAreaInsets();
  const { phase, score, foundIds, questionOrder, wrongId, celebrations, newRound, goHome } =
    useGame();

  if (phase === "idle") return null;

  return (
    // box-none: اللمسات تمرّ إلى مشهد الـAR إلا على الأزرار
    <View
      pointerEvents="box-none"
      style={[styles.root, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
    >
      <View pointerEvents="box-none" style={styles.topRow}>
        <View pointerEvents="none" style={styles.scorePill}>
          <Text style={styles.scoreText}>{score}</Text>
          <Text style={styles.scoreLabel}>نقطة</Text>
        </View>
        <Pressable
          onPress={goHome}
          hitSlop={8}
          style={({ pressed }) => [styles.exitPill, pressed && styles.buttonPressed]}
        >
          <Text style={styles.exitText}>خروج</Text>
        </Pressable>
      </View>

      {/* السؤال نفسه معروض داخل مشهد الـAR؛ هنا التعليمات والتقدّم فقط */}
      {phase === "playing" && (
        <View pointerEvents="none" style={styles.playing}>
          <View style={styles.card}>
            <Text style={styles.cardCaption}>
              اقرأ السؤال في الغرفة، ثم امش وقِف داخل دائرة الجواب الصحيح ·{" "}
              {foundIds.length + 1} من {questionOrder.length}
            </Text>
          </View>
          {wrongId && (
            <View style={styles.tryAgain}>
              <Text style={styles.tryAgainText}>جرّب مرة ثانية!</Text>
            </View>
          )}
        </View>
      )}

      {/* مفرقعات مع كل إجابة صحيحة */}
      {celebrations > 0 && <Fireworks key={celebrations} />}

      {phase === "finished" && (
        <View style={styles.finished}>
          <View style={styles.card}>
            <Text style={styles.question}>أحسنت! اصطدت كل الكلمات</Text>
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
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  exitPill: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: "rgba(20,24,38,0.82)",
  },
  exitText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  scorePill: {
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
  playing: {
    flex: 1,
    justifyContent: "space-between",
  },
  tryAgain: {
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: "rgba(234,88,12,0.92)",
  },
  tryAgainText: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
    writingDirection: "rtl",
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
