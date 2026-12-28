import React, { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, MOTION, RADIUS } from '../theme/tokens';
import type { CategoryBreakdownItem } from '../utils/calculations';

interface NeoCardProps {
  children: React.ReactNode;
  accentColor?: string;
  headerLeft?: string;
  headerRight?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  shadowOffset?: number;
  overflowVisible?: boolean;
}

export function NeoCard({
  children,
  accentColor,
  headerLeft,
  headerRight,
  style,
  contentStyle,
  shadowOffset = 2,
  overflowVisible = false,
}: NeoCardProps) {
  const { theme } = useTheme();
  return (
    <View style={[styles.cardOuter, style]}>
      <View
        style={[
          styles.cardShadow,
          {
            backgroundColor: theme.shadow,
            top: shadowOffset,
            left: shadowOffset,
            right: -shadowOffset,
            bottom: -shadowOffset,
            borderRadius: RADIUS.card,
          },
        ]}
      />
      <View
        style={[
          styles.cardInner,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: RADIUS.card,
            overflow: overflowVisible ? 'visible' : 'hidden',
          },
        ]}
      >
        {accentColor ? (
          <View
            style={[
              styles.stripe,
              {
                backgroundColor: accentColor,
                borderBottomColor: theme.border,
              },
            ]}
          />
        ) : null}
        {headerLeft || headerRight ? (
          <View style={styles.cardHeader}>
            {headerLeft ? (
              <Text style={[styles.cardHeaderText, { color: theme.muted }]}>{headerLeft}</Text>
            ) : (
              <View />
            )}
            {headerRight ?? null}
          </View>
        ) : null}
        <View style={[styles.cardBody, contentStyle]}>{children}</View>
      </View>
    </View>
  );
}

interface NeoButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'yellow' | 'mint' | 'orange' | 'blue' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function NeoButton({
  label,
  onPress,
  variant = 'default',
  icon,
  disabled = false,
  compact = false,
  style,
  accessibilityLabel,
}: NeoButtonProps) {
  const { theme } = useTheme();
  const press = useSharedValue(0);

  const bg =
    variant === 'yellow'
      ? theme.yellow
      : variant === 'mint'
        ? theme.mint
        : variant === 'orange'
          ? theme.orange
          : variant === 'blue'
            ? theme.blue
            : variant === 'danger'
              ? theme.danger
              : theme.surface;

  const fg = variant === 'default' ? theme.ink : theme.accentInk;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: press.value * 1.5 },
      { translateY: press.value * 1.5 },
      { scale: 1 - press.value * 0.025 },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 1 - press.value * 0.65,
  }));

  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      onPressIn={() => {
        if (!disabled) press.value = withTiming(1, { duration: MOTION.pressMs });
      }}
      onPressOut={() => {
        press.value = withSpring(0, MOTION.spring);
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={[{ opacity: disabled ? 0.55 : 1 }, style]}
    >
      <View style={styles.btnWrap}>
        <Animated.View
          style={[
            styles.btnShadow,
            { backgroundColor: theme.shadow, borderRadius: RADIUS.control },
            shadowStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.btnInner,
            {
              backgroundColor: bg,
              borderColor: theme.border,
              borderRadius: RADIUS.control,
              paddingVertical: compact ? 7 : 11,
              paddingHorizontal: compact ? 10 : 14,
            },
            animatedStyle,
          ]}
        >
          {icon ? <Ionicons name={icon} size={compact ? 14 : 16} color={fg} /> : null}
          <Text style={[styles.btnText, { color: fg, fontSize: compact ? 12 : 13.5 }]}>{label}</Text>
        </Animated.View>
      </View>
    </Pressable>
  );
}

