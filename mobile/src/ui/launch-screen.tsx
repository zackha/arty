import { Image } from "expo-image";
import * as SplashScreen from "expo-splash-screen";
import { Children, createContext, isValidElement, use, useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View, useColorScheme, useWindowDimensions, type LayoutChangeEvent, type ViewStyle } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { colors } from "@/lib/theme";

import { LaunchIcon, LOGO, LOOP, WAVE } from "./launch-icon";

// The native splash stays up until the launch screen has drawn the same picture over the app.
SplashScreen.preventAutoHideAsync();

// How the launch screen leaves, in ms. To the list: the icon shrinks away, then the backdrop lifts as the list settles
// from slightly larger. To the login screen: the icon glides onto the login logo while the form rises in under it, one
// item after another. With Reduce Motion: a short fade and nothing moves. END is how long the launch screen stays.
const LIST = { icon: 180, liftAt: 170, lift: 300, settle: 560 };
const LOGIN = { glide: 520, riseAt: 90, riseGap: 40, rise: 440 };
const FADE = 200;
const END = { list: LIST.liftAt + LIST.settle, login: LOGIN.glide, fade: FADE };

const ios = Easing.bezierFn(0.32, 0.72, 0, 1);
const accelerate = Easing.bezierFn(0.5, 0, 0.9, 0.4);
const decelerate = Easing.bezierFn(0, 0, 0.58, 1);

function progress(t: number, start: number, duration: number, easing: (x: number) => number) {
  "worklet";
  return easing(Math.min(Math.max((t - start) / duration, 0), 1));
}

type Exit = "pending" | keyof typeof END;
type Frame = { x: number; y: number; width: number; height: number };
type Launch = { exit: Exit; clock: SharedValue<number>; land?: (frame: Frame) => void };

const LaunchContext = createContext<Launch | null>(null);

function useLaunch() {
  const launch = use(LaunchContext);
  if (!launch) throw new Error("LaunchLogo and LaunchReveal belong under LaunchScreen.");
  return launch;
}

type Props = {
  /** The app has what it needs to show its first screen. */
  isReady: boolean;
  /** That screen is the login screen, whose logo the icon lands on. */
  landsOnLogo: boolean;
  children: ReactNode;
};

