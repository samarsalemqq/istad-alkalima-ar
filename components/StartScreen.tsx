import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const STEPS = [
  "وجّه الكاميرا إلى الأرض أو الطاولة",
  "اضغط على الأرض لتظهر لوحة السؤال والدوائر",
  "امش وقِف داخل دائرة الجواب الصحيح",
];

// كلمات زخرفية في الخلفية
const FLOATING_WORDS = [
  { text: "مَصَبّ", top: "9%", left: "8%", rotate: "-8deg", size: 30 },
  { text: "سَراب", top: "16%", right: "7%", rotate: "7deg", size: 26 },
  { text: "غَيْث", top: "30%", left: "14%", rotate: "5deg", size: 22 },
  { text: "واحة", top: "27%", right: "16%", rotate: "-6deg", size: 24 },
] as const;

type Props = { onStart: () => void };

export default function StartScreen({ onStart }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
      {FLOATING_WORDS.map(({ text, rotate, size, ...place }) => (
        <Text
          key={text}
          style={[styles.floatingWord, place, { fontSize: size, transform: [{ rotate }] }]}
        >
          {text}
        </Text>
      ))}

      <View style={styles.hero}>
        <Text style={styles.badge}>لعبة واقع معزّز</Text>
        <Text style={styles.title}>اصطد الكلمة</Text>
        <Text style={styles.tagline}>اقرأ السؤال في غرفتك… وقِف على الجواب الصحيح</Text>
      </View>

      <View style={styles.steps}>
        {STEPS.map((step, i) => (
          <View key={step} style={styles.step}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      <Pressable
        onPress={onStart}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
      >
        <Text style={styles.buttonText}>ابدأ</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#141826",
    paddingHorizontal: 24,
    justifyContent: "space-between",
  },
  floatingWord: {
    position: "absolute",
    color: "rgba(74,222,128,0.16)",
    fontWeight: "800",
  },
  hero: {
    marginTop: "38%",
    alignItems: "center",
    gap: 12,
  },
  badge: {
    color: "#4ade80",
    fontSize: 14,
    fontWeight: "700",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(74,222,128,0.5)",
    overflow: "hidden",
  },
  title: {
    color: "#ffffff",
    fontSize: 52,
    fontWeight: "900",
    textAlign: "center",
  },
  tagline: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 17,
    lineHeight: 28,
    textAlign: "center",
    writingDirection: "rtl",
  },
  steps: {
    gap: 14,
  },
  step: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 12,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(74,222,128,0.18)",
  },
  stepNumberText: {
    color: "#4ade80",
    fontSize: 16,
    fontWeight: "800",
  },
  stepText: {
    flex: 1,
    color: "#ffffff",
    fontSize: 16,
    textAlign: "right",
    writingDirection: "rtl",
  },
  button: {
    alignItems: "center",
    paddingVertical: 18,
    borderRadius: 999,
    backgroundColor: "#16a34a",
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
  },
});
