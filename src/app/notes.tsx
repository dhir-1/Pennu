import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../context/AppDataContext';
import { useTheme } from '../theme/ThemeContext';
import { BORDER, RADIUS } from '../theme/tokens';
import { AnimatedSection, EmptyState, NeoButton, NeoCard, ScreenHeader } from '../components/NeoUI';
import { ConfirmDialog } from '../components/Overlays';
import type { QuickNote } from '../types/models';

const NOTE_COLORS = ['#FFFDF7', '#F4D35E', '#B8D8C0', '#A9C7E8', '#F4C995'];

export default function NotesScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { notes, addNote, editNote, removeNote } = useAppData();

  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<QuickNote | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [color, setColor] = useState(NOTE_COLORS[0]);
  const [deleteTarget, setDeleteTarget] = useState<QuickNote | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q));
  }, [notes, query]);

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setBody('');
    setPinned(false);
    setColor(NOTE_COLORS[0]);
    setEditorOpen(true);
  };

  const openEdit = (n: QuickNote) => {
    setEditing(n);
    setTitle(n.title);
    setBody(n.body);
    setPinned(n.pinned);
    setColor(n.color);
    setEditorOpen(true);
  };

  const save = async () => {
    if (!title.trim() && !body.trim()) return;
    const payload = {
      title: title.trim() || 'Untitled note',
      body: body.trim(),
      pinned,
      color,
    };
    if (editing) await editNote(editing.id, payload);
    else await addNote(payload);
    setEditorOpen(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 10, paddingHorizontal: 14 }}>
      <ScreenHeader
        title="Quick notes"
        subtitle="Lists, ideas & things to remember"
        onBack={() => router.back()}
        right={<NeoButton label="New" icon="add" variant="blue" compact onPress={openNew} />}
      />

      <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={16} color={theme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes..."
          placeholderTextColor={theme.muted}
          style={[styles.searchInput, { color: theme.ink }]}
        />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 32, gap: 10 }} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <NeoCard>
            <EmptyState
              icon="document-text-outline"
              title="No notes yet"
              message="Jot down shopping ideas, reminders without dates, or personal notes."
              actionLabel="Write a note"
              onAction={openNew}
            />
          </NeoCard>
        ) : (
          filtered.map((n, idx) => (
            <AnimatedSection key={n.id} index={idx}>
              <Pressable onPress={() => openEdit(n)}>
                <NeoCard accentColor={n.color === '#FFFDF7' ? theme.surface2 : n.color}>
                  <View style={styles.noteHead}>
                    <Text style={[styles.noteTitle, { color: theme.ink }]} numberOfLines={1}>
                      {n.title}
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          editNote(n.id, { title: n.title, body: n.body, pinned: !n.pinned, color: n.color });
                        }}
                        hitSlop={8}
                      >
                        <Ionicons
                          name={n.pinned ? 'pin' : 'pin-outline'}
                          size={17}
                          color={n.pinned ? theme.orange : theme.muted}
                        />
                      </Pressable>
                      <Pressable onPress={() => setDeleteTarget(n)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={17} color={theme.danger} />
                      </Pressable>
                    </View>
                  </View>
                  {n.body ? (
                    <Text style={[styles.noteBody, { color: theme.muted }]} numberOfLines={4}>
                      {n.body}
                    </Text>
                  ) : null}
                </NeoCard>
              </Pressable>
            </AnimatedSection>
          ))
        )}
      </ScrollView>

      <Modal visible={editorOpen} transparent animationType="fade" onRequestClose={() => setEditorOpen(false)}>
        <View style={[styles.scrim, { backgroundColor: theme.cardScrim }]}>
          <View style={[styles.modal, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.ink }]}>{editing ? 'Edit note' : 'New note'}</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Title"
              placeholderTextColor={theme.muted}
              style={[styles.input, { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2 }]}
            />
            <TextInput
              value={body}
              onChangeText={setBody}
              placeholder="Write anything..."
              placeholderTextColor={theme.muted}
              multiline
              style={[
                styles.input,
                { color: theme.ink, borderColor: theme.border, backgroundColor: theme.surface2, minHeight: 110, textAlignVertical: 'top' },
              ]}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {NOTE_COLORS.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setColor(c)}
                    style={[styles.swatch, { backgroundColor: c, borderColor: theme.border, borderWidth: color === c ? 3 : 1.5 }]}
                  />
                ))}
              </View>
              <Pressable onPress={() => setPinned(!pinned)} style={[styles.pinBtn, { borderColor: theme.border, backgroundColor: pinned ? theme.yellow : theme.surface2 }]}>
                <Ionicons name={pinned ? 'pin' : 'pin-outline'} size={15} color={pinned ? theme.accentInk : theme.ink} />
                <Text style={{ fontSize: 11, fontWeight: '800', color: pinned ? theme.accentInk : theme.ink }}>Pin</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <NeoButton label="Cancel" compact style={{ flex: 1 }} onPress={() => setEditorOpen(false)} />
              <NeoButton label="Save" variant="blue" compact style={{ flex: 1 }} onPress={save} />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Delete note?"
        message={`Remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await removeNote(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: BORDER.width,
    borderRadius: RADIUS.control,
    paddingHorizontal: 10,
    height: 40,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  noteHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  noteTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    flex: 1,
  },
  noteBody: {
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 5,
    lineHeight: 18,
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
    width: 24,
    height: 24,
    borderRadius: RADIUS.control,
  },
  pinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: BORDER.thin,
    borderRadius: RADIUS.control,
  },
});
