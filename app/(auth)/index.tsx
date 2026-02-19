import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect } from "react";
import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

export default function WelcomeScreen() {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    rotate.value = withRepeat(
      withTiming(360, { duration: 15000, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <LinearGradient
      colors={["#0F0F0F", "#1a1025", "#0F0F0F"]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        {/* Animated Orb */}
        <View style={styles.orbContainer}>
          <Animated.View style={[styles.orbWrapper, orbStyle]}>
            <LinearGradient
              colors={["#8B5CF6", "#A855F7", "#D946EF", "#F472B6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.orb}
            />
            <View style={styles.orbGlow} />
            <View style={styles.orbInnerGlow} />
          </Animated.View>
        </View>

        {/* Text Content */}
        <View style={styles.textContainer}>
          <Text style={styles.title}>
            <Text style={styles.titleLight}>Meet </Text>
            <Text style={styles.titleBold}>people</Text>
          </Text>
          <Text style={styles.title}>
            <Text style={styles.titleLight}>in the </Text>
            <Text style={styles.titleAccent}>moment nowr</Text>
          </Text>

          <Text style={styles.subtitle}>
            Connect with people nearby at venues. Right here, right now!
          </Text>
        </View>

        {/* Buttons */}
        <View style={styles.buttonContainer}>
          <Pressable onPress={() => router.push("/(auth)/login")}>
            <LinearGradient
              colors={["#8B5CF6", "#A855F7", "#D946EF"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Get Started</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={() => router.push("/(auth)/login")}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>
              Already have an account?{" "}
              <Text style={styles.linkText}>Sign in</Text>
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  orbContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  orbWrapper: {
    width: width * 0.6,
    height: width * 0.6,
    alignItems: "center",
    justifyContent: "center",
  },
  orb: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
  },
  orbGlow: {
    position: "absolute",
    width: "120%",
    height: "120%",
    borderRadius: 999,
    backgroundColor: "#8B5CF6",
    opacity: 0.2,
  },
  orbInnerGlow: {
    position: "absolute",
    width: "60%",
    height: "60%",
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  textContainer: {
    paddingHorizontal: 32,
    paddingBottom: 24,
  },
  title: {
    fontSize: 36,
    textAlign: "center",
    marginBottom: 4,
  },
  titleLight: {
    color: "#FFFFFF",
    fontWeight: "300",
  },
  titleBold: {
    color: "#8B5CF6",
    fontWeight: "700",
    fontStyle: "italic",
  },
  titleAccent: {
    color: "#F472B6",
    fontWeight: "700",
    fontStyle: "italic",
  },
  subtitle: {
    color: "#A3A3A3",
    fontSize: 16,
    textAlign: "center",
    marginTop: 16,
    lineHeight: 24,
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  primaryButton: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  secondaryButton: {
    marginTop: 16,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: "#A3A3A3",
    fontSize: 15,
    textAlign: "center",
  },
  linkText: {
    color: "#8B5CF6",
    fontWeight: "600",
  },
});