export function BadgePill({
  label,
  color,
  textColor,
  style,
}: {
  label: string;
  color?: string;
  textColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useTheme();
  const bg = color ?? theme.surface2;
  const fg = textColor ?? (color ? theme.accentInk : theme.ink);
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: bg, borderColor: theme.border, borderRadius: RADIUS.badge },
        style,
      ]}
    >
      <Text style={[styles.pillText, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function AnimatedSection({
  index = 0,
  children,
  style,
}: {
  index?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 8) * MOTION.staggerStep)
        .duration(MOTION.enterDuration)
        .easing(Easing.out(Easing.cubic))}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function AnimatedProgressBar({
  progress,
  color,
  height = 11,
}: {
  progress: number; // 0..1+
  color: string;
  height?: number;
}) {
  const { theme } = useTheme();
  const pct = Math.max(0, Math.min(1, progress));
  const widthPct = useSharedValue(0);

  useEffect(() => {
    widthPct.value = withTiming(pct * 100, {
      duration: MOTION.barDuration,
      easing: Easing.out(Easing.cubic),
    });
  }, [pct, widthPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPct.value}%`,
    backgroundColor: color,
  }));

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: theme.surface2,
          borderColor: theme.border,
          borderRadius: RADIUS.track,
        },
      ]}
    >
      <Animated.View style={[styles.fill, fillStyle]} />
    </View>
  );
}

function AnimatedSegment({
  percentage,
  color,
  isLast,
  borderColor,
}: {
  percentage: number;
  color: string;
  isLast: boolean;
  borderColor: string;
}) {
  const flexVal = useSharedValue(0);

  useEffect(() => {
    flexVal.value = withTiming(Math.max(percentage, 0.5), {
      duration: 460,
      easing: Easing.out(Easing.cubic),
    });
  }, [percentage, flexVal]);

  const style = useAnimatedStyle(() => ({
    flex: flexVal.value,
    backgroundColor: color,
  }));

  return (
    <Animated.View
      style={[
        styles.segment,
        !isLast && { borderRightWidth: BORDER.thin, borderRightColor: borderColor },
        style,
      ]}
    />
  );
}

export function StackedCategoryBar({
  items,
  formatMoney,
}: {
  items: CategoryBreakdownItem[];
  formatMoney: (paise: number) => string;
}) {
  const { theme } = useTheme();
  if (items.length === 0) {
    return (
      <Text style={{ fontSize: 12, color: theme.muted, fontWeight: '600' }}>
        No expenses recorded in this month yet.
      </Text>
    );
  }
  const top = items.slice(0, 4);
  const rest = items.slice(4);
  const restTotal = rest.reduce((acc, r) => acc + r.amountPaise, 0);
  const restPct = rest.reduce((acc, r) => acc + r.percentage, 0);
  const display =
    restTotal > 0
      ? [
          ...top,
          {
            categoryKey: '__rest__',
            name: 'Other',
            icon: 'ellipsis-horizontal-circle-outline',
            color: theme.surface2,
            amountPaise: restTotal,
            percentage: restPct,
            count: rest.reduce((a, r) => a + r.count, 0),
          },
        ]
      : top;

  return (
    <View>
      <View style={[styles.stackBar, { borderColor: theme.border, backgroundColor: theme.surface2 }]}>
        {display.map((item, idx) => (
          <AnimatedSegment
            key={item.categoryKey}
            percentage={item.percentage}
            color={item.color}
            isLast={idx === display.length - 1}
            borderColor={theme.border}
          />
        ))}
      </View>
      <View style={styles.legend}>
        {display.map((item) => (
          <View key={item.categoryKey} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color, borderColor: theme.border }]} />
            <Text style={[styles.legendText, { color: theme.ink }]}>
              {item.name} {Math.round(item.percentage)}%
            </Text>
            <Text style={[styles.legendSub, { color: theme.muted }]}>
              ({formatMoney(item.amountPaise)})
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.emptyWrap}>
      <View style={[styles.emptyIconBox, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
        <Ionicons name={icon} size={24} color={theme.ink} />
      </View>
      <Text style={[styles.emptyTitle, { color: theme.ink }]}>{title}</Text>
      <Text style={[styles.emptyMsg, { color: theme.muted }]}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={{ marginTop: 12 }}>
          <NeoButton label={actionLabel} variant="yellow" icon="add" onPress={onAction} compact />
        </View>
      ) : null}
    </View>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        {onBack ? (
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onBack();
            }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={[
              styles.backBtn,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Ionicons name="arrow-back" size={18} color={theme.ink} />
          </Pressable>
        ) : null}
        <View style={{ flexShrink: 1 }}>
          <Text style={[styles.screenTitle, { color: theme.ink }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.screenSubtitle, { color: theme.muted }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right ?? null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    position: 'relative',
  },
  cardShadow: {
    position: 'absolute',
  },
  cardInner: {
    borderWidth: BORDER.width,
  },
  stripe: {
    height: BORDER.stripe,
    borderBottomWidth: BORDER.thin,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 9,
  },
  cardHeaderText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  cardBody: {
    padding: 12,
  },
  btnWrap: {
    position: 'relative',
  },
  btnShadow: {
    position: 'absolute',
    left: 2,
    top: 2,
    right: -2,
    bottom: -2,
  },
  btnInner: {
    borderWidth: BORDER.width,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  btnText: {
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  pill: {
    borderWidth: BORDER.thin,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
    lineHeight: 13,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  track: {
    width: '100%',
    borderWidth: BORDER.width,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  stackBar: {
    height: 14,
    flexDirection: 'row',
    borderWidth: BORDER.width,
    borderRadius: RADIUS.track,
    overflow: 'hidden',
    marginBottom: 9,
  },
  segment: {
    height: '100%',
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 10,
    rowGap: 5,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderWidth: BORDER.thin,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
  },
  legendSub: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 14,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyMsg: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  screenSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
});
