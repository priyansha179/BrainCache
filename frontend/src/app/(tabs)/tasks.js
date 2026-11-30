import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { SectionHeading, Surface } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { tasksApi } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';

const statuses = ['Pending', 'In Progress', 'Completed'];

export default function TasksScreen() {
  const { token } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try { setTasks(await tasksApi.list(token)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const visibleTasks = filter === 'All' ? tasks : tasks.filter((task) => task.status === filter);
  const counts = Object.fromEntries(statuses.map((status) => [status, tasks.filter((task) => task.status === status).length]));

  function openEditor(task = null) {
    setEditing(task);
    setTitle(task?.title || '');
    setDescription(task?.description || '');
    setDueDate(task?.due_date ? task.due_date.slice(0, 10) : '');
    setModalVisible(true);
  }

  async function saveTask() {
    if (!title.trim()) return Alert.alert('Title required', 'Give your task a short title.');
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return Alert.alert('Invalid date', 'Use YYYY-MM-DD for the due date.');
    setSaving(true);
    try {
      const data = { title: title.trim(), description, due_date: dueDate ? `${dueDate}T23:59:00` : null };
      if (editing) await tasksApi.update(token, editing.id, data);
      else await tasksApi.create(token, data);
      setModalVisible(false);
      await loadTasks();
    } catch (e) { Alert.alert('Could not save task', e.message); }
    finally { setSaving(false); }
  }

  async function changeStatus(task) {
    const next = statuses[(statuses.indexOf(task.status) + 1) % statuses.length];
    try { await tasksApi.setStatus(token, task.id, next); await loadTasks(); }
    catch (e) { Alert.alert('Could not update task', e.message); }
  }

  function confirmDelete(task) {
    Alert.alert('Delete task?', `“${task.title}” will be permanently deleted.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await tasksApi.remove(token, task.id); await loadTasks(); }
        catch (e) { Alert.alert('Could not delete task', e.message); }
      }},
    ]);
  }

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>STAY ON TOP OF WHAT MATTERS</Text>
          <Text style={styles.title}>Tasks</Text>
          <Text style={styles.subtitle}>Organize your next steps and keep moving forward.</Text>
        </View>
        <View style={styles.pendingBadge}>
          <Text style={styles.pendingNumber}>{counts.Pending ?? 0}</Text>
          <Text style={styles.pendingLabel}>TO DO</Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        {[
          { label: 'To do', value: counts.Pending ?? 0 },
          { label: 'In progress', value: counts['In Progress'] ?? 0 },
          { label: 'Completed', value: counts.Completed ?? 0 },
        ].map((item, index) => (
          <View key={item.label} style={[styles.summaryItem, index > 0 && styles.summaryDivider]}>
            <Text style={styles.summaryNumber}>{item.value}</Text>
            <Text style={styles.summaryLabel}>{item.label}</Text>
          </View>
        ))}
      </View>

      <Pressable onPress={() => openEditor()} style={styles.addButton} accessibilityRole="button">
        <Text style={styles.addIcon}>＋</Text>
        <Text style={styles.addText}>Add a task</Text>
      </Pressable>

      <Text style={styles.filterHeading}>FILTER TASKS</Text>
      <View style={styles.filters}>
        {['All', ...statuses].map((item) => (
          <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filter, filter === item && styles.filterActive]}>
            <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeading title={filter === 'All' ? 'All tasks' : filter} action={`${visibleTasks.length} items`} />

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />
      ) : error ? (
        <Surface><Text style={styles.error}>{error}</Text><Pressable onPress={loadTasks}><Text style={styles.link}>Try again</Text></Pressable></Surface>
      ) : visibleTasks.length === 0 ? (
        <Surface style={styles.emptyCard}>
          <View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>✓</Text></View>
          <Text style={styles.emptyTitle}>{filter === 'All' ? 'No tasks yet' : `No ${filter.toLowerCase()} tasks`}</Text>
          <Text style={styles.emptyBody}>Add a task or choose another filter to see your list.</Text>
          {filter === 'All' && <Pressable onPress={() => openEditor()} style={styles.emptyButton}><Text style={styles.emptyButtonText}>Create a task</Text></Pressable>}
        </Surface>
      ) : visibleTasks.map((task) => (
        <View key={task.id} style={styles.taskCard}>
          <Pressable style={styles.taskMain} onPress={() => openEditor(task)}>
            <Text style={styles.taskTitle}>{task.title}</Text>
            {!!task.description && <Text style={styles.taskDescription} numberOfLines={2}>{task.description}</Text>}
            {!!task.due_date && <Text style={styles.due}>Due {new Date(task.due_date).toLocaleDateString()}</Text>}
          </Pressable>
          <View style={styles.taskFooter}>
            <Pressable onPress={() => changeStatus(task)} style={[styles.status, task.status === 'Completed' && styles.statusDone, task.status === 'In Progress' && styles.statusProgress]}>
              <Text style={[styles.statusText, task.status === 'Completed' && styles.statusDoneText, task.status === 'In Progress' && styles.statusProgressText]}>{task.status} · Change</Text>
            </Pressable>
            <View style={styles.taskFooterActions}>
              <Pressable onPress={() => openEditor(task)} hitSlop={8}><Text style={styles.editAction}>Edit</Text></Pressable>
              <Pressable onPress={() => confirmDelete(task)} hitSlop={8}><Text style={styles.deleteAction}>Delete</Text></Pressable>
            </View>
          </View>
        </View>
      ))}

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>{editing ? 'UPDATE YOUR TASK' : 'PLAN YOUR NEXT STEP'}</Text>
                <Text style={styles.modalTitle}>{editing ? 'Edit task' : 'New task'}</Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}><Text style={styles.close}>×</Text></Pressable>
            </View>
            <Text style={styles.inputLabel}>TASK TITLE</Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="What needs to be done?" placeholderTextColor={colors.muted} style={styles.field} maxLength={200} />
            <Text style={styles.inputLabel}>DESCRIPTION (OPTIONAL)</Text>
            <TextInput value={description} onChangeText={setDescription} placeholder="Add a few details..." placeholderTextColor={colors.muted} style={[styles.field, styles.multiline]} multiline textAlignVertical="top" />
            <Text style={styles.inputLabel}>DUE DATE (OPTIONAL)</Text>
            <TextInput value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.muted} style={styles.field} />
            <Pressable style={[styles.saveButton, saving && styles.disabledButton]} onPress={saveTask} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveText}>{editing ? 'Save changes' : 'Save task'}</Text>}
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
  eyebrow: { color: colors.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.1 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '800', marginTop: 5, letterSpacing: -0.7 },
  subtitle: { color: colors.secondary, fontSize: 12, lineHeight: 18, marginTop: 5 },
  pendingBadge: { minWidth: 58, height: 58, borderRadius: radius.md, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' },
  pendingNumber: { color: colors.warning, fontSize: 20, fontWeight: '800' },
  pendingLabel: { color: colors.warning, fontSize: 8, fontWeight: '800', letterSpacing: 0.8, marginTop: 1 },
  summaryCard: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingVertical: 15, marginBottom: spacing.md },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { borderLeftWidth: 1, borderLeftColor: colors.border },
  summaryNumber: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  summaryLabel: { color: colors.secondary, fontSize: 10, marginTop: 4 },
  addButton: { height: 48, backgroundColor: colors.primary, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  addIcon: { color: '#FFFFFF', fontSize: 20, marginRight: 8 },
  addText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  filterHeading: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1, marginBottom: 9 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: spacing.xl },
  filter: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  filterActive: { backgroundColor: colors.primarySoft },
  filterText: { color: colors.secondary, fontSize: 10, fontWeight: '600' },
  filterTextActive: { color: colors.primaryDark, fontWeight: '800' },
  taskCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 15, marginBottom: 10 },
  taskMain: { paddingBottom: 13 },
  taskTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  taskDescription: { color: colors.secondary, fontSize: 11, lineHeight: 17, marginTop: 6 },
  due: { color: colors.muted, fontSize: 10, marginTop: 8 },
  taskFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 11 },
  status: { backgroundColor: colors.warningSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { color: colors.warning, fontSize: 9, fontWeight: '700' },
  statusDone: { backgroundColor: colors.successSoft },
  statusDoneText: { color: colors.success },
  statusProgress: { backgroundColor: colors.blueSoft },
  statusProgressText: { color: colors.blue },
  taskFooterActions: { flexDirection: 'row', gap: 14 },
  editAction: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  deleteAction: { color: colors.danger, fontSize: 11, fontWeight: '700' },
  emptyCard: { alignItems: 'center', paddingVertical: 28 },
  emptyIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  emptyGlyph: { color: colors.primary, fontSize: 22 },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginTop: 13 },
  emptyBody: { color: colors.secondary, fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 5, paddingHorizontal: 12 },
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
  multiline: { minHeight: 95 },
  saveButton: { height: 49, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  disabledButton: { opacity: 0.6 },
});
