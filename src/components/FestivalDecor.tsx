import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import type { FestivalId } from '../theme/festivals';
import { BORDER, RADIUS } from '../theme/tokens';

/**
 * Tiny crisp pixel-art hat / crown perched on the Pennu penguin's head during active festivals.
 * Rendered inside the penguin's animated wrapper so it hops, wiggles & squishes WITH the penguin!
 */
export function FestivalMascotAccessory({ festivalId }: { festivalId: FestivalId }) {
  if (festivalId === 'christmas') {
    // Crisp pixel Santa hat tilted cozily on the penguin's head
    return (
      <View pointerEvents="none" style={styles.hatWrap}>
        <Svg width={44} height={28} viewBox="0 0 22 14">
          {/* Dark pixel outline */}
          <Rect x={4} y={8} width={14} height={4} fill="#171717" />
          <Rect x={5} y={5} width={10} height={4} fill="#171717" />
          <Rect x={7} y={2} width={6} height={4} fill="#171717" />
          <Rect x={12} y={1} width={5} height={3} fill="#171717" />
          <Rect x={16} y={2} width={4} height={4} fill="#171717" />
          {/* Berry red hat body */}
          <Rect x={6} y={6} width={8} height={3} fill="#C94A3E" />
          <Rect x={8} y={3} width={5} height={3} fill="#D95D50" />
          <Rect x={12} y={2} width={4} height={2} fill="#C94A3E" />
          {/* Highlight */}
          <Rect x={8} y={4} width={2} height={1} fill="#F2948A" />
          {/* Fluffy white brim */}
          <Rect x={5} y={9} width={12} height={2} fill="#FFFDF7" />
          <Rect x={6} y={8} width={10} height={1} fill="#F0EBE1" />
          {/* White pom-pom */}
          <Rect x={17} y={3} width={2} height={2} fill="#FFFDF7" />
        </Svg>
      </View>
    );
  }

  if (festivalId === 'new_year') {
    // Cute golden pixel party hat perched right on the penguin's head (top ~28dp in 72dp cell)
    return (
      <View pointerEvents="none" style={[styles.hatWrap, { top: 8, left: 19 }]}>
        <Svg width={36} height={26} viewBox="0 0 18 13">
          <Rect x={4} y={9} width={10} height={3} fill="#171717" />
          <Rect x={5} y={6} width={8} height={3} fill="#171717" />
          <Rect x={7} y={3} width={4} height={3} fill="#171717" />
          <Rect x={8} y={0} width={2} height={3} fill="#F2CE5B" />
          <Rect x={5} y={10} width={8} height={1} fill="#FFFDF7" />
          <Rect x={6} y={7} width={6} height={2} fill="#F2CE5B" />
          <Rect x={8} y={4} width={2} height={2} fill="#8FB3DE" />
        </Svg>
      </View>
    );
  }

  if (festivalId === 'diwali') {
    // Warm golden sparkle crown halo just above the penguin's head
    return (
      <View pointerEvents="none" style={[styles.hatWrap, { top: 10, left: 21 }]}>
        <Svg width={32} height={20} viewBox="0 0 16 10">
          <Rect x={7} y={0} width={2} height={6} fill="#F7C948" />
          <Rect x={5} y={2} width={6} height={2} fill="#F7C948" />
          <Rect x={7} y={2} width={2} height={2} fill="#FFFDF7" />
          <Rect x={1} y={4} width={2} height={2} fill="#E87F3A" />
          <Rect x={13} y={4} width={2} height={2} fill="#E87F3A" />
        </Svg>
      </View>
    );
  }

  return null;
}

