import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../../context/AppDataContext';
import { useTheme } from '../../theme/ThemeContext';
import { BORDER, RADIUS } from '../../theme/tokens';
import { AnimatedSection, NeoCard, ScreenHeader } from '../../components/NeoUI';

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
  const { goals, notes, recurringExpenses, categories, budget } = useAppData();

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
      <ScreenHeader title="More" subtitle="Tools, insights, and local backup" />

      {items.map((item, idx) => (
        <AnimatedSection key={item.route} index={idx}>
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
    paddingVertical: 2,
  },
  countTxt: {
    fontSize: 11,
    fontWeight: '800',
  },
});
