import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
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
 * Tiny crisp pixel-art hat / badge / companion prop perched on Pennu during active festivals.
 * Gently animates in sync with each festival's personality (respecting reducedMotion).
 */
export function FestivalMascotAccessory({
  festivalId,
  reducedMotion = false,
}: {
  festivalId: FestivalId;
  reducedMotion?: boolean;
}) {
  const bob = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(
      withSequence(
        withTiming(1, { duration: festivalId === 'sankranti' ? 1100 : 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: festivalId === 'sankranti' ? 1100 : 1400, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [festivalId, reducedMotion, bob]);

  const swayStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -bob.value * (festivalId === 'sankranti' ? 4 : festivalId === 'diwali' ? 2.5 : 1.5) },
      { rotate: `${(bob.value - 0.5) * (festivalId === 'republic' || festivalId === 'independence' ? 7 : festivalId === 'sankranti' ? 8 : 3)}deg` },
    ],
  }));

  if (festivalId === 'christmas') {
    return (
      <Animated.View pointerEvents="none" style={[styles.hatWrap, { top: 8, left: 15 }, swayStyle]}>
        <Svg width={44} height={28} viewBox="0 0 22 14">
          <Rect x={4} y={8} width={14} height={4} fill="#171717" />
          <Rect x={5} y={5} width={10} height={4} fill="#171717" />
          <Rect x={7} y={2} width={6} height={4} fill="#171717" />
          <Rect x={12} y={1} width={5} height={3} fill="#171717" />
          <Rect x={16} y={2} width={4} height={4} fill="#171717" />
          <Rect x={6} y={6} width={8} height={3} fill="#C94A3E" />
          <Rect x={8} y={3} width={5} height={3} fill="#D95D50" />
          <Rect x={12} y={2} width={4} height={2} fill="#C94A3E" />
          <Rect x={8} y={4} width={2} height={1} fill="#F2948A" />
          <Rect x={5} y={9} width={12} height={2} fill="#FFFDF7" />
          <Rect x={6} y={8} width={10} height={1} fill="#F0EBE1" />
          <Rect x={17} y={3} width={2} height={2} fill="#FFFDF7" />
        </Svg>
      </Animated.View>
    );
  }

  if (festivalId === 'new_year') {
    return (
      <Animated.View pointerEvents="none" style={[styles.hatWrap, { top: 6, left: 18 }, swayStyle]}>
        <Svg width={36} height={28} viewBox="0 0 18 14">
          <Polygon points="9,2 3,12 15,12" fill="#1E2746" stroke="#171717" strokeWidth={1.5} />
          <Polygon points="9,4 5,11 13,11" fill="#F2C94C" />
          <Rect x={6} y={7} width={6} height={2} fill="#7EA8F8" />
          <Rect x={4} y={11} width={10} height={2} fill="#FFFDF7" stroke="#171717" strokeWidth={0.8} />
          <Circle cx={9} cy={2} r={2} fill="#F2C94C" stroke="#171717" strokeWidth={0.8} />
        </Svg>
      </Animated.View>
    );
  }

  if (festivalId === 'sankranti') {
    // Mini colorful diamond kite bobbing & swaying beside Pennu
    return (
      <Animated.View pointerEvents="none" style={[styles.hatWrap, { top: 0, left: -10 }, swayStyle]}>
        <Svg width={28} height={34} viewBox="0 0 14 17">
          <Path d="M7,10 Q4,13 7,16" fill="none" stroke="#171717" strokeWidth={1} />
          <Polygon points="7,1 13,6 7,11 1,6" fill="#F28E2C" stroke="#171717" strokeWidth={1} />
          <Polygon points="7,1 13,6 7,6" fill="#F7CF45" />
          <Polygon points="7,6 7,11 1,6" fill="#E8635A" />
          <Polygon points="7,11 5,13 9,13" fill="#7BBCEB" stroke="#171717" strokeWidth={0.6} />
        </Svg>
      </Animated.View>
    );
  }

  if (festivalId === 'republic' || festivalId === 'independence') {
    // Tiny tricolor mini flag waving gently beside Pennu
    return (
      <Animated.View pointerEvents="none" style={[styles.hatWrap, { top: 10, left: -8 }, swayStyle]}>
        <Svg width={24} height={28} viewBox="0 0 12 14">
          <Rect x={2} y={1} width={1.4} height={13} fill="#5A4230" />
          <Rect x={3.4} y={1.5} width={8} height={2.3} fill="#E67E22" stroke="#171717" strokeWidth={0.4} />
          <Rect x={3.4} y={3.8} width={8} height={2.3} fill="#FFFFFF" stroke="#171717" strokeWidth={0.4} />
          <Circle cx={7.4} cy={4.95} r={0.85} fill="#1F3B82" />
          <Rect x={3.4} y={6.1} width={8} height={2.3} fill="#2E854A" stroke="#171717" strokeWidth={0.4} />
        </Svg>
      </Animated.View>
    );
  }

  if (festivalId === 'holi') {
    // Playful pastel gulal powder dots gently floating around Pennu
    return (
      <Animated.View pointerEvents="none" style={[styles.hatWrap, { top: 8, left: 2 }, swayStyle]}>
        <Svg width={68} height={26} viewBox="0 0 34 13">
          <Circle cx={5} cy={7} r={3} fill="#E96A98" />
          <Circle cx={10} cy={3} r={2} fill="#F7CA44" />
          <Circle cx={28} cy={6} r={3.2} fill="#4FC4AE" />
          <Circle cx={24} cy={2} r={2} fill="#7BB6F0" />
          <Circle cx={17} cy={4} r={2.2} fill="#9B72CF" />
          <Circle cx={13} cy={10} r={1.6} fill="#F7CA44" />
          <Circle cx={22} cy={10} r={1.6} fill="#E96A98" />
        </Svg>
      </Animated.View>
    );
  }

  if (festivalId === 'diwali') {
    // Warm golden sparkle crown halo gently floating & glowing
    return (
      <Animated.View pointerEvents="none" style={[styles.hatWrap, { top: 10, left: 19 }, swayStyle]}>
        <Svg width={36} height={22} viewBox="0 0 18 11">
          <Rect x={8} y={0} width={2} height={8} fill="#FFD65A" />
          <Rect x={5} y={3} width={8} height={2} fill="#FFD65A" />
          <Rect x={8} y={3} width={2} height={2} fill="#FFFDF7" />
          <Rect x={1} y={5} width={2} height={2} fill="#E87F3A" />
          <Rect x={15} y={5} width={2} height={2} fill="#E87F3A" />
          <Rect x={4} y={9} width={10} height={1.5} fill="#F7C948" />
        </Svg>
      </Animated.View>
    );
  }

  return null;
}

