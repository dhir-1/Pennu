import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useMascot } from './MascotContext';
import {
  MASCOT_FRAMES_PER_ROW,
  MASCOT_STATES,
  pickRandomTapReaction,
  type MascotStateId,
} from './mascotState';
import { useTheme } from '../../theme/ThemeContext';
import { BORDER, RADIUS } from '../../theme/tokens';
import { FestivalMascotAccessory } from '../../components/FestivalDecor';

// Razor-sharp 6x nearest-neighbor per-state sheets (24 frames arranged 6x4, 216x216 px cells = 1:1 on 3x / 480dpi Android!).
// Each state PNG is 1296x864 px (well under GPU texture limits, ~11 KB each) — zero bilinear blur!
const STATE_COLS = 6;
const STATE_ROWS = 4;
const STATE_SHEETS: Record<MascotStateId, ReturnType<typeof require>> = {
  idle: require('../../../assets/mascot/states/idle.png'),
  greeting: require('../../../assets/mascot/states/greeting.png'),
  saved: require('../../../assets/mascot/states/saved.png'),
  income: require('../../../assets/mascot/states/income.png'),
  happy: require('../../../assets/mascot/states/happy.png'),
  thoughtful: require('../../../assets/mascot/states/thoughtful.png'),
  concerned: require('../../../assets/mascot/states/concerned.png'),
  celebrate: require('../../../assets/mascot/states/celebrate.png'),
  reminder: require('../../../assets/mascot/states/reminder.png'),
  thinking: require('../../../assets/mascot/states/thinking.png'),
  confused: require('../../../assets/mascot/states/confused.png'),
};

interface PenguinMascotProps {
  size?: number;
  showBubble?: boolean;
  onPress?: () => void;
  reducedMotionPref?: boolean;
}

