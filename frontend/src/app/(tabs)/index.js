import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../components/Screen';
import { EmptyState, SectionHeading, Surface } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi, notesApi, tasksApi } from '../../services/api';
import { colors, radius, shadow } from '../../constants/theme';

export default function HomeScreen() {
  const { token, user, signOut } = useAuth();
  const [summary, setSummary] = useState(null);
  const [recentNotes, setRecentNotes] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true); setError('');
    try {
      const [counts, notes, tasks] = await Promise.all([
        dashboardApi.summary(token), notesApi.list(token), tasksApi.list(token),
      ]);
      setSummary(counts); setRecentNotes(notes.slice(0, 3)); setRecentTasks(tasks.slice(0, 3));
    } catch (e) { setError(e.message || 'Unable to load your dashboard.'); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  function askSignOut() {
    Alert.alert('Sign out?', 'You can sign back in whenever you need.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  }

  const taskCounts = summary?.tasks || {};
  const firstName = user?.email ? user.email.split('@')[0] : 'there';

  return (
    <Screen>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>BrainCache<Text style={styles.brandDot}>.</Text></Text>
          <Text style={styles.brandCaption}>YOUR IDEAS, ALL IN ONE PLACE</Text>
        </View>
        <Pressable style={styles.avatar} onPress={askSignOut} accessibilityRole="button" accessibilityLabel="Account and sign out">
          <Text style={styles.avatarText}>{(user?.email || 'B').slice(0, 1).toUpperCase()}</Text>
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <Text style={styles.heroEyebrow}>A LITTLE MORE CLARITY, EVERY DAY</Text>
          <Text style={styles.greeting}>Hello, {firstName}!</Text>
          <Text style={styles.heroSubtitle}>Make room for your ideas. We'll help you keep them moving.</Text>
          <Pressable style={styles.heroButton} onPress={() => router.push('/ai')}>
            <Text style={styles.heroButtonText}>Explore with AI  ›</Text>
          </Pressable>
        </View>
        <View style={styles.heroArt}>
          <View style={styles.sunDisc} />
          <Text style={styles.heroEmoji}>☀️</Text>
          <Text style={styles.heroBook}>📚</Text>
          <View style={styles.artSpark}><Text style={styles.sparkText}>✦</Text></View>
        </View>
      </View>

      <Pressable style={styles.search} onPress={() => router.push('/ai')} accessibilityRole="button">
        <Text style={styles.searchIcon}>⌕</Text>
        <Text style={styles.searchText}>Search your space or ask AI...</Text>
        <Text style={styles.searchArrow}>›</Text>
      </Pressable>

      {error ? <Surface style={styles.errorCard}><Text style={styles.errorText}>{error}</Text><Pressable onPress={loadDashboard}><Text style={styles.retryText}>Try loading again</Text></Pressable></Surface> : null}

      <View style={styles.sectionHeader}>
        <View><Text style={styles.sectionTitle}>Your overview</Text><Text style={styles.sectionSubtitle}>A quick look at your personal space</Text></View>
        <Pressable onPress={loadDashboard} hitSlop={10}><Text style={styles.actionText}>Refresh</Text></Pressable>
      </View>
      {loading ? <View style={styles.loading}><ActivityIndicator color={colors.primary} /><Text style={styles.loadingText}>Gathering your space...</Text></View> : (
        <View style={styles.statsRow}>
          <StatCard label="Notes saved" value={summary?.notes ?? 0} symbol="📚" tone="orange" />
          <StatCard label="To do" value={taskCounts.Pending ?? 0} symbol="📋" tone="yellow" />
          <StatCard label="Reminders" value={summary?.upcoming_reminders ?? 0} symbol="⏰" tone="cream" />
        </View>
      )}

      <View style={styles.sectionHeader}><View><Text style={styles.sectionTitle}>Your workspace</Text><Text style={styles.sectionSubtitle}>Jump back into what matters</Text></View></View>
      <View style={styles.actionGrid}>
        <WorkspaceCard emoji="📚" title="Notes" detail="Collect your ideas" tone="orange" onPress={() => router.push('/notes')} />
        <WorkspaceCard emoji="📋" title="Tasks" detail="Make progress" tone="yellow" onPress={() => router.push('/tasks')} />
        <WorkspaceCard emoji="🕒" title="Calendar" detail="Own your time" tone="cream" onPress={() => router.push('/calendar')} />
        <WorkspaceCard emoji="✨" title="Ask AI" detail="Find your answers" tone="peach" onPress={() => router.push('/ai')} />
      </View>

      <SectionHeading title="Coming up next" action="View all" onAction={() => router.push('/tasks')} />
      {recentTasks.length ? recentTasks.map(task => (
        <Pressable key={task.id} onPress={() => router.push('/tasks')} style={styles.listCard}>
          <View style={styles.listIcon}><Text style={styles.listIconText}>✓</Text></View>
          <View style={styles.listBody}><Text style={styles.itemTitle} numberOfLines={1}>{task.title}</Text><Text style={styles.itemMeta}>{task.status}{task.due_date ? '  ·  Due ' + new Date(task.due_date).toLocaleDateString() : ''}</Text></View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      )) : <Surface><EmptyState title="Your next win starts here" description="Add a small task and make a little progress today." /></Surface>}

      <SectionHeading title="Recently captured" action="View all" onAction={() => router.push('/notes')} />
      {recentNotes.length ? recentNotes.map(note => (
        <Pressable key={note.id} onPress={() => router.push('/notes')} style={styles.noteCard}>
          <View style={styles.noteCardTop}><Text style={styles.noteTag}>📖  NOTE</Text><Text style={styles.chevron}>›</Text></View>
          <Text style={styles.itemTitle} numberOfLines={1}>{note.title}</Text>
          <Text style={styles.notePreview} numberOfLines={2}>{note.content || 'No additional details.'}</Text>
        </Pressable>
      )) : <Surface><EmptyState title="Your ideas start here" description="Create a note to keep useful thoughts in one place." /></Surface>}
      <Text style={styles.footer}>A brighter day starts with a clearer mind. ☀️</Text>
    </Screen>
  );
}

function StatCard({ label, value, symbol, tone }) {
  return <View style={[styles.statCard, tone === 'orange' ? styles.orangeTone : tone === 'yellow' ? styles.yellowTone : styles.creamTone]}>
    <Text style={styles.statSymbol}>{symbol}</Text><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text>
  </View>;
}

function WorkspaceCard({ emoji, title, detail, tone, onPress }) {
  return <Pressable style={[styles.workspaceCard, tone === 'orange' ? styles.orangeTone : tone === 'yellow' ? styles.yellowTone : tone === 'peach' ? styles.peachTone : styles.creamTone]} onPress={onPress}>
    <View style={styles.workspaceArt}><Text style={styles.workspaceEmoji}>{emoji}</Text></View>
    <Text style={styles.workspaceTitle}>{title}</Text><Text style={styles.workspaceDetail}>{detail}</Text>
    <Text style={styles.workspaceArrow}>Open  ↗</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  brand: { color: colors.ink, fontSize: 25, fontWeight: '900', letterSpacing: -1.1 },
  brandDot: { color: colors.primary },
  brandCaption: { color: colors.secondary, fontSize: 8, fontWeight: '800', letterSpacing: 1.2, marginTop: 3 },
  avatar: { width: 43, height: 43, borderRadius: 15, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  avatarText: { color: colors.primaryDark, fontSize: 16, fontWeight: '900' },
  hero: { minHeight: 190, borderRadius: 28, padding: 20, backgroundColor: '#F9D9A8', flexDirection: 'row', overflow: 'hidden', marginBottom: 17, ...shadow.card },
  heroCopy: { flex: 1.15, justifyContent: 'center', zIndex: 1 },
  heroEyebrow: { color: '#9A4B1D', fontSize: 8, fontWeight: '900', letterSpacing: 1, marginBottom: 9 },
  greeting: { color: '#472B1C', fontSize: 25, fontWeight: '900', letterSpacing: -0.8 },
  heroSubtitle: { color: '#714B31', fontSize: 11, lineHeight: 17, marginTop: 7, maxWidth: 210 },
  heroButton: { alignSelf: 'flex-start', backgroundColor: '#FFF8EF', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14, marginTop: 14 },
  heroButtonText: { color: '#A94C1D', fontSize: 10, fontWeight: '900' },
  heroArt: { width: 112, alignItems: 'center', justifyContent: 'center' },
  sunDisc: { position: 'absolute', width: 104, height: 104, borderRadius: 52, backgroundColor: '#F6B94F', right: -8, top: 28 },
  heroEmoji: { fontSize: 46, position: 'absolute', top: 8, right: 8 },
  heroBook: { fontSize: 58, marginTop: 45 },
  artSpark: { position: 'absolute', top: 4, left: 2, width: 25, height: 25, borderRadius: 13, backgroundColor: '#FFF8EF', alignItems: 'center', justifyContent: 'center' },
  sparkText: { color: '#E97832', fontSize: 15 },
  search: { height: 53, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', marginBottom: 24, ...shadow.card },
  searchIcon: { color: colors.primary, fontSize: 25, marginRight: 10 }, searchText: { color: colors.muted, fontSize: 12, flex: 1 }, searchArrow: { color: colors.primary, fontSize: 24 },
  errorCard: { marginBottom: 18 }, errorText: { color: colors.danger, fontSize: 12, marginBottom: 8 }, retryText: { color: colors.primary, fontWeight: '800', fontSize: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.3 }, sectionSubtitle: { color: colors.secondary, fontSize: 10, marginTop: 4 }, actionText: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  loading: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: 8 }, loadingText: { color: colors.secondary, fontSize: 11 },
  statsRow: { flexDirection: 'row', gap: 9, marginBottom: 25 },
  statCard: { flex: 1, minHeight: 112, borderRadius: 20, padding: 12, justifyContent: 'center' },
  orangeTone: { backgroundColor: '#FCE3D0' }, yellowTone: { backgroundColor: '#FFF0C5' }, creamTone: { backgroundColor: '#F7EBDD' }, peachTone: { backgroundColor: '#F8DCCB' },
  statSymbol: { fontSize: 19, marginBottom: 8 }, statValue: { color: colors.ink, fontSize: 25, fontWeight: '900' }, statLabel: { color: colors.secondary, fontSize: 9, fontWeight: '700', marginTop: 3 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11, marginBottom: 26 },
  workspaceCard: { width: '48%', minHeight: 143, borderRadius: 21, padding: 14, borderWidth: 1, borderColor: 'rgba(160,100,50,0.08)' },
  workspaceArt: { width: 54, height: 54, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.72)', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  workspaceEmoji: { fontSize: 29 }, workspaceTitle: { color: colors.ink, fontSize: 14, fontWeight: '900' }, workspaceDetail: { color: colors.secondary, fontSize: 10, marginTop: 3 }, workspaceArrow: { color: colors.primaryDark, fontSize: 9, fontWeight: '900', marginTop: 10 },
  listCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 13, marginBottom: 9 },
  listIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center', marginRight: 11 }, listIconText: { color: colors.success, fontSize: 14, fontWeight: '900' }, listBody: { flex: 1 },
  itemTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' }, itemMeta: { color: colors.secondary, fontSize: 10, marginTop: 4 }, chevron: { color: colors.muted, fontSize: 22, marginLeft: 8 },
  noteCard: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 15, marginBottom: 9 },
  noteCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }, noteTag: { color: colors.primaryDark, backgroundColor: colors.primarySoft, overflow: 'hidden', borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 4, fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  notePreview: { color: colors.secondary, fontSize: 10, lineHeight: 16, marginTop: 5 }, footer: { color: colors.muted, textAlign: 'center', fontSize: 10, marginTop: 18, marginBottom: 6 },
});
