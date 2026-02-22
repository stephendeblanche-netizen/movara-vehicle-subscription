import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { router } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Dimensions, FlatList, Pressable, Text, View, StyleSheet } from "react-native";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    icon: "car.fill" as const,
    title: "Drive Your Way",
    subtitle: "Choose from a range of quality vehicles and get on the road with a simple monthly subscription.",
    color: "#1B2444",
  },
  {
    icon: "shield.fill" as const,
    title: "Everything Included",
    subtitle: "Insurance, maintenance, and repairs are all covered. No hidden costs or surprises.",
    color: "#C9A84C",
  },
  {
    icon: "creditcard.fill" as const,
    title: "Simple Payments",
    subtitle: "One affordable monthly payment over 36 months. No credit check hassles — we're here to help.",
    color: "#3B7DD8",
  },
];

export default function OnboardingScreen() {
  const colors = useColors();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleNext = useCallback(() => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
      setCurrentIndex(currentIndex + 1);
    } else {
      router.replace("/(tabs)" as any);
    }
  }, [currentIndex]);

  const handleSkip = useCallback(() => {
    router.replace("/(tabs)" as any);
  }, []);

  return (
    <ScreenContainer edges={["top", "bottom", "left", "right"]}>
      <View style={styles.container}>
        <Pressable onPress={handleSkip} style={({ pressed }) => [styles.skipBtn, pressed && { opacity: 0.6 }]}>
          <Text style={[styles.skipText, { color: colors.muted }]}>Skip</Text>
        </Pressable>

        <FlatList
          ref={flatListRef}
          data={SLIDES}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => {
            const index = Math.round(e.nativeEvent.contentOffset.x / width);
            setCurrentIndex(index);
          }}
          keyExtractor={(_, i) => i.toString()}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width }]}>
              <View style={[styles.iconCircle, { backgroundColor: item.color + "15" }]}>
                <IconSymbol name={item.icon} size={56} color={item.color} />
              </View>
              <Text style={[styles.slideTitle, { color: colors.foreground }]}>{item.title}</Text>
              <Text style={[styles.slideSubtitle, { color: colors.muted }]}>{item.subtitle}</Text>
            </View>
          )}
        />

        <View style={styles.bottomSection}>
          <View style={styles.dots}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i === currentIndex ? colors.accent : colors.border },
                  i === currentIndex && styles.dotActive,
                ]}
              />
            ))}
          </View>

          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextBtn,
              { backgroundColor: colors.accent },
              pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
            ]}
          >
            <Text style={styles.nextBtnText}>
              {currentIndex === SLIDES.length - 1 ? "Get Started" : "Next"}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  skipBtn: { position: "absolute", top: 16, right: 20, zIndex: 10, padding: 8 },
  skipText: { fontSize: 15, fontWeight: "600" },
  slide: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 40 },
  iconCircle: { width: 120, height: 120, borderRadius: 60, justifyContent: "center", alignItems: "center", marginBottom: 32 },
  slideTitle: { fontSize: 28, fontWeight: "800", textAlign: "center", letterSpacing: -0.5 },
  slideSubtitle: { fontSize: 16, textAlign: "center", lineHeight: 24, marginTop: 12 },
  bottomSection: { paddingHorizontal: 24, paddingBottom: 24, gap: 20 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  nextBtn: { height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
  nextBtnText: { color: "#1B2444", fontSize: 17, fontWeight: "700" },
});
