import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../theme/ThemeContext';
import { BORDER, RADIUS } from '../../theme/tokens';
import { AnimatedSection, BadgePill, NeoCard, ScreenHeader } from '../../components/NeoUI';

const PROFILE_PIC = require('../../../assets/pennu-profile-pic.png');

interface MenuItem {
  title: string;
  sub: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  route: string;
  count?: string;
}

export default function MoreScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { goals, notes, recurringExpenses, categories, budget, settings } = useAppData();

  const avatarTint =
    settings.profileAvatar === 'mint'
      ? theme.mint
      : settings.profileAvatar === 'blue'
        ? theme.blue
        : settings.profileAvatar === 'orange'
          ? theme.orange
          : theme.yellow;

  const items: MenuItem[] = [
    {
      title: 'Analytics',
      sub: 'Trends, category charts & offline insights',
      icon: 'stats-chart-outline',
      accent: theme.yellow,
      route: '/analytics',
    },
    {
      title: 'Spending limits',
      sub: budget.dailyEnabled || budget.weeklyEnabled ? 'Daily & weekly limits active' : 'Set daily and weekly caps',
      icon: 'speedometer-outline',
      accent: theme.orange,
      route: '/budgets',
    },
    {
      title: 'Savings goals',
      sub: 'Track milestones with manual deposits',
      icon: 'flag-outline',
      accent: theme.mint,
      route: '/goals',
      count: `${goals.length}`,
    },
    {
      title: 'Quick notes',
      sub: 'Ideas, checklists & things to remember',
      icon: 'document-text-outline',
      accent: theme.blue,
      route: '/notes',
      count: `${notes.length}`,
    },
    {
      title: 'Recurring expenses',
      sub: 'Optional templates (never auto-duplicated)',
      icon: 'repeat-outline',
      accent: theme.surface2,
      route: '/recurring',
      count: `${recurringExpenses.length}`,
    },
    {
      title: 'Categories',
      sub: 'Add, rename, or remove custom categories',
      icon: 'pricetags-outline',
      accent: theme.yellow,
      route: '/categories',
      count: `${categories.length}`,
    },
    {
      title: 'Settings & backup',
      sub: 'Currency, theme, notifications, JSON & CSV export',
      icon: 'settings-outline',
      accent: theme.mint,
      route: '/settings',
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{
        paddingTop: insets.top + 10,
        paddingHorizontal: 14,
        paddingBottom: 28,
        gap: 10,
      }}
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader title="More" subtitle="Profile, tools, and local backup" />

      <AnimatedSection index={0}>
        <Pressable
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            router.push('/profile');
          }}
        >
          <NeoCard accentColor={avatarTint} shadowOffset={3}>
            <View style={styles.row}>
              <View style={[styles.avatarBox, { backgroundColor: avatarTint, borderColor: theme.border }]}>
                <Image source={PROFILE_PIC} style={styles.avatarImg} resizeMode="cover" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.profileName, { color: theme.ink }]} numberOfLines={1}>
                  {settings.profileName || 'My profile'}
                </Text>
                <Text style={[styles.sub, { color: theme.muted }]} numberOfLines={1}>
                  {settings.profileBio || 'Edit name, bio & stats'}
                </Text>
              </View>
              <BadgePill label="Local" color={theme.mint} />
              <Ionicons name="chevron-forward" size={18} color={theme.muted} />
            </View>
          </NeoCard>
        </Pressable>
      </AnimatedSection>

      {items.map((item, idx) => (
        <AnimatedSection key={item.route} index={idx + 1}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push(item.route as any);
            }}
          >
            <NeoCard>
              <View style={styles.row}>
                <View style={[styles.iconBox, { backgroundColor: item.accent, borderColor: theme.border }]}>
                  <Ionicons name={item.icon} size={19} color={item.accent === theme.surface2 ? theme.ink : theme.accentInk} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.title, { color: theme.ink }]}>{item.title}</Text>
                  <Text style={[styles.sub, { color: theme.muted }]} numberOfLines={1}>
                    {item.sub}
                  </Text>
                </View>
                {item.count ? (
                  <View style={[styles.countBadge, { backgroundColor: theme.surface2, borderColor: theme.border }]}>
                    <Text style={[styles.countTxt, { color: theme.ink }]}>{item.count}</Text>
                  </View>
                ) : null}
                <Ionicons name="chevron-forward" size={18} color={theme.muted} />
              </View>
            </NeoCard>
          </Pressable>
        </AnimatedSection>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: BORDER.width,
    overflow: 'hidden',
    padding: 1,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 21,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '900',
  },
  title: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  sub: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  countBadge: {
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.badge,
    paddingHorizontal: 7,
    paddingVertical: 3,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 26,
  },
  countTxt: {
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 13,
    includeFontPadding: false,
  },
});
