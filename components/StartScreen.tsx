import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, FONT, RINGS } from "@/components/theme";

const STEPS = [
  "وجّه الكاميرا إلى الأرض",
  "اضغط على الأرض لتظهر لوحة السؤال والدوائر",
  "امشِ وقِف داخل دائرة الجواب الصحيح",
];

// مثال مصغّر من اللعبة نفسها: سؤال، وثلاث كلمات فوق دوائرها (من اليمين لليسار)
const DEMO_QUESTION = "ما ضِدّ كلمة «كبير»؟";
const DEMO_WORDS = [
  { text: "طَويل", correct: false },
  { text: "صَغير", correct: true },
  { text: "قَوِيّ", correct: false },
];
const REVEAL_DELAY_MS = 1100;

type Props = { onStart: () => void };

/** الكلمة ودائرتها؛ الدائرة الصحيحة تتحوّل إلى الأخضر مرة واحدة */
function DemoRing({
  text,
  color,
  index,
  reveal,
  bob,
}: {
  text: string;
  color: string;
  index: number;
  reveal: Animated.Value | null;
  bob: Animated.Value;
}) {
  // الدائرة الوسطى أقرب إلى اللاعب كما في الساحة الحقيقية
  const near = index === 1;
  const lift = bob.interpolate({
    inputRange: [0, 1, 2, 3],
    outputRange:
      index === 1
        ? [0, -5, 0, 0]
        : index === 0
          ? [0, 0, -5, 0]
          : [-5, 0, 0, -5],
  });

  return (
    <View style={[styles.demoSpot, near && styles.demoSpotNear]}>
      <Animated.View style={{ transform: [{ translateY: lift }] }}>
        <View style={styles.chip}>
          <Text style={styles.chipText}>{text}</Text>
          {reveal && (
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                styles.chipCorrect,
                { opacity: reveal },
              ]}
            >
              <Text style={styles.chipText}>{text}</Text>
            </Animated.View>
          )}
        </View>
      </Animated.View>
      <View style={styles.ringBox}>
        <View
          style={[
            styles.ring,
            { borderColor: color, backgroundColor: `${color}2E` },
          ]}
        />
        {reveal && (
          <Animated.View
            style={[
              styles.ring,
              styles.ringCorrect,
              {
                opacity: reveal,
                transform: [
                  { scaleY: 0.36 },
                  {
                    scale: reveal.interpolate({
                      inputRange: [0, 0.6, 1],
                      outputRange: [0.7, 1.12, 1],
                    }),
                  },
                ],
              },
            ]}
          />
        )}
      </View>
    </View>
  );
}

export default function StartScreen({ onStart }: Props) {
  const insets = useSafeAreaInsets();
  const [reveal] = useState(() => new Animated.Value(0));
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        reveal.setValue(1);
        return;
      }
      Animated.timing(reveal, {
        toValue: 1,
        duration: 520,
        delay: REVEAL_DELAY_MS,
        easing: Easing.out(Easing.back(1.6)),
        useNativeDriver: true,
      }).start();
      loop = Animated.loop(
        Animated.timing(bob, {
          toValue: 3,
          duration: 3600,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [reveal, bob]);

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={styles.top}>
        <View
          style={styles.diorama}
          accessible
          accessibilityLabel="مثال من اللعبة: سؤال ما ضدّ كلمة كبير، والجواب الصحيح صغير"
        >
          <View style={styles.board}>
            <Text style={styles.boardText}>{DEMO_QUESTION}</Text>
          </View>
          <View style={styles.pole} />
          <View style={styles.demoRow}>
            {DEMO_WORDS.map((w, i) => (
              <DemoRing
                key={w.text}
                text={w.text}
                color={RINGS[i]}
                index={i}
                reveal={w.correct ? reveal : null}
                bob={bob}
              />
            ))}
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.title} accessibilityRole="header">
            اصطد الكلمة
          </Text>
          <Text style={styles.tagline}>
            اقرأ السؤال في غرفتك، ثم قِف على الجواب الصحيح
          </Text>
        </View>
      </View>

      <View style={styles.steps}>
        {STEPS.map((step, i) => (
          <View key={step} style={styles.step}>
            <View style={[styles.stepNumber, { borderColor: RINGS[i] }]}>
              <Text style={[styles.stepNumberText, { color: RINGS[i] }]}>
                {i + 1}
              </Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
        <Text style={styles.safety}>
          العب في مكان واسع، وانتبه لما حولك وأنت تمشي.
        </Text>
      </View>

      <Pressable
        onPress={onStart}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text style={styles.buttonText}>ابدأ اللعب</Text>
      </Pressable>
    </View>
  );
}

const RING_SIZE = 84;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.sky,
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  top: {
    gap: 36,
  },
  diorama: {
    alignItems: "center",
    marginTop: 8,
  },
  board: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLORS.ink,
  },
  boardText: {
    fontFamily: FONT,
    fontSize: 17,
    color: COLORS.white,
    writingDirection: "rtl",
  },
  pole: {
    width: 3,
    height: 18,
    backgroundColor: COLORS.ink,
    opacity: 0.35,
  },
  demoRow: {
    flexDirection: "row-reverse",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
  },
  demoSpot: {
    alignItems: "center",
    width: RING_SIZE + 12,
  },
  demoSpotNear: {
    marginTop: 22,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    overflow: "hidden",
  },
  chipCorrect: {
    backgroundColor: COLORS.correct,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: {
    fontFamily: FONT,
    fontSize: 20,
    color: COLORS.ink,
    writingDirection: "rtl",
  },
  ringBox: {
    height: 36,
    width: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  ring: {
    position: "absolute",
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 9,
    // تسطيح الدائرة لتبدو ممددة على الأرض
    transform: [{ scaleY: 0.36 }],
  },
  ringCorrect: {
    borderColor: COLORS.correct,
    backgroundColor: "rgba(34,197,94,0.3)",
  },
  hero: {
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontFamily: FONT,
    color: COLORS.ink,
    fontSize: 54,
    lineHeight: 70,
    textAlign: "center",
  },
  tagline: {
    color: COLORS.inkSoft,
    fontSize: 17,
    lineHeight: 26,
    textAlign: "center",
    writingDirection: "rtl",
  },
  steps: {
    gap: 12,
  },
  step: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  stepNumber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.white,
  },
  stepNumberText: {
    fontFamily: FONT,
    fontSize: 16,
    lineHeight: 20,
  },
  stepText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "right",
    writingDirection: "rtl",
  },
  safety: {
    marginTop: 4,
    color: COLORS.inkSoft,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "right",
    writingDirection: "rtl",
  },
  button: {
    alignItems: "center",
    paddingVertical: 16,
    borderRadius: 22,
    backgroundColor: COLORS.sun,
    borderBottomWidth: 5,
    borderBottomColor: "#D99A00",
  },
  buttonPressed: {
    borderBottomWidth: 2,
    transform: [{ translateY: 3 }],
  },
  buttonText: {
    fontFamily: FONT,
    color: COLORS.ink,
    fontSize: 22,
    lineHeight: 30,
  },
});
