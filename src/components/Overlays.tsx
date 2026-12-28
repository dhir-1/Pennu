import React, { useEffect } from 'react';
import { Image, Modal, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { NeoButton } from './NeoUI';

const SPLASH_PENGUIN = require('../../assets/splash-icon.png');

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[styles.scrim, { backgroundColor: theme.cardScrim }]}>
        <View style={styles.dialogWrap}>
          <View style={[styles.dialogShadow, { backgroundColor: theme.shadow }]} />
          <View style={[styles.dialogBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View
              style={[
                styles.dialogStripe,
                {
                  backgroundColor: destructive ? theme.danger : theme.yellow,
                  borderBottomColor: theme.border,
                },
              ]}
            />
            <View style={styles.dialogBody}>
              <Text style={[styles.dialogTitle, { color: theme.ink }]}>{title}</Text>
              <Text style={[styles.dialogMsg, { color: theme.muted }]}>{message}</Text>
              <View style={styles.dialogActions}>
                <NeoButton label={cancelLabel} onPress={onCancel} compact style={{ flex: 1 }} />
                <NeoButton
                  label={confirmLabel}
                  variant={destructive ? 'danger' : 'yellow'}
                  onPress={onConfirm}
                  compact
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ToastBanner({
  toast,
}: {
  toast: { message: string; tone: 'success' | 'info' | 'warn' | 'error'; nonce: number } | null;
}) {
  const { theme } = useTheme();
  if (!toast) return null;

  const bg =
    toast.tone === 'success'
      ? theme.mint
      : toast.tone === 'warn'
        ? theme.yellow
        : toast.tone === 'error'
          ? theme.danger
          : theme.blue;

  const icon: keyof typeof Ionicons.glyphMap =
    toast.tone === 'success'
      ? 'checkmark-circle'
      : toast.tone === 'warn'
        ? 'warning'
        : toast.tone === 'error'
          ? 'alert-circle'
          : 'information-circle';

  return (
    <Animated.View
      key={toast.nonce}
      entering={FadeInUp.duration(220).easing(Easing.out(Easing.cubic))}
      exiting={FadeOutUp.duration(180)}
      pointerEvents="none"
      style={styles.toastOuter}
    >
      <View style={[styles.toastShadow, { backgroundColor: theme.shadow }]} />
      <View style={[styles.toastBox, { backgroundColor: bg, borderColor: theme.border }]}>
        <Ionicons name={icon} size={16} color={theme.accentInk} />
        <Text style={[styles.toastText, { color: theme.accentInk }]}>{toast.message}</Text>
      </View>
    </Animated.View>
  );
}

/**
 * Animated in-app Pennu logo reveal played briefly (~950ms) on cold start.
 * Gives Pennu a memorable identity when opening without slowing the user down.
 */
export function SplashIntro({ onFinish }: { onFinish: () => void }) {
  const { theme } = useTheme();
  const logoScale = useSharedValue(0.65);
  const logoY = useSharedValue(16);
  const wordOpacity = useSharedValue(0);
  const containerOpacity = useSharedValue(1);

  useEffect(() => {
    logoScale.value = withSequence(
      withSpring(1.06, { damping: 12, stiffness: 220 }),
      withSpring(1, { damping: 16, stiffness: 260 })
    );
    logoY.value = withSpring(0, { damping: 16, stiffness: 220 });
    wordOpacity.value = withDelay(180, withTiming(1, { duration: 240 }));
    containerOpacity.value = withDelay(720, withTiming(0, { duration: 260 }));

    const timer = setTimeout(onFinish, 1000);
    return () => clearTimeout(timer);
  }, [logoScale, logoY, wordOpacity, containerOpacity, onFinish]);

  const wrapStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: logoY.value }, { scale: logoScale.value }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: wordOpacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.splashOverlay,
        { backgroundColor: theme.bg },
        wrapStyle,
      ]}
    >
      <Animated.View style={[styles.splashCardWrap, logoStyle]}>
        <View style={[styles.splashShadow, { backgroundColor: theme.shadow }]} />
        <View style={[styles.splashCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={[styles.splashStripe, { backgroundColor: theme.mint, borderBottomColor: theme.border }]} />
          <Image source={SPLASH_PENGUIN} style={styles.splashImg} resizeMode="contain" />
        </View>
      </Animated.View>
      <Animated.View style={[styles.splashWordWrap, wordStyle]}>
        <Text style={[styles.splashTitle, { color: theme.ink }]}>Pennu</Text>
        <Text style={[styles.splashTag, { color: theme.muted }]}>Calm money &amp; daily planner</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialogWrap: {
    width: '100%',
    maxWidth: 340,
    position: 'relative',
  },
  dialogShadow: {
    position: 'absolute',
    left: 3,
    top: 3,
    right: -3,
    bottom: -3,
    borderRadius: RADIUS.card,
  },
  dialogBox: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
  },
  dialogStripe: {
    height: 5,
    borderBottomWidth: BORDER.thin,
  },
  dialogBody: {
    padding: 16,
  },
  dialogTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  dialogMsg: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 6,
    lineHeight: 19,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  toastOuter: {
    position: 'absolute',
    top: 52,
    alignSelf: 'center',
    zIndex: 100,
    maxWidth: '88%',
  },
  toastShadow: {
    position: 'absolute',
    left: 2,
    top: 2,
    right: -2,
    bottom: -2,
    borderRadius: RADIUS.control,
  },
  toastBox: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 13,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashCardWrap: {
    position: 'relative',
  },
  splashShadow: {
    position: 'absolute',
    left: 4,
    top: 4,
    right: -4,
    bottom: -4,
    borderRadius: RADIUS.card,
  },
  splashCard: {
    width: 112,
    height: 112,
    borderWidth: 2.5,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 8,
    borderBottomWidth: 2,
  },
  splashImg: {
    width: 82,
    height: 82,
    marginTop: 8,
  },
  splashWordWrap: {
    alignItems: 'center',
    marginTop: 16,
  },
  splashTitle: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  splashTag: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 2,
  },
});
