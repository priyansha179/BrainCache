import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/Screen';
import { EmptyState, SectionHeading, Surface } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi, notesApi, tasksApi } from '../../services/api';
import { colors, radius, spacing } from '../../constants/theme';

export default function HomeScreen() {
  const { token, user, signOut } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentNotes, setRecentNotes] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const [counts, notes, tasks] = await Promise.all([
        dashboardApi.summary(token),
        notesApi.list(token),
        tasksApi.list(token),
      ]);
      setSummary(counts);
      setRecentNotes(notes.slice(0, 2));
      setRecentTasks(tasks.slice(0, 3));
    } catch (e) {
      setError(e.message || 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  function askSignOut() {
    Alert.alert('Sign out?', 'You can sign back in whenever you need.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  }

  const taskCounts = summary?.tasks || {};
  const firstName = user?.email ? user.email.split('@')[0] : 'there';

  return (
    <Screen>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.brand}>BrainCache<Text style={styles.brandDot}>.</Text></Text>
          <Text style={styles.caption}>YOUR PERSONAL WORKSPACE</Text>
        </View>
        <Pressable style={styles.avatar} onPress={askSignOut} accessibilityRole="button" accessibilityLabel="Account and sign out">
          <Text style={styles.avatarText}>{(user?.email || 'B').slice(0, 1).toUpperCase()}</Text>
        </Pressable>
      </View>

      <View style={styles.intro}>
        <Text style={styles.greeting}>Good to see you, {firstName}.</Text>
        <Text style={styles.subtitle}>A clear view of your notes, tasks, and plans.</Text>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Your overview</Text>
        <Pressable onPress={loadDashboard} hitSlop={10}><Text style={styles.refresh}>Refresh</Text></Pressable>
      </View>

      {error ? (
        <Surface style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={loadDashboard}><Text style={styles.refresh}>Try again</Text></Pressable>
        </Surface>
      ) : loading ? (
        <Surface style={styles.loadingCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>Loading your workspace...</Text>
        </Surface>
      ) : (
        <View style={styles.statsRow}>
          <StatCard label="Notes" value={summary?.notes ?? 0} icon="▤" />
          <StatCard label="To do" value={taskCounts.Pending ?? 0} icon="✓" />
          <StatCard label="Reminders" value={summary?.upcoming_reminders ?? 0} icon="◷" />
        </View>
      )}

      <Text style={styles.sectionTitle}>Quick actions</Text>
      <View style={styles.actionsRow}>
        <QuickAction icon="＋" title="New note" description="Capture an idea" onPress={() => router.push('/notes')} />
        <QuickAction icon="✓" title="Add a task" description="Plan your next step" onPress={() => router.push('/tasks')} />
      </View>

      <SectionHeading title="Recent tasks" action="View all" onAction={() => router.push('/tasks')} />
      {loading ? null : recentTasks.length ? recentTasks.map((task) => (
        <Pressable key={task.id} onPress={() => router.push('/tasks')} style={styles.listCard}>
          <View style={styles.taskMark}><Text style={styles.taskMarkText}>✓</Text></View>
          <View style={styles.listBody}>
            <Text style={styles.itemTitle} numberOfLines={1}>{task.title}</Text>
            <Text style={styles.itemMeta}>{task.status}{task.due_date ? ' · Due ' + new Date(task.due_date).toLocaleDateString() : ''}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      )) : <Surface><EmptyState title="No tasks yet" description="Add a task to keep your next step in view." /></Surface>}

      <SectionHeading title="Recently saved notes" action="View all" onAction={() => router.push('/notes')} />
      {loading ? null : recentNotes.length ? recentNotes.map((note) => (
        <Pressable key={note.id} onPress={() => router.push('/notes')} style={styles.noteCard}>
          <Text style={styles.itemTitle} numberOfLines={1}>{note.title}</Text>
          <Text style={styles.notePreview} numberOfLines={2}>{note.content || 'No additional details.'}</Text>
        </Pressable>
      )) : <Surface><EmptyState title="Your library is empty" description="Save useful thoughts and ideas in Notes." /></Surface>}
    </Screen>
  );
}

function StatCard({ label, value, icon }) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}><Text style={styles.statIconText}>{icon}</Text></View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({ icon, title, description, onPress }) {
  return (
    <Pressable style={styles.quickCard} onPress={onPress} accessibilityRole="button">
      <View style={styles.quickIcon}><Text style={styles.quickIconText}>{icon}</Text></View>
      <View style={styles.quickText}>
        <Text style={styles.quickTitle}>{title}</Text>
        <Text style={styles.quickDescription}>{description}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xxl },
  brand: { color: colors.ink, fontSize: 25, fontWeight: '800', letterSpacing: -0.8 },
  brandDot: { color: colors.primary },
  caption: { color: colors.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.3, marginTop: 3 },
  avatar: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.primaryDark, fontSize: 15, fontWeight: '800' },
  intro: { marginBottom: spacing.xl },
  greeting: { color: colors.ink, fontSize: 24, lineHeight: 31, fontWeight: '800', letterSpacing: -0.6 },
  subtitle: { color: colors.secondary, fontSize: 13, lineHeight: 20, marginTop: 5 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.2, marginBottom: spacing.md },
  refresh: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 9, marginBottom: spacing.xl },
  statCard: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12 },
  statIcon: { width: 29, height: 29, borderRadius: 9, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statIconText: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  statValue: { color: colors.ink, fontSize: 22, fontWeight: '800' },
  statLabel: { color: colors.secondary, fontSize: 10, fontWeight: '600', marginTop: 3 },
  loadingCard: { alignItems: 'center', gap: 9, marginBottom: spacing.xl },
  muted: { color: colors.secondary, fontSize: 12 },
  errorCard: { marginBottom: spacing.xl },
  errorText: { color: colors.danger, fontSize: 12, marginBottom: 8 },
  actionsRow: { gap: 9, marginBottom: spacing.xl },
  quickCard: { flexDirection: 'row', alignItems: 'center', padding: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md },
  quickIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  quickIconText: { color: colors.primary, fontSize: 20, fontWeight: '700' },
  quickText: { flex: 1, marginLeft: 12 },
  quickTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  quickDescription: { color: colors.secondary, fontSize: 11, marginTop: 3 },
  listCard: { flexDirection: 'row', alignItems: 'center', padding: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, marginBottom: 8 },
  taskMark: { width: 31, height: 31, borderRadius: 10, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  taskMarkText: { color: colors.success, fontWeight: '800' },
  listBody: { flex: 1 },
  itemTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  itemMeta: { color: colors.secondary, fontSize: 10, marginTop: 4 },
  chevron: { color: colors.muted, fontSize: 22, marginLeft: 8 },
  noteCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14, marginBottom: 8 },
  notePreview: { color: colors.secondary, fontSize: 11, lineHeight: 17, marginTop: 6 },
});