export function PenguinMascot({
  size = 72,
  showBubble = true,
  onPress,
  reducedMotionPref = false,
}: PenguinMascotProps) {
  const { theme, activeFestival } = useTheme();
  const { reaction, trigger } = useMascot();
  const [frameIdx, setFrameIdx] = useState(0);
  const [osReduced, setOsReduced] = useState(false);
  const [visibleMsg, setVisibleMsg] = useState('');

  const bubbleOpacity = useSharedValue(0);
  const bubbleY = useSharedValue(6);
  const tapScale = useSharedValue(1);
  const tapY = useSharedValue(0);
  const tapRotate = useSharedValue(0);
  const lastTapStateRef = useRef<MascotStateId | undefined>(undefined);
  const tapMoveIdxRef = useRef(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setOsReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setOsReduced);
    return () => sub.remove();
  }, []);

  const reduceMotion = reducedMotionPref || osReduced;
  const meta = MASCOT_STATES[reaction.state];

  // Crisp 30 FPS playback during one-shot reactions, gentler ~12 FPS breathing during calm idle (saves battery!)
  useEffect(() => {
    if (reduceMotion) {
      setFrameIdx(reaction.state === 'idle' ? 0 : 8);
      return;
    }

    const startMs = Date.now();
    const intervalMs = reaction.state === 'idle' ? 84 : 33; // ~12 FPS calm idle / 30 FPS active reaction!
    setFrameIdx(0);

    const timer = setInterval(() => {
      const elapsed = Date.now() - startMs;
      if (meta.oneShot) {
        const idx = Math.min(
          MASCOT_FRAMES_PER_ROW - 1,
          Math.floor((elapsed / meta.durationMs) * MASCOT_FRAMES_PER_ROW)
        );
        setFrameIdx(idx);
      } else {
        const norm = (elapsed % meta.durationMs) / meta.durationMs;
        setFrameIdx(Math.floor(norm * MASCOT_FRAMES_PER_ROW) % MASCOT_FRAMES_PER_ROW);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [reaction.state, reaction.nonce, reduceMotion, meta.durationMs, meta.oneShot]);

  // Smooth speech bubble enter / exit (preserve last text while fading out so it never shows an empty box)
  useEffect(() => {
    if (showBubble && reaction.message) {
      setVisibleMsg(reaction.message);
      bubbleOpacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });
      bubbleY.value = withSpring(0, { damping: 18, stiffness: 280 });
    } else {
      bubbleOpacity.value = withTiming(0, { duration: 180 });
      bubbleY.value = withTiming(5, { duration: 180 });
      const clearTimer = setTimeout(() => setVisibleMsg(''), 200);
      return () => clearTimeout(clearTimer);
    }
  }, [reaction.message, reaction.nonce, showBubble, bubbleOpacity, bubbleY]);

  const bubbleStyle = useAnimatedStyle(() => ({
    opacity: bubbleOpacity.value,
    transform: [{ translateY: bubbleY.value }],
  }));

  const pressStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: tapY.value },
      { rotate: `${tapRotate.value}deg` },
      { scale: tapScale.value },
    ],
  }));

  const handleTap = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    if (!reduceMotion) {
      const move = tapMoveIdxRef.current % 3;
      tapMoveIdxRef.current += 1;

      if (move === 0) {
        // Cheerful little hop
        tapY.value = withSequence(
          withTiming(-11, { duration: 120, easing: Easing.out(Easing.quad) }),
          withSpring(0, { damping: 10, stiffness: 280 })
        );
        tapScale.value = withSequence(
          withTiming(1.08, { duration: 100 }),
          withSpring(1, { damping: 12, stiffness: 260 })
        );
      } else if (move === 1) {
        // Playful penguin wiggle
        tapRotate.value = withSequence(
          withTiming(-9, { duration: 75 }),
          withTiming(9, { duration: 95 }),
          withTiming(-5, { duration: 80 }),
          withSpring(0, { damping: 12, stiffness: 260 })
        );
        tapScale.value = withSequence(
          withTiming(0.92, { duration: 60 }),
          withSpring(1.05, { damping: 12, stiffness: 280 }),
          withSpring(1, { damping: 14, stiffness: 260 })
        );
      } else {
        // Happy double squish-pop
        tapScale.value = withSequence(
          withTiming(0.86, { duration: 65 }),
          withSpring(1.12, { damping: 9, stiffness: 320 }),
          withSpring(0.96, { damping: 11, stiffness: 280 }),
          withSpring(1, { damping: 14, stiffness: 260 })
        );
      }
    }

    if (onPress) {
      onPress();
    } else {
      const next = pickRandomTapReaction(lastTapStateRef.current);
      lastTapStateRef.current = next.state;
      trigger(next.state, next.message);
    }
  };

  const sheetW = STATE_COLS * size;
  const sheetH = STATE_ROWS * size;
  const col = frameIdx % STATE_COLS;
  const row = Math.floor(frameIdx / STATE_COLS);

  return (
    <View style={styles.anchor} pointerEvents="box-none">
      {showBubble && visibleMsg ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bubbleWrap,
            { right: size + 8 },
            bubbleStyle,
          ]}
        >
          <View style={styles.bubbleInnerWrap}>
            <View
              style={[
                styles.bubbleShadow,
                { backgroundColor: theme.shadow, borderRadius: RADIUS.badge },
              ]}
            />
            <View
              style={[
                styles.bubble,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: RADIUS.badge,
                },
              ]}
            >
              <Text style={[styles.bubbleText, { color: theme.ink }]} numberOfLines={2}>
                {visibleMsg}
              </Text>
            </View>
          </View>
        </Animated.View>
      ) : null}

      <Pressable
        onPress={handleTap}
        accessibilityRole="button"
        accessibilityLabel="Pennu penguin companion. Tap to greet."
        hitSlop={8}
      >
        <Animated.View style={[{ width: size, height: size, overflow: 'visible' }, pressStyle]}>
          <View style={{ width: size, height: size, overflow: 'hidden' }}>
            <Image
              source={STATE_SHEETS[reaction.state]}
              resizeMode="stretch"
              resizeMethod="scale"
              fadeDuration={0}
              style={{
                width: sheetW,
                height: sheetH,
                position: 'absolute',
                left: 0,
                top: 0,
                transform: [
                  { translateX: -col * size },
                  { translateY: -row * size },
                ],
              }}
            />
          </View>
          {activeFestival ? (
            <FestivalMascotAccessory festivalId={activeFestival.id} reducedMotion={reduceMotion} />
          ) : null}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  bubbleWrap: {
    position: 'absolute',
    top: 12,
    width: 210,
    alignItems: 'flex-end',
    zIndex: 10,
  },
  bubbleInnerWrap: {
    position: 'relative',
    maxWidth: 210,
  },
  bubbleShadow: {
    position: 'absolute',
    left: 2,
    top: 2,
    right: -2,
    bottom: -2,
  },
  bubble: {
    borderWidth: BORDER.width,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  bubbleText: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 15,
  },
});
