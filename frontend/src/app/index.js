import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing } from '../constants/theme';

const WELCOME_KEY = 'braincache_welcome_seen';

export default function IndexRoute() {
  const { isLoading, isAuthenticated } = useAuth();
  const [welcomeLoading, setWelcomeLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkWelcome() {
      try {
        const seen = await SecureStore.getItemAsync(WELCOME_KEY);
        if (active) setShowWelcome(seen !== 'true');
      } catch {
        // If secure storage is unavailable, still show the introduction.
        if (active) setShowWelcome(true);
      } finally {
        if (active) setWelcomeLoading(false);
      }
    }
    checkWelcome();
    return () => { active = false; };
  }, []);

  async function continueToApp() {
    try {
      await SecureStore.setItemAsync(WELCOME_KEY, 'true');
    } catch {
      // Navigation should still work if storage is unavailable.
    }
    router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/login');
  }

  if (isLoading || welcomeLoading) {
    return (
      <SafeAreaView style={styles.loading}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!showWelcome) {
    return <Redirect href={isAuthenticated ? '/(tabs)' : '/(auth)/login'} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        <View style={styles.topLabel}>
          <View style={styles.brandMark}><Text style={styles.brandLetter}>B</Text></View>
          <Text style={styles.brandName}>BrainCache</Text>
        </View>

        <View style={styles.artwork}>
          <View style={styles.outerCircle}>
            <View style={styles.innerCircle}>
              <Text style={styles.leaf}>✳</Text>
              <View style={styles.smallDot} />
            </View>
          </View>
          <View style={styles.floatingDotOne} />
          <View style={styles.floatingDotTwo} />
          <View style={styles.floatingDotThree} />
        </View>

        <View style={styles.copy}>
          <Text style={styles.eyebrow}>A CALMER WAY TO STAY ORGANIZED</Text>
          <Text style={styles.title}>Welcome to{ '\n' }BrainCache.</Text>
          <Text style={styles.description}>
            Your notes, tasks, reminders, and ideas — all in one thoughtful space.
            Keep what matters close and make room for what’s next.
          </Text>
        </View>

        <View style={styles.bottom}>
          <Pressable
            style={({ pressed }) => [styles.continueButton, pressed && styles.pressed]}
            onPress={continueToApp}
            accessibilityRole="button"
            accessibilityLabel="Continue to BrainCache"
          >
            <Text style={styles.buttonText}>Get started</Text>
            <Text style={styles.buttonArrow}>→</Text>
          </Pressable>
          <Text style={styles.footer}>REMEMBER LESS. THINK MORE.</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: 28, paddingTop: spacing.xl, paddingBottom: spacing.lg, justifyContent: 'space-between' },
  topLabel: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  brandLetter: { color: '#FFFCF5', fontSize: 20, fontWeight: '800' },
  brandName: { color: colors.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  artwork: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', width: 230, height: 230, marginTop: 10 },
  outerCircle: { width: 202, height: 202, borderRadius: 101, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  innerCircle: { width: 142, height: 142, borderRadius: 71, backgroundColor: '#D4E0CF', alignItems: 'center', justifyContent: 'center' },
  leaf: { color: colors.primaryDark, fontSize: 64, fontWeight: '500' },
  smallDot: { position: 'absolute', width: 13, height: 13, borderRadius: 7, backgroundColor: '#A9B99F', right: 25, top: 22 },
  floatingDotOne: { position: 'absolute', width: 17, height: 17, borderRadius: 9, backgroundColor: '#D5B98D', top: 17, right: 23 },
  floatingDotTwo: { position: 'absolute', width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary, bottom: 28, left: 13 },
  floatingDotThree: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#D5B98D', top: 52, left: 22 },
  copy: { marginTop: 4 },
  eyebrow: { color: colors.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 1.5, marginBottom: 13 },
  title: { color: colors.ink, fontSize: 39, lineHeight: 45, fontWeight: '800', letterSpacing: -1.5 },
  description: { color: colors.secondary, fontSize: 15, lineHeight: 24, marginTop: 15, maxWidth: 330 },
  bottom: { gap: 17 },
  continueButton: { height: 58, borderRadius: radius.lg, backgroundColor: colors.primary, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  buttonText: { color: '#FFFCF5', fontSize: 15, fontWeight: '800' },
  buttonArrow: { color: '#FFFCF5', fontSize: 25, lineHeight: 29 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  footer: { color: colors.muted, textAlign: 'center', fontSize: 9, fontWeight: '800', letterSpacing: 1.8 },
});