/** Distinct top garland / bunting / toran matching each festival! */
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

  const id = activeFestival.id;

  // Triangular pennant bunting for Republic / Independence Day (gently sways!)
  if (id === 'republic' || id === 'independence') {
    const flags = ['#E67E22', '#FFFFFF', '#2E854A', '#E67E22', '#FFFFFF', '#2E854A', '#E67E22', '#FFFFFF', '#2E854A'];
    return (
      <Animated.View pointerEvents="none" style={[styles.garlandWrap, oddStyle]}>
        <Svg width="100%" height={24} viewBox="0 0 360 24" preserveAspectRatio="none">
          <Path d="M0,4 L360,4" stroke={theme.border} strokeWidth={1.6} />
          {flags.map((fc, i) => {
            const x = i * 40;
            return (
              <Polygon
                key={i}
                points={`${x + 3},4 ${x + 37},4 ${x + 20},21`}
                fill={fc}
                stroke={theme.border}
                strokeWidth={1.2}
              />
            );
          })}
        </Svg>
      </Animated.View>
    );
  }

  // Hanging marigold toran & glowing lanterns for Diwali
  if (id === 'diwali') {
    const beads = ['#F7C948', '#E06E3B', '#F7C948', '#E06E3B', '#F7C948', '#E06E3B', '#F7C948', '#E06E3B', '#F7C948'];
    return (
      <View pointerEvents="none" style={styles.garlandWrap}>
        <Svg width="100%" height={22} viewBox="0 0 360 22" preserveAspectRatio="none">
          <Path d="M0,3 Q45,11 90,4 Q135,11 180,4 Q225,11 270,4 Q315,11 360,3" fill="none" stroke="#3B204A" strokeWidth={1.8} />
        </Svg>
        <View style={styles.bulbsRow}>
          {beads.map((c, idx) => (
            <Animated.View
              key={idx}
              style={[
                styles.marigold,
                { backgroundColor: c, borderColor: '#3B204A', marginTop: idx % 2 === 0 ? 5 : 9 },
                idx % 2 === 0 ? oddStyle : evenStyle,
              ]}
            />
          ))}
        </View>
      </View>
    );
  }

  // Colorful kite string for Sankranti (twinkling diamonds!)
  if (id === 'sankranti') {
    const kites = ['#F28E2C', '#F7CF45', '#E8635A', '#7BBCEB', '#F28E2C', '#74C7B8', '#E8635A'];
    return (
      <View pointerEvents="none" style={styles.garlandWrap}>
        <Svg width="100%" height={24} viewBox="0 0 360 24" preserveAspectRatio="none">
          <Path d="M0,6 Q90,14 180,6 Q270,14 360,6" fill="none" stroke="#2B7BB9" strokeWidth={1.5} />
        </Svg>
        <View style={styles.bulbsRow}>
          {kites.map((kc, i) => (
            <Animated.View
              key={i}
              style={[
                {
                  width: 11,
                  height: 11,
                  backgroundColor: kc,
                  borderColor: '#171717',
                  borderWidth: 1.2,
                  transform: [{ rotate: '45deg' }],
                  marginTop: i % 2 === 0 ? 5 : 9,
                },
                i % 2 === 0 ? oddStyle : evenStyle,
              ]}
            />
          ))}
        </View>
      </View>
    );
  }

  // Paint-splash confetti garland for Holi (gently twinkling splashes!)
  if (id === 'holi') {
    const splashes = ['#E96A98', '#F7CA44', '#4FC4AE', '#7BB6F0', '#9B72CF', '#E96A98', '#F7CA44', '#4FC4AE'];
    return (
      <View pointerEvents="none" style={styles.garlandWrap}>
        <View style={styles.bulbsRow}>
          {splashes.map((c, i) => (
            <Animated.View
              key={i}
              style={[
                {
                  width: i % 2 === 0 ? 18 : 13,
                  height: i % 2 === 0 ? 10 : 12,
                  borderRadius: 6,
                  backgroundColor: c,
                  borderWidth: 1.2,
                  borderColor: '#171717',
                  marginTop: i % 2 === 0 ? 2 : 7,
                },
                i % 2 === 0 ? oddStyle : evenStyle,
              ]}
            />
          ))}
        </View>
      </View>
    );
  }

  // Starlight bunting for New Year
  if (id === 'new_year') {
    const stars = ['#F2C94C', '#7EA8F8', '#FFFDF7', '#F2C94C', '#7FC7C2', '#F2C94C', '#7EA8F8', '#F2C94C'];
    return (
      <View pointerEvents="none" style={styles.garlandWrap}>
        <Svg width="100%" height={20} viewBox="0 0 360 20" preserveAspectRatio="none">
          <Path d="M0,4 Q60,12 120,4 Q180,12 240,4 Q300,12 360,4" fill="none" stroke="#1E2746" strokeWidth={1.6} />
        </Svg>
        <View style={styles.bulbsRow}>
          {stars.map((c, idx) => (
            <Animated.View
              key={idx}
              style={[
                {
                  width: 9,
                  height: 9,
                  backgroundColor: c,
                  borderColor: '#1E2746',
                  borderWidth: 1.2,
                  transform: [{ rotate: '45deg' }],
                  marginTop: idx % 2 === 0 ? 5 : 9,
                },
                idx % 2 === 0 ? oddStyle : evenStyle,
              ]}
            />
          ))}
        </View>
      </View>
    );
  }

  // Default: Christmas twinkling fairy lights garland
  const bulbColors = ['#C94A3E', '#F4D35E', '#4F9A65', '#C94A3E', '#8FC3E8', '#F4D35E', '#4F9A65', '#C94A3E', '#F4D35E'];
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
              { backgroundColor: c, borderColor: theme.border, marginTop: idx % 2 === 0 ? 7 : 10 },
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
  round,
}: {
  left: string;
  size: number;
  delay: number;
  dur: number;
  color: string;
  borderColor: string;
  round: boolean;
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
          borderRadius: round ? size / 2 : 0,
          backgroundColor: color,
          borderWidth: 0.75,
          borderColor,
        },
        anim,
      ]}
    />
  );
}

