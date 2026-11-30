import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { SectionHeading, Surface } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { notesApi } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';

export default function NotesScreen() {
  const { token } = useAuth();
  const [notes, setNotes] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setNotes(await notesApi.list(token, query.trim())); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token, query]);

  useEffect(() => { loadNotes(); }, [loadNotes]);

  function openEditor(note = null) {
    setEditing(note);
    setTitle(note?.title || '');
    setContent(note?.content || '');
    setModalVisible(true);
  }

  async function saveNote() {
    if (!title.trim()) return Alert.alert('Title required', 'Give your note a short title.');
    setSaving(true);
    try {
      if (editing) await notesApi.update(token, editing.id, { title: title.trim(), content });
      else await notesApi.create(token, { title: title.trim(), content });
      setModalVisible(false);
      await loadNotes();
    } catch (e) { Alert.alert('Could not save note', e.message); }
    finally { setSaving(false); }
  }

  function confirmDelete(note) {
    Alert.alert('Delete note?', `“${note.title}” will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await notesApi.remove(token, note.id); await loadNotes(); }
        catch (e) { Alert.alert('Could not delete note', e.message); }
      }},
    ]);
  }

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>YOUR KNOWLEDGE LIBRARY</Text>
          <Text style={styles.title}>Notes</Text>
          <Text style={styles.subtitle}>Keep important ideas and information in one place.</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countNumber}>{notes.length}</Text>
          <Text style={styles.countLabel}>SAVED</Text>
        </View>
      </View>

      <Pressable onPress={() => openEditor()} style={styles.createButton} accessibilityRole="button">
        <Text style={styles.createIcon}>＋</Text>
        <Text style={styles.createText}>Create a note</Text>
      </Pressable>

      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search your notes"
          placeholderTextColor={colors.muted}
          style={styles.search}
          returnKeyType="search"
        />
        {query.length > 0 && <Pressable onPress={() => setQuery('')} hitSlop={10}><Text style={styles.clearSearch}>×</Text></Pressable>}
      </View>

      <SectionHeading title="All notes" action={`${notes.length} saved`} />

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
      ) : error ? (
        <Surface>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={loadNotes}><Text style={styles.link}>Try again</Text></Pressable>
        </Surface>
      ) : notes.length === 0 ? (
        <Surface style={styles.emptyCard}>
          <View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>▤</Text></View>
          <Text style={styles.emptyTitle}>{query ? 'No matching notes' : 'Your library is ready'}</Text>
          <Text style={styles.emptyBody}>{query ? 'Try another search term.' : 'Create your first note to keep useful information close.'}</Text>
          {!query && <Pressable onPress={() => openEditor()} style={styles.emptyButton}><Text style={styles.emptyButtonText}>Create your first note</Text></Pressable>}
        </Surface>
      ) : notes.map((note) => (
        <Pressable key={note.id} onPress={() => openEditor(note)} style={styles.noteCard}>
          <View style={styles.noteHeader}>
            <View style={styles.noteIcon}><Text style={styles.noteIconText}>▤</Text></View>
            <View style={styles.noteHeaderText}>
              <Text style={styles.noteTitle} numberOfLines={1}>{note.title}</Text>
              <Text style={styles.date}>{note.updated_at ? new Date(note.updated_at).toLocaleDateString() : 'Saved note'}</Text>
            </View>
            <Pressable onPress={() => confirmDelete(note)} hitSlop={10} style={styles.moreButton}>
              <Text style={styles.moreText}>···</Text>
            </Pressable>
          </View>
          <Text style={styles.noteContent} numberOfLines={3}>{note.content || 'No additional details.'}</Text>
          <Text style={styles.editHint}>Tap to open and edit</Text>
        </Pressable>
      ))}

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>{editing ? 'UPDATE YOUR LIBRARY' : 'CAPTURE AN IDEA'}</Text>
                <Text style={styles.modalTitle}>{editing ? 'Edit note' : 'New note'}</Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}><Text style={styles.close}>×</Text></Pressable>
            </View>
            <Text style={styles.inputLabel}>TITLE</Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="Give your note a title" placeholderTextColor={colors.muted} style={styles.field} maxLength={200} />
            <Text style={styles.inputLabel}>CONTENT</Text>
            <TextInput value={content} onChangeText={setContent} placeholder="Write down your thoughts..." placeholderTextColor={colors.muted} style={[styles.field, styles.multiline]} multiline textAlignVertical="top" />
            <Pressable style={[styles.saveButton, saving && styles.disabledButton]} onPress={saveNote} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>{editing ? 'Save changes' : 'Save note'}</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  headerText: { flex: 1, paddingRight: 12 },
  eyebrow: { color: colors.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.3 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800', marginTop: 5, letterSpacing: -0.7 },
  subtitle: { color: colors.secondary, fontSize: 12, lineHeight: 18, marginTop: 5 },
  countBadge: { minWidth: 58, height: 58, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  countNumber: { color: colors.primaryDark, fontSize: 20, fontWeight: '800' },
  countLabel: { color: colors.primaryDark, fontSize: 8, fontWeight: '800', letterSpacing: 0.8, marginTop: 1 },
  createButton: { height: 48, backgroundColor: colors.primary, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  createIcon: { color: '#FFFFFF', fontSize: 21, marginRight: 8, fontWeight: '400' },
  createText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  searchWrap: { height: 48, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, marginBottom: 24 },
  searchIcon: { color: colors.secondary, fontSize: 22, marginRight: 8 },
  search: { flex: 1, color: colors.ink, fontSize: 13, paddingVertical: 0 },
  clearSearch: { color: colors.secondary, fontSize: 21, paddingHorizontal: 4 },
  noteCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 15, marginBottom: 10 },
  noteHeader: { flexDirection: 'row', alignItems: 'center' },
  noteIcon: { width: 35, height: 35, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  noteIconText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  noteHeaderText: { flex: 1, marginLeft: 10 },
  noteTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  date: { color: colors.muted, fontSize: 10, marginTop: 3 },
  moreButton: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  moreText: { color: colors.secondary, fontSize: 20, fontWeight: '800' },
  noteContent: { color: colors.secondary, fontSize: 12, lineHeight: 18, marginTop: 12 },
  editHint: { color: colors.primary, fontSize: 10, fontWeight: '600', marginTop: 11 },
  emptyCard: { alignItems: 'center', paddingVertical: 28 },
  emptyIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  emptyGlyph: { color: colors.primary, fontSize: 22 },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginTop: 13 },
  emptyBody: { color: colors.secondary, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 5, paddingHorizontal: 12 },
  emptyButton: { backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 15, paddingVertical: 9, marginTop: 16 },
  emptyButtonText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 12, marginBottom: 10 },
  link: { color: colors.primary, fontWeight: '700' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(20,18,32,0.42)' },
  modal: { backgroundColor: colors.background, borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 22, paddingBottom: 32 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalEyebrow: { color: colors.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.1 },
  modalTitle: { color: colors.ink, fontSize: 21, fontWeight: '800', marginTop: 4 },
  closeButton: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  close: { color: colors.secondary, fontSize: 22 },
  inputLabel: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 7 },
  field: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14, color: colors.ink, marginBottom: 15, fontSize: 13 },
  multiline: { minHeight: 145 },
  saveButton: { height: 49, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  disabledButton: { opacity: 0.6 },
});
