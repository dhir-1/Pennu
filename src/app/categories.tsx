import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { NeoButton, NeoCard, ScreenHeader } from '../components/NeoUI';
import { ConfirmDialog } from '../components/Overlays';
import type { Category, TransactionType } from '../types/models';

const COLORS = ['#F29E4C', '#F4D35E', '#B8D8C0', '#A9C7E8', '#E8A59E', '#D9C8A9'];
const ICONS = [
  'restaurant-outline',
  'bus-outline',
  'bag-outline',
  'cart-outline',
  'medkit-outline',
  'book-outline',
  'film-outline',
  'receipt-outline',
  'briefcase-outline',
  'cash-outline',
  'gift-outline',
  'cafe-outline',
];

export default function CategoriesScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { categories, addCategory, editCategory, removeCategory } = useAppData();

  const [tab, setTab] = useState<TransactionType>('expense');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [icon, setIcon] = useState(ICONS[0]);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const list = categories.filter((c) => c.type === tab);

  const openNew = () => {
    setEditing(null);
    setName('');
    setColor(COLORS[0]);
    setIcon(ICONS[0]);
    setOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setOpen(true);
  };

  const save = async () => {
    if (!name.trim()) return;
    if (editing) {
      await editCategory(editing.id, { name: name.trim(), icon, color });
    } else {
      await addCategory({ name: name.trim(), type: tab, icon, color });
    }
    setOpen(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader
        title="Categories"
        subtitle="Past entries keep their label if deleted"
        onBack={() => router.back()}
        right={<NeoButton label="Add" icon="add" variant="yellow" compact onPress={openNew} />}
      />

      <View style={styles.tabRow}>
        <Pressable
          onPress={() => setTab('expense')}
          style={[styles.tabBtn, { backgroundColor: tab === 'expense' ? theme.orange : theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.tabTxt, { color: tab === 'expense' ? theme.accentInk : theme.ink }]}>Expense</Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('income')}
          style={[styles.tabBtn, { backgroundColor: tab === 'income' ? theme.mint : theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.tabTxt, { color: tab === 'income' ? theme.accentInk : theme.ink }]}>Income</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 8 }} showsVerticalScrollIndicator={false}>
        {list.map((cat) => (
          <NeoCard key={cat.id}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: cat.color, borderColor: theme.border }]}>
                <Ionicons name={cat.icon as keyof typeof Ionicons.glyphMap} size={17} color={theme.accentInk} />
              </View>
              <Text style={[styles.name, { color: theme.ink }]}>{cat.name}</Text>
              <Pressable onPress={() => openEdit(cat)} hitSlop={8}>
                <Ionicons name="pencil" size={17} color={theme.ink} />
              </Pressable>
              <Pressable onPress={() => setDeleteTarget(cat)} hitSlop={8}>
                <Ionicons name="trash-outline" size={17} color={theme.danger} />
              </Pressable>
            </View>
          </NeoCard>
        ))}
      </ScrollView>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={[styles.scrim, { backgroundColor: theme.cardScrim }]}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.ink }]}>{editing ? 'Edit category' : 'New category'}</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Category name"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={[styles.swatch, { backgroundColor: c, borderColor: theme.border, borderWidth: color === c ? 3 : 1.5 }]}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ICONS.map((ic) => (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={[styles.icPick, { backgroundColor: icon === ic ? theme.yellow : theme.surface2, borderColor: theme.border }]}
                >
                  <Ionicons name={ic as keyof typeof Ionicons.glyphMap} size={17} color={icon === ic ? theme.accentInk : theme.ink} />
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <NeoButton label="Cancel" compact style={{ flex: 1 }} onPress={() => setOpen(false)} />
              <NeoButton label="Save" variant="yellow" compact style={{ flex: 1 }} onPress={save} />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Delete category?"
        message={`Remove "${deleteTarget?.name}"? Existing transactions keep their historical category name safely.`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await removeCategory(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    alignItems: 'center',
  },
  tabTxt: {
    fontSize: 13,
    fontWeight: '800',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  scrim: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    width: '100%',
    maxWidth: 360,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.card,
    padding: 16,
    gap: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  input: {
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13.5,
    fontWeight: '600',
  },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.control,
  },
  icPick: {
    width: 34,
    height: 34,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
