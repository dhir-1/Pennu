import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme/ThemeContext';
import { BORDER, MOTION, RADIUS } from '../../theme/tokens';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_META: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  history: { label: 'History', icon: 'list-outline', activeIcon: 'list' },
  add: { label: 'Add', icon: 'add', activeIcon: 'add' },
  calendar: { label: 'Calendar', icon: 'calendar-outline', activeIcon: 'calendar' },
  more: { label: 'More', icon: 'grid-outline', activeIcon: 'grid' },
};

function TabItemButton({
  routeName,
  label,
  icon,
  activeIcon,
  isFocused,
  isLast,
  onPress,
}: {
  routeName: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
  isFocused: boolean;
  isLast: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const focusAnim = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    focusAnim.value = withSpring(isFocused ? 1 : 0, { damping: 14, stiffness: 260 });
  }, [isFocused, focusAnim]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -focusAnim.value * 1.5 },
      { scale: 1 + focusAnim.value * 0.08 },
    ],
  }));

  const isAdd = routeName === 'add';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      style={[
        styles.tabItem,
        !isLast && { borderRightWidth: 1, borderRightColor: theme.bgDot },
        isFocused && !isAdd && { backgroundColor: theme.yellow },
      ]}
    >
      {isFocused && !isAdd ? (
        <View style={[styles.activeBar, { backgroundColor: theme.border }]} />
      ) : null}

      {isAdd ? (
        <Animated.View
          style={[
            styles.addTile,
            {
              backgroundColor: isFocused ? theme.yellow : theme.mint,
              borderColor: theme.border,
            },
            iconStyle,
          ]}
        >
          <Ionicons name="add" size={20} color={theme.accentInk} />
        </Animated.View>
      ) : (
        <Animated.View style={iconStyle}>
          <Ionicons
            name={isFocused ? activeIcon : icon}
            size={19}
            color={isFocused ? theme.accentInk : theme.muted}
          />
        </Animated.View>
      )}

      <Text
        style={[
          styles.tabLabel,
          { color: isFocused || isAdd ? (isFocused ? theme.accentInk : theme.ink) : theme.muted },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function NeoTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.navBg,
          borderTopColor: theme.border,
          paddingBottom: Math.max(insets.bottom, 5),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name] ?? {
          label: route.name,
          icon: 'ellipse-outline' as const,
          activeIcon: 'ellipse' as const,
        };
        const isFocused = state.index === index;

        const onPress = () => {
          Haptics.selectionAsync().catch(() => {});
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <TabItemButton
            key={route.key}
            routeName={route.name}
            label={meta.label}
            icon={meta.icon}
            activeIcon={meta.activeIcon}
            isFocused={isFocused}
            isLast={index === state.routes.length - 1}
            onPress={onPress}
          />
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <NeoTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        transitionSpec: {
          animation: 'timing',
          config: { duration: MOTION.enterDuration },
        },
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="add" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: BORDER.width,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    gap: 2,
    position: 'relative',
  },
  activeBar: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 3,
  },
  addTile: {
    width: 30,
    height: 24,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});