/** Tiny twinkling pixel garland draped across the top of the Home screen */
export function FestivalGarland({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { activeFestival, theme } = useTheme();
  const twinkle = useSharedValue(1);

  useEffect(() => {
    if (!activeFestival || reducedMotion) {
      twinkle.value = 1;
      return;
    }
    twinkle.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [activeFestival, reducedMotion, twinkle]);

  const oddStyle = useAnimatedStyle(() => ({ opacity: twinkle.value }));
  const evenStyle = useAnimatedStyle(() => ({ opacity: 1.45 - twinkle.value }));

  if (!activeFestival) return null;

  const isXmas = activeFestival.id === 'christmas';
  const bulbColors = isXmas
    ? ['#C94A3E', '#F4D35E', '#4F9A65', '#C94A3E', '#8FC3E8', '#F4D35E', '#4F9A65', '#C94A3E', '#F4D35E']
    : activeFestival.particleColors;

  return (
    <View pointerEvents="none" style={styles.garlandWrap}>
      <Svg width="100%" height={20} viewBox="0 0 360 20" preserveAspectRatio="none">
        <Path
          d="M0,4 Q45,14 90,6 Q135,14 180,6 Q225,14 270,6 Q315,14 360,4"
          fill="none"
          stroke={theme.border}
          strokeWidth={1.6}
        />
      </Svg>
      <View style={styles.bulbsRow}>
        {bulbColors.map((c, idx) => (
          <Animated.View
            key={idx}
            style={[
              styles.bulb,
              {
                backgroundColor: c,
                borderColor: theme.border,
                marginTop: idx % 2 === 0 ? 7 : 10,
              },
              idx % 2 === 0 ? oddStyle : evenStyle,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const FLAKES = [
  { left: '6%', size: 6, delay: 0, dur: 5200 },
  { left: '19%', size: 5, delay: 900, dur: 6100 },
  { left: '34%', size: 7, delay: 400, dur: 5600 },
  { left: '49%', size: 5, delay: 1600, dur: 6400 },
  { left: '64%', size: 6, delay: 200, dur: 5000 },
  { left: '78%', size: 5, delay: 1200, dur: 5800 },
  { left: '91%', size: 7, delay: 700, dur: 6200 },
  { left: '28%', size: 4, delay: 2100, dur: 6800 },
  { left: '72%', size: 4, delay: 2500, dur: 5900 },
] as const;

function FallingFlake({
  left,
  size,
  delay,
  dur,
  color,
  borderColor,
}: {
  left: string;
  size: number;
  delay: number;
  dur: number;
  color: string;
  borderColor: string;
}) {
  const y = useSharedValue(-16);
  const op = useSharedValue(0);

  useEffect(() => {
    y.value = withDelay(
      delay,
      withRepeat(withTiming(340, { duration: dur, easing: Easing.linear }), -1, false)
    );
    op.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.65, { duration: 400 }),
          withTiming(0.55, { duration: dur - 1200 }),
          withTiming(0, { duration: 800 })
        ),
        -1,
        false
      )
    );
  }, [delay, dur, y, op]);

  const anim = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [{ translateY: y.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: left as `${number}%`,
          top: 0,
          width: size,
          height: size,
          backgroundColor: color,
          borderWidth: 0.75,
          borderColor,
        },
        anim,
      ]}
    />
  );
}

/** Subtle falling pixel snow (Christmas) / sparkles (New Year, Diwali) behind Home header cards */
export function FestivalBackdropParticles({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { activeFestival, theme } = useTheme();
  if (!activeFestival || reducedMotion) return null;

  return (
    <View pointerEvents="none" style={styles.particlesLayer}>
      {FLAKES.map((f, idx) => (
        <FallingFlake
          key={`${activeFestival.id}-${idx}`}
          left={f.left}
          size={f.size}
          delay={f.delay}
          dur={f.dur}
          color={activeFestival.particleColors[idx % activeFestival.particleColors.length]}
          borderColor={activeFestival.id === 'christmas' && idx % 2 === 0 ? theme.blue : 'transparent'}
        />
      ))}
    </View>
  );
}

/** Cute pixel pine tree / gift / festive icon banner shown on Home when a festival is active */
export function FestivalGreetingBanner() {
  const { activeFestival, theme } = useTheme();
  if (!activeFestival) return null;

  const isXmas = activeFestival.id === 'christmas';

  return (
    <View style={styles.bannerOuter}>
      <View style={[styles.bannerShadow, { backgroundColor: theme.shadow }]} />
      <View
        style={[
          styles.bannerInner,
          {
            backgroundColor: isXmas ? '#2B5B3F' : theme.orange,
            borderColor: theme.border,
          },
        ]}
      >
        {isXmas ? (
          <Svg width={26} height={26} viewBox="0 0 13 13">
            {/* Pixel Christmas tree */}
            <Rect x={6} y={0} width={1} height={1} fill="#F4D35E" />
            <Rect x={5} y={1} width={3} height={2} fill="#F4D35E" />
            <Rect x={5} y={3} width={3} height={2} fill="#66B27A" />
            <Rect x={4} y={5} width={5} height={2} fill="#4F9A65" />
            <Rect x={2} y={7} width={9} height={2} fill="#3E8552" />
            <Rect x={1} y={9} width={11} height={2} fill="#2F6E42" />
            <Rect x={5} y={11} width={3} height={2} fill="#8C5A3C" />
            {/* Tiny ornaments */}
            <Rect x={6} y={5} width={1} height={1} fill="#E05A4E" />
            <Rect x={4} y={8} width={1} height={1} fill="#F4D35E" />
            <Rect x={8} y={8} width={1} height={1} fill="#E05A4E" />
            <Rect x={6} y={10} width={1} height={1} fill="#8FC3E8" />
          </Svg>
        ) : (
          <Text style={{ fontSize: 18 }}>{activeFestival.emoji}</Text>
        )}

        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>
            {isXmas ? 'Merry Christmas!' : `Happy ${activeFestival.name}!`}
          </Text>
          <Text style={styles.bannerSub}>
            {isXmas ? 'Cozy winter theme · auto-switches Dec 31' : activeFestival.greeting}
          </Text>
        </View>

        {isXmas ? (
          <Svg width={20} height={20} viewBox="0 0 10 10">
            {/* Cute pixel gift box */}
            <Rect x={1} y={3} width={8} height={7} fill="#C94A3E" stroke="#171717" strokeWidth={0.8} />
            <Rect x={4} y={3} width={2} height={7} fill="#F4D35E" />
            <Rect x={1} y={5} width={8} height={2} fill="#F4D35E" />
            <Rect x={3} y={1} width={2} height={2} fill="#F4D35E" />
            <Rect x={5} y={1} width={2} height={2} fill="#F4D35E" />
          </Svg>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hatWrap: {
    position: 'absolute',
    // Penguin head top inside 72x72 cell is at y=28dp (bbox 42/108*72); hat brim sits at y=22px in 28px SVG -> 28-20=8dp
    top: 8,
    left: 15,
    zIndex: 12,
  },
  garlandWrap: {
    position: 'relative',
    height: 20,
    marginHorizontal: -14,
    marginTop: -6,
    marginBottom: -4,
  },
  bulbsRow: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bulb: {
    width: 8,
    height: 10,
    borderRadius: 4,
    borderWidth: 1.2,
  },
  particlesLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 360,
    overflow: 'hidden',
    zIndex: 0,
  },
  bannerOuter: {
    position: 'relative',
  },
  bannerShadow: {
    position: 'absolute',
    top: 2,
    left: 2,
    right: -2,
    bottom: -2,
    borderRadius: RADIUS.card,
  },
  bannerInner: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.card,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFDF7',
  },
  bannerSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#E6EFE7',
    marginTop: 1,
  },
});