// Takes over from the native splash with the same picture, sends a wave of light over the icon until the app is
// ready, then hands over to the first screen. Runs once, at launch; afterwards only `children` remain.
export function LaunchScreen({ isReady, landsOnLogo, children }: Props) {
  useColorScheme();
  const reduceMotion = useReducedMotion();
  const screenSize = useWindowDimensions();
  const wave = useSharedValue(0);
  const clock = useSharedValue(0);
  // "splash" while the native splash is still on top, then a "wave" of light and a "rest" between waves.
  const [phase, setPhase] = useState<"splash" | "wave" | "rest">("splash");
  const [landing, setLanding] = useState<Frame | null>(null);
  const [exit, setExit] = useState<Exit>("pending");
  const [isDone, setIsDone] = useState(false);

  // The launch screen is on screen: the native splash can go, and the first wave starts.
  const show = () => {
    if (phase !== "splash") return;
    SplashScreen.hide();
    setPhase(reduceMotion ? "rest" : "wave");
  };

  useEffect(() => {
    if (phase !== "wave") return;
    wave.value = 0;
    wave.value = withTiming(WAVE, { duration: WAVE, easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(setPhase, "rest");
    });
  }, [phase, wave]);

  // Leaves at rest, when the icon looks exactly like the splash again, once the first screen can take over.
  // Decided once: whatever changes afterwards, the exit that started runs to its end.
  const canLeave = phase === "rest" && isReady && (!landsOnLogo || landing !== null);
  if (exit === "pending" && canLeave) setExit(reduceMotion ? "fade" : landsOnLogo ? "login" : "list");

  // Until then, another wave every LOOP.
  useEffect(() => {
    if (phase !== "rest" || canLeave || reduceMotion) return;
    const timer = setTimeout(() => setPhase("wave"), LOOP - WAVE);
    return () => clearTimeout(timer);
  }, [phase, canLeave, reduceMotion]);

  useEffect(() => {
    if (exit === "pending") return;
    // Never reduced: with Reduce Motion on, Reanimated would skip the fade, which is how that setting hands over.
    clock.value = withTiming(END[exit], { duration: END[exit], easing: Easing.linear, reduceMotion: ReduceMotion.Never }, (finished) => {
      if (finished) scheduleOnRN(setIsDone, true);
    });
  }, [exit, clock]);

  // From the middle of the screen, where the splash draws the icon, to the middle of the login logo.
  const glideX = landing ? landing.x + landing.width / 2 - screenSize.width / 2 : 0;
  const glideY = landing ? landing.y + landing.height / 2 - screenSize.height / 2 : 0;

  const screen = useAnimatedStyle(() => ({ opacity: exit === "fade" ? 1 - progress(clock.value, 0, FADE, Easing.linear) : 1 }));
  const backdrop = useAnimatedStyle(() => ({
    opacity: exit === "login" ? 0 : exit === "list" ? 1 - progress(clock.value, LIST.liftAt, LIST.lift, decelerate) : 1,
  }));
  const icon = useAnimatedStyle(() => {
    const t = clock.value;
    const away = exit === "list" ? progress(t, 0, LIST.icon, accelerate) : 0;
    const glide = exit === "login" ? progress(t, 0, LOGIN.glide, ios) : 0;
    return {
      // Once landed, the login logo underneath takes its place.
      opacity: exit === "login" && t >= LOGIN.glide ? 0 : 1 - away,
      transform: [{ translateX: glide * glideX }, { translateY: glide * glideY }, { scale: 1 - 0.08 * away }],
    };
  });
  const content = useAnimatedStyle(() => ({
    transform: [{ scale: exit === "list" ? 1.02 - 0.02 * progress(clock.value, LIST.liftAt, LIST.settle, ios) : 1 }],
  }));

  return (
    <LaunchContext value={{ exit, clock, land: isDone ? undefined : setLanding }}>
      <Animated.View style={[styles.fill, content]}>{children}</Animated.View>
      {!isDone && (
        <Animated.View
          // Once leaving, touches go to the screen coming in underneath.
          style={[StyleSheet.absoluteFill, exit !== "pending" && styles.passThrough, screen]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants">
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
          <View style={styles.center}>
            <Animated.View style={icon}>
              <LaunchIcon wave={wave} onDisplay={show} />
            </Animated.View>
          </View>
        </Animated.View>
      )}
    </LaunchContext>
  );
}

// The login screen's logo: the launch icon lands on it and it shows once the icon has. Outside a launch it is just the logo.
export function LaunchLogo({ style }: { style?: ViewStyle }) {
  const { exit, clock, land } = useLaunch();
  const shown = useAnimatedStyle(() => ({ opacity: exit === "pending" || (exit === "login" && clock.value < LOGIN.glide) ? 0 : 1 }));

  const measure = (event: LayoutChangeEvent) => {
    if (land && typeof event.currentTarget !== "number") event.currentTarget.measureInWindow((x, y, width, height) => land({ x, y, width, height }));
  };

  return (
    <Animated.View style={[style, shown]} onLayout={measure}>
      <Image source={LOGO} style={StyleSheet.absoluteFill} accessibilityLabel="Arty" />
    </Animated.View>
  );
}

// Children that rise in one after another while the launch icon lands on the login logo.
export function LaunchReveal({ children }: { children: ReactNode }) {
  // Keyed by each child's own key, so a child appearing later (an error) doesn't remount the ones after it.
  return Children.toArray(children).map((child, order) => (
    <RevealItem key={isValidElement(child) ? child.key : order} order={order}>
      {child}
    </RevealItem>
  ));
}

// Hidden while the launch screen covers it, then rises in on its own time. Mounted after the launch, it is in place.
function RevealItem({ order, children }: { order: number; children: ReactNode }) {
  const { exit } = useLaunch();
  const risen = useSharedValue(exit === "pending" ? 0 : 1);

  useEffect(() => {
    if (exit === "pending") return;
    const rise = withTiming(1, { duration: LOGIN.rise, easing: ios });
    risen.value = exit === "login" ? withDelay(LOGIN.riseAt + order * LOGIN.riseGap, rise) : 1;
  }, [exit, order, risen]);

  const style = useAnimatedStyle(() => ({ opacity: risen.value, transform: [{ translateY: 14 * (1 - risen.value) }] }));

  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  passThrough: { pointerEvents: "none" },
});
