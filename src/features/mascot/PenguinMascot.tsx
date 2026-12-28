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
  MASCOT_ROWS,
  MASCOT_STATES,
  pickRandomTapReaction,
  type MascotStateId,
} from './mascotState';
import { useTheme } from '../../theme/ThemeContext';
import { BORDER, RADIUS } from '../../theme/tokens';

// 3x nearest-neighbor upscaled sprite atlas (2592 x 1188, 11 states x 24 frames, 108x108 px cells)
const PENGUIN_ATLAS = require('../../../assets/mascot/pennu-penguin-atlas.png');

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
  const { theme } = useTheme();
  const { reaction, trigger } = useMascot();
  const [frameIdx, setFrameIdx] = useState(0);
  const [osReduced, setOsReduced] = useState(false);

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

  // Smooth speech bubble enter / exit
  useEffect(() => {
    if (showBubble && reaction.message) {
      bubbleOpacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) });
      bubbleY.value = withSpring(0, { damping: 18, stiffness: 280 });
    } else {
      bubbleOpacity.value = withTiming(0, { duration: 180 });
      bubbleY.value = withTiming(5, { duration: 180 });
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

  const sheetW = MASCOT_FRAMES_PER_ROW * size;
  const sheetH = MASCOT_ROWS * size;

  return (
    <View style={styles.anchor} pointerEvents="box-none">
      {showBubble && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bubbleWrap,
            { right: size + 8 },
            bubbleStyle,
          ]}
        >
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
              {reaction.message || ' '}
            </Text>
          </View>
        </Animated.View>
      )}

      <Pressable
        onPress={handleTap}
        accessibilityRole="button"
        accessibilityLabel="Pennu penguin companion. Tap to greet."
        hitSlop={8}
      >
        <Animated.View style={[{ width: size, height: size, overflow: 'hidden' }, pressStyle]}>
          <Image
            source={PENGUIN_ATLAS}
            resizeMode="stretch"
            fadeDuration={0}
            style={{
              width: sheetW,
              height: sheetH,
              position: 'absolute',
              left: 0,
              top: 0,
              transform: [
                { translateX: -frameIdx * size },
                { translateY: -meta.row * size },
              ],
            }}
          />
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
    maxWidth: 196,
    zIndex: 10,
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
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  bubbleText: {
    fontSize: 11.5,
    fontWeight: '700',
    lineHeight: 15,
  },
});