/** Subtle falling pixel snow (Christmas) / confetti (Holi, New Year) / warm sparks (Diwali) */
export function FestivalBackdropParticles({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { activeFestival, theme } = useTheme();
  if (!activeFestival || reducedMotion) return null;

  return (
    <View pointerEvents="none" style={styles.particlesLayer}>
      {FLAKES.map((f, idx) => (
        <FallingFlake
          key={`${activeFestival.id}-${idx}`}
          left={f.left}
          size={activeFestival.id === 'holi' ? f.size + 2 : f.size}
          delay={f.delay}
          dur={f.dur}
          round={activeFestival.id === 'holi' || activeFestival.id === 'diwali'}
          color={activeFestival.particleColors[idx % activeFestival.particleColors.length]}
          borderColor={activeFestival.id === 'christmas' && idx % 2 === 0 ? theme.blue : 'transparent'}
        />
      ))}
    </View>
  );
}

/** Unique custom animated pixel-art banner for every single festival! */
export function FestivalGreetingBanner({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { activeFestival, theme } = useTheme();
  const pulse = useSharedValue(1);
  const spin = useSharedValue(0);

  useEffect(() => {
    if (!activeFestival || reducedMotion) {
      pulse.value = 1;
      spin.value = 0;
      return;
    }
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 950, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.94, { duration: 950, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    spin.value = withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1, false);
  }, [activeFestival, reducedMotion, pulse, spin]);

  const iconPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));
  const iconSpinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  if (!activeFestival) return null;

  const id = activeFestival.id;
  const isRepublic = id === 'republic';
  const isIndependence = id === 'independence';

  const title =
    id === 'christmas'
      ? 'Merry Christmas!'
      : id === 'new_year'
        ? 'Happy New Year!'
        : id === 'sankranti'
          ? 'Happy Sankranti!'
          : id === 'republic'
            ? 'Happy Republic Day!'
            : id === 'holi'
              ? 'Happy Holi!'
              : id === 'independence'
                ? 'Happy Independence Day!'
                : 'Happy Diwali!';

  const subtitle =
    id === 'christmas'
      ? 'Cozy winter theme · auto-switches Dec 31'
      : id === 'new_year'
        ? 'Fresh start ahead · auto-switches Jan 4'
        : activeFestival.greeting;

  return (
    <View style={styles.bannerOuter}>
      <View style={[styles.bannerShadow, { backgroundColor: theme.shadow }]} />
      <View
        style={[
          styles.bannerInner,
          {
            backgroundColor: activeFestival.bannerBg,
            borderColor: theme.border,
          },
        ]}
      >
        {/* Top tricolor ribbon on Republic Day / Independence Day / Holi */}
        {isRepublic || isIndependence ? (
          <View style={styles.topRibbon}>
            <View style={{ flex: 1, backgroundColor: '#E67E22' }} />
            <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />
            <View style={{ flex: 1, backgroundColor: '#2E854A' }} />
          </View>
        ) : id === 'holi' ? (
          <View style={styles.topRibbon}>
            <View style={{ flex: 1, backgroundColor: '#F7CA44' }} />
            <View style={{ flex: 1, backgroundColor: '#4FC4AE' }} />
            <View style={{ flex: 1, backgroundColor: '#7BB6F0' }} />
            <View style={{ flex: 1, backgroundColor: '#9B72CF' }} />
          </View>
        ) : null}

        {/* Left custom animated pixel illustration */}
        <Animated.View style={id === 'republic' ? iconSpinStyle : iconPulseStyle}>
        {id === 'christmas' ? (
          <Svg width={28} height={28} viewBox="0 0 13 13">
            <Rect x={6} y={0} width={1} height={1} fill="#F4D35E" />
            <Rect x={5} y={1} width={3} height={2} fill="#F4D35E" />
            <Rect x={5} y={3} width={3} height={2} fill="#66B27A" />
            <Rect x={4} y={5} width={5} height={2} fill="#4F9A65" />
            <Rect x={2} y={7} width={9} height={2} fill="#3E8552" />
            <Rect x={1} y={9} width={11} height={2} fill="#2F6E42" />
            <Rect x={5} y={11} width={3} height={2} fill="#8C5A3C" />
            <Rect x={6} y={5} width={1} height={1} fill="#E05A4E" />
            <Rect x={4} y={8} width={1} height={1} fill="#F4D35E" />
            <Rect x={8} y={8} width={1} height={1} fill="#E05A4E" />
          </Svg>
        ) : id === 'new_year' ? (
          <Svg width={28} height={28} viewBox="0 0 14 14">
            {/* Pixel firework burst */}
            <Rect x={6} y={0} width={2} height={3} fill="#F7D86A" />
            <Rect x={6} y={11} width={2} height={3} fill="#7EA8F8" />
            <Rect x={0} y={6} width={3} height={2} fill="#7FC7C2" />
            <Rect x={11} y={6} width={3} height={2} fill="#F7D86A" />
            <Rect x={2} y={2} width={2} height={2} fill="#FFFFFF" />
            <Rect x={10} y={2} width={2} height={2} fill="#7EA8F8" />
            <Rect x={2} y={10} width={2} height={2} fill="#F7D86A" />
            <Rect x={10} y={10} width={2} height={2} fill="#FFFFFF" />
            <Rect x={5} y={5} width={4} height={4} fill="#F7D86A" />
            <Rect x={6} y={6} width={2} height={2} fill="#FFFFFF" />
          </Svg>
        ) : id === 'sankranti' ? (
          <Svg width={28} height={28} viewBox="0 0 14 14">
            {/* Diamond kite */}
            <Polygon points="7,0 13,5 7,10 1,5" fill="#F28E2C" stroke="#171717" strokeWidth={0.8} />
            <Polygon points="7,0 13,5 7,5" fill="#F7CF45" />
            <Polygon points="7,5 7,10 1,5" fill="#E8635A" />
            <Polygon points="7,10 4,13 10,13" fill="#FFFDF7" stroke="#171717" strokeWidth={0.7} />
          </Svg>
        ) : id === 'republic' ? (
          <Svg width={28} height={28} viewBox="0 0 14 14">
            {/* Ashoka-inspired navy wheel badge */}
            <Circle cx={7} cy={7} r={6} fill="#FFFFFF" stroke="#1F3B82" strokeWidth={1.6} />
            <Circle cx={7} cy={7} r={2} fill="#1F3B82" />
            <Rect x={6.4} y={1} width={1.2} height={12} fill="#1F3B82" />
            <Rect x={1} y={6.4} width={12} height={1.2} fill="#1F3B82" />
          </Svg>
        ) : id === 'independence' ? (
          <Svg width={28} height={28} viewBox="0 0 14 14">
            {/* Waving tricolor flag */}
            <Rect x={1} y={1} width={1.8} height={12.5} fill="#F2C94C" />
            <Rect x={2.8} y={2} width={10} height={2.8} fill="#E67E22" />
            <Rect x={2.8} y={4.8} width={10} height={2.8} fill="#FFFFFF" />
            <Circle cx={7.8} cy={6.2} r={1} fill="#1F3B82" />
            <Rect x={2.8} y={7.6} width={10} height={2.8} fill="#2E854A" />
          </Svg>
        ) : id === 'holi' ? (
          <Svg width={28} height={28} viewBox="0 0 14 14">
            {/* Color splash cluster */}
            <Circle cx={5} cy={5} r={4} fill="#F7CA44" />
            <Circle cx={9} cy={6} r={3.5} fill="#4FC4AE" />
            <Circle cx={6} cy={10} r={3.2} fill="#7BB6F0" />
            <Circle cx={11} cy={10} r={2.2} fill="#9B72CF" />
            <Circle cx={3} cy={11} r={1.8} fill="#FFFFFF" />
          </Svg>
        ) : (
          <Svg width={28} height={28} viewBox="0 0 14 14">
            {/* Glowing pixel diya lamp */}
            <Polygon points="7,0 9.5,4.5 7,6.5 4.5,4.5" fill="#FFD65A" />
            <Polygon points="7,2 8.2,4.5 7,5.8 5.8,4.5" fill="#FFFDF7" />
            <Path d="M1,8 Q7,14 13,8 L11,7 L3,7 Z" fill="#E06E3B" stroke="#FFD65A" strokeWidth={0.7} />
            <Rect x={3} y={7} width={8} height={1.4} fill="#F2992E" />
          </Svg>
        )}
        </Animated.View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.bannerTitle, { color: activeFestival.bannerTitleColor }]}>
            {title}
          </Text>
          <Text style={[styles.bannerSub, { color: activeFestival.bannerSubColor }]} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>

        {/* Right matching animated pixel illustration */}
        <Animated.View style={id === 'sankranti' ? iconSpinStyle : iconPulseStyle}>
        {id === 'christmas' ? (
          <Svg width={22} height={22} viewBox="0 0 10 10">
            <Rect x={1} y={3} width={8} height={7} fill="#C94A3E" stroke="#171717" strokeWidth={0.8} />
            <Rect x={4} y={3} width={2} height={7} fill="#F4D35E" />
            <Rect x={1} y={5} width={8} height={2} fill="#F4D35E" />
            <Rect x={3} y={1} width={2} height={2} fill="#F4D35E" />
            <Rect x={5} y={1} width={2} height={2} fill="#F4D35E" />
          </Svg>
        ) : id === 'new_year' ? (
          <Svg width={22} height={22} viewBox="0 0 12 12">
            <Rect x={5} y={1} width={2} height={10} fill="#7EA8F8" />
            <Rect x={1} y={5} width={10} height={2} fill="#7EA8F8" />
            <Rect x={4} y={4} width={4} height={4} fill="#F7D86A" />
          </Svg>
        ) : id === 'sankranti' ? (
          <Svg width={24} height={24} viewBox="0 0 12 12">
            {/* Warm golden sun */}
            <Circle cx={6} cy={6} r={3.5} fill="#F7CF45" />
            <Rect x={5.4} y={0.5} width={1.2} height={1.8} fill="#F7CF45" />
            <Rect x={5.4} y={9.7} width={1.2} height={1.8} fill="#F7CF45" />
            <Rect x={0.5} y={5.4} width={1.8} height={1.2} fill="#F7CF45" />
            <Rect x={9.7} y={5.4} width={1.8} height={1.2} fill="#F7CF45" />
          </Svg>
        ) : id === 'diwali' ? (
          <Svg width={26} height={26} viewBox="0 0 14 14">
            <Polygon points="7,0 9.5,4.5 7,6.5 4.5,4.5" fill="#FFD65A" />
            <Polygon points="7,2 8.2,4.5 7,5.8 5.8,4.5" fill="#FFFDF7" />
            <Path d="M1,8 Q7,14 13,8 L11,7 L3,7 Z" fill="#E06E3B" stroke="#FFD65A" strokeWidth={0.7} />
          </Svg>
        ) : id === 'holi' ? (
          <Svg width={24} height={24} viewBox="0 0 12 12">
            <Circle cx={3} cy={3} r={2.2} fill="#FFFFFF" />
            <Circle cx={8} cy={4} r={2.5} fill="#F7CA44" />
            <Circle cx={6} cy={9} r={2.4} fill="#4FC4AE" />
          </Svg>
        ) : (
          <Text style={{ fontSize: 18 }}>{activeFestival.emoji}</Text>
        )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hatWrap: {
    position: 'absolute',
    top: 8,
    left: 15,
    zIndex: 12,
  },
  garlandWrap: {
    position: 'relative',
    height: 22,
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
  marigold: {
    width: 11,
    height: 11,
    borderRadius: 6,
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
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    overflow: 'hidden',
  },
  topRibbon: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    flexDirection: 'row',
  },
  bannerTitle: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  bannerSub: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
});
