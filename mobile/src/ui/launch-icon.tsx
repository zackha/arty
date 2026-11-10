import { Image } from "expo-image";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";

// The splash image, at the size app.json gives the native splash screen (expo-splash-screen imageWidth).
export const LOGO = require("@/assets/images/arty.png");
const LOGO_SIZE = 104;

// A wave of light over the icon: each ring |x| + |y| around the core lights GAP after the one inside it, rising in
// RISE and fading in FALL. Only the bright head and a short tail are lit at once, and the light leaves through the
// outer ring as it passes the others. WAVE is how long the icon takes to be back to the splash image.
const GAP = 100;
const RISE = 100;
const FALL = 200;
export const WAVE = 3 * GAP + RISE + FALL;
// While the app waits, a wave passes every LOOP ms: the rhythm of the web's brand field while it waits.
export const LOOP = 1100;

// The same light lifts a dark tile far more than a pale one, so each ring has its own strength: every ring gains
// about the same lightness (+15, +14, +13 L*) and the wave looks even all the way out. The core is the source of the
// light, so its own is white.
const RINGS = [
  { color: "#ffffff", peak: 1 },
  { color: "#bee2ff", peak: 0.78 },
  { color: "#bee2ff", peak: 0.35 },
  { color: "#bee2ff", peak: 0.25 },
];

// Measured in arty.png (512 px): the diamond of 7 x 7 tiles spans x 56–455 and y 57–455. Each light sits half a point
// inside its tile, so the glass seams between tiles stay visible at the peak.
const TILE = (LOGO_SIZE * 400) / 512 / 7;
const INSET = 0.5;
const TILES = RINGS.map((_, ring) =>
  Array.from({ length: 49 }, (_, i) => ({ row: Math.floor(i / 7), column: i % 7 }))
    .filter(({ row, column }) => Math.abs(row - 3) + Math.abs(column - 3) === ring)
    .map(({ row, column }) => ({
      left: (LOGO_SIZE * 56) / 512 + column * TILE + INSET,
      top: (LOGO_SIZE * 57) / 512 + row * TILE + INSET,
    })),
);

const rise = Easing.bezierFn(0.4, 0, 0.6, 1);
const fall = Easing.bezierFn(0.3, 0, 0.45, 1);

// How lit a ring is, t ms after the light reached it.
function light(t: number) {
  "worklet";
  if (t <= 0 || t >= RISE + FALL) return 0;
  return t < RISE ? rise(t / RISE) : 1 - fall((t - RISE) / FALL);
}

type Props = { wave: SharedValue<number>; onDisplay?: () => void };

// The app icon as the splash shows it, lit by `wave`: the time into the current wave, in ms.
export function LaunchIcon({ wave, onDisplay }: Props) {
  return (
    <View style={styles.icon}>
      {/* Reported on failure too: a missing image must not keep the native splash up. */}
      <Image source={LOGO} style={StyleSheet.absoluteFill} onDisplay={onDisplay} onError={onDisplay} />
      {RINGS.map((_, ring) => (
        <Ring key={ring} ring={ring} wave={wave} />
      ))}
    </View>
  );
}

// The icon with a wave every LOOP for as long as it shows: the app's own sign that it is working. With Reduce Motion on,
// Reanimated skips the repeat and the icon stays still.
export function WavingIcon() {
  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withTiming(LOOP, { duration: LOOP, easing: Easing.linear }), -1);
  }, [wave]);

  return <LaunchIcon wave={wave} />;
}

// One ring's lights, which always shine together.
function Ring({ ring, wave }: { ring: number; wave: SharedValue<number> }) {
  const { color, peak } = RINGS[ring];
  const lit = useAnimatedStyle(() => ({ opacity: peak * light(wave.value - ring * GAP) }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, lit]}>
      {TILES[ring].map((position, i) => (
        <View key={i} style={[styles.light, position, { backgroundColor: color }]} />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  icon: { width: LOGO_SIZE, height: LOGO_SIZE },
  light: { position: "absolute", width: TILE - 2 * INSET, height: TILE - 2 * INSET, borderRadius: 1 },
});
