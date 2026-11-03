import { useEffect, useState } from "react";
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Fireworks from "@/components/Fireworks";
import { COLORS, FONT } from "@/components/theme";
import { CORRECT_POINTS, useGame } from "@/contexts/GameContext";

/** مدة ظهور رسالة «إجابة صحيحة» (تساوي مدة الاحتفال في المشهد) */
const CORRECT_TOAST_MS = 1300;

/** دائرة لكل سؤال: الأخضر انتهى، الأصفر الحالي، والباهت لم يأتِ بعد */
function Progress({ done, total }: { done: number; total: number }) {
  return (
    <View
      style={styles.progress}
      accessible
      accessibilityLabel={`السؤال ${Math.min(done + 1, total)} من ${total}`}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i < done ? styles.dotDone : i === done ? styles.dotCurrent : styles.dotNext,
          ]}
        />
      ))}
    </View>
  );
}

/** رسالة قصيرة تقفز للحظة عند ظهورها، استجابةً لحركة اللاعب */
function Toast({ text, color }: { text: string; color: string }) {
  const [pop] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(pop, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.back(2)),
      useNativeDriver: true,
    }).start();
  }, [pop]);
  return (
    <Animated.View
      accessibilityLiveRegion="assertive"
      style={[
        styles.toast,
        {
          backgroundColor: color,
          opacity: pop,
          transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
        },
      ]}
    >
      <Text style={styles.toastText}>{text}</Text>
    </Animated.View>
  );
}

/**
 * واجهة اللعبة فوق الكاميرا: النقاط، التعليمات، ونتيجة الجولة.
 * واجهة React Native عادية (ليست داخل مشهد الـAR)، لذلك يظهر النص العربي
 * فيها صحيحًا ويبقى ثابتًا على الشاشة مهما تحرّك الجوال.
 */
