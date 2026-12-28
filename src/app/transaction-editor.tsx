import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { EmptyState, ScreenHeader } from '../components/NeoUI';
import { TransactionForm } from '../components/TransactionForm';

export default function TransactionEditorScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { transactions } = useAppData();

  const existing = useMemo(() => transactions.find((t) => t.id === id) ?? null, [transactions, id]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader
        title="Edit entry"
        subtitle="Fix amount, date, category, or note"
        onBack={() => router.back()}
      />
      {!existing ? (
        <EmptyState
          icon="alert-circle-outline"
          title="Entry not found"
          message="It may have already been deleted."
        />
      ) : (
        <TransactionForm
          existing={existing}
          onSaved={() => router.back()}
          onDeleted={() => router.back()}
        />
      )}
    </View>
  );
}
