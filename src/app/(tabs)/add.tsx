import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { ScreenHeader } from '../../components/NeoUI';
import { TransactionForm } from '../../components/TransactionForm';
import type { TransactionType } from '../../types/models';

export default function AddTransactionScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string; date?: string }>();

  const initialType: TransactionType = params.type === 'income' ? 'income' : 'expense';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader title="Add entry" subtitle="Saved locally on your phone" />
      <TransactionForm
        initialType={initialType}
        initialDate={typeof params.date === 'string' ? params.date : undefined}
        onSaved={() => router.replace('/(tabs)')}
      />
    </View>
  );
}
