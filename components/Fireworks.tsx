import { useEffect, useState } from "react";
import { Animated, Dimensions, Easing, StyleSheet, View } from "react-native";

const COLORS = ["#facc15", "#4ade80", "#60a5fa", "#f472b6", "#fb923c", "#ffffff"];
const PARTICLES_PER_BURST = 22;

// ثلاث انفجارات متتالية في أماكن مختلفة من الشاشة (نسب من العرض والارتفاع)
const BURSTS = [
  { x: 0.5, y: 0.42, delay: 0 },
  { x: 0.25, y: 0.32, delay: 180 },
  { x: 0.75, y: 0.34, delay: 340 },
];

type BurstProps = { x: number; y: number; delay: number };

const Burst = ({ x, y, delay }: BurstProps) => {
  // تُنشأ القيم مرة واحدة عند ظهور الانفجار (useState بدالة تهيئة)
  const [progress] = useState(() => new Animated.Value(0));

  const [particles] = useState(() =>
      Array.from({ length: PARTICLES_PER_BURST }, (_, i) => {
        const angle = (i / PARTICLES_PER_BURST) * Math.PI * 2 + Math.random() * 0.4;
        const reach = 70 + Math.random() * 110;
        return {
          dx: Math.cos(angle) * reach,
          dy: Math.sin(angle) * reach,
          size: 7 + Math.random() * 7,
          color: COLORS[i % COLORS.length],
        };
      }),
  );

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 950,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [delay, progress]);

  return (
    <View style={[styles.origin, { left: x, top: y }]}>
      {particles.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: "absolute",
            width: p.size,
            height: p.size,
            borderRadius: p.size / 2,
            backgroundColor: p.color,
            opacity: progress.interpolate({
              inputRange: [0, 0.05, 0.7, 1],
              outputRange: [0, 1, 1, 0],
            }),
            transform: [
              { translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
              {
                // تنطلق ثم تسقط قليلًا في النهاية (جاذبية)
                translateY: progress.interpolate({
                  inputRange: [0, 0.7, 1],
                  outputRange: [0, p.dy, p.dy + 40],
                }),
              },
              { scale: progress.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.3, 1.2, 0.6] }) },
            ],
          }}
        />
      ))}
    </View>
  );
};


export default function Fireworks() {
  const { width, height } = Dimensions.get("window");
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {BURSTS.map((b, i) => (
        <Burst key={i} x={b.x * width} y={b.y * height} delay={b.delay} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  origin: {
    position: "absolute",
    width: 0,
    height: 0,
  },
});