export default function GameHud() {
  const insets = useSafeAreaInsets();
  const { phase, placed, score, foundIds, questionOrder, wrongId, celebrations, newRound, exitGame } =
    useGame();
  const [showCorrect, setShowCorrect] = useState(false);

  useEffect(() => {
    if (celebrations === 0) return;
    setShowCorrect(true);
    const timer = setTimeout(() => setShowCorrect(false), CORRECT_TOAST_MS);
    return () => clearTimeout(timer);
  }, [celebrations]);

  if (phase === "idle") return null;

  const total = questionOrder.length;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.root, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}
    >
      <View pointerEvents="box-none" style={styles.topRow}>
        <View pointerEvents="none" style={styles.scorePill} accessible accessibilityLabel={`${score} نقطة`}>
          <Text style={styles.scoreText}>{score}</Text>
          <Text style={styles.scoreLabel}>نقطة</Text>
        </View>
        <Pressable
          onPress={exitGame}
          hitSlop={8}
          accessibilityRole="button"
          style={({ pressed }) => [styles.exitPill, pressed && styles.pressed]}
        >
          <Text style={styles.exitText}>خروج</Text>
        </Pressable>
      </View>

      {phase === "loading" && placed && (
        <View pointerEvents="none" style={styles.card}>
          <View style={styles.loadingRow}>
            <ActivityIndicator color={COLORS.sun} />
            <Text style={styles.cardText}>نجهّز الأسئلة…</Text>
          </View>
        </View>
      )}

      {/* السؤال نفسه معروض داخل مشهد الـAR؛ هنا التعليمات والتقدّم فقط */}
      {phase === "playing" && (
        <View pointerEvents="none" style={styles.playing}>
          <View style={styles.card}>
            <Text style={styles.cardText}>قِف داخل دائرة الجواب الصحيح</Text>
            <Progress done={foundIds.length} total={total} />
          </View>
          <View style={styles.toastSlot}>
            {showCorrect ? (
              <Toast key={`ok-${celebrations}`} text={`إجابة صحيحة! +${CORRECT_POINTS}`} color={COLORS.correct} />
            ) : wrongId ? (
              <Toast key={`no-${wrongId}`} text="ليست هذه، جرّب دائرة أخرى" color={COLORS.ringOrange} />
            ) : null}
          </View>
        </View>
      )}

      {/* مفرقعات مع كل إجابة صحيحة */}
      {celebrations > 0 && <Fireworks key={celebrations} />}

      {phase === "finished" && (
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              أحسنت!
            </Text>
            <Text style={styles.sheetLine}>أنهيت الأسئلة الخمسة! هل تلعب جولة جديدة؟</Text>
            <Progress done={total} total={total} />
            <View style={styles.finalScore}>
              <Text style={styles.finalScoreValue}>{score}</Text>
              <Text style={styles.finalScoreLabel}>نقطة</Text>
            </View>
            <Pressable
              onPress={newRound}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
            >
              <Text style={styles.primaryText}>جولة جديدة</Text>
            </Pressable>
            <Pressable
              onPress={exitGame}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryText}>خروج</Text>
            </Pressable>
          </View>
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
  pressed: {
    opacity: 0.75,
  },
  exitPill: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: COLORS.glass,
  },
  exitText: {
    fontFamily: FONT,
    color: COLORS.white,
    fontSize: 15,
  },
  scorePill: {
    flexDirection: "row-reverse",
    alignItems: "baseline",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.glass,
  },
  scoreText: {
    fontFamily: FONT,
    color: COLORS.sun,
    fontSize: 24,
    fontVariant: ["tabular-nums"],
  },
  scoreLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  card: {
    alignSelf: "center",
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: COLORS.glass,
    alignItems: "center",
    gap: 10,
  },
  cardText: {
    fontFamily: FONT,
    color: COLORS.white,
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
    writingDirection: "rtl",
  },
  loadingRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  playing: {
    flex: 1,
    justifyContent: "space-between",
  },
  progress: {
    flexDirection: "row-reverse",
    gap: 8,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
  },
  dotDone: {
    borderColor: COLORS.correct,
    backgroundColor: COLORS.correct,
  },
  dotCurrent: {
    borderColor: COLORS.sun,
  },
  dotNext: {
    borderColor: "rgba(255,255,255,0.35)",
  },
  toastSlot: {
    alignItems: "center",
    minHeight: 56,
    justifyContent: "flex-end",
  },
  toast: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  toastText: {
    fontFamily: FONT,
    color: COLORS.white,
    fontSize: 20,
    lineHeight: 28,
    writingDirection: "rtl",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(27,26,75,0.45)",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  sheet: {
    backgroundColor: COLORS.sky,
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 18,
    alignItems: "center",
    gap: 10,
  },
  sheetTitle: {
    fontFamily: FONT,
    color: COLORS.ink,
    fontSize: 40,
    lineHeight: 54,
  },
  sheetLine: {
    color: COLORS.inkSoft,
    fontSize: 17,
    writingDirection: "rtl",
    lineHeight: 26,
    textAlign: "center",
  },
  finalScore: {
    flexDirection: "row-reverse",
    alignItems: "baseline",
    gap: 8,
    marginVertical: 6,
  },
  finalScoreValue: {
    fontFamily: FONT,
    color: COLORS.ink,
    fontSize: 48,
    lineHeight: 60,
    fontVariant: ["tabular-nums"],
  },
  finalScoreLabel: {
    color: COLORS.inkSoft,
    fontSize: 18,
  },
  primary: {
    alignSelf: "stretch",
    alignItems: "center",
    paddingVertical: 15,
    borderRadius: 20,
    backgroundColor: COLORS.sun,
    borderBottomWidth: 5,
    borderBottomColor: "#D99A00",
  },
  primaryPressed: {
    borderBottomWidth: 2,
    transform: [{ translateY: 3 }],
  },
  primaryText: {
    fontFamily: FONT,
    color: COLORS.ink,
    fontSize: 20,
    lineHeight: 28,
  },
  secondary: {
    paddingVertical: 10,
  },
  secondaryText: {
    fontFamily: FONT,
    color: COLORS.ink,
    fontSize: 16,
  },
});
