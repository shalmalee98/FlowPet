import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, StreakBadge } from '@/components/ui';
import { CompanionWidget } from '@/components/CompanionWidget';
import { useAuthStore } from '@/stores/authStore';
import { useTodayStore } from '@/stores/todayStore';
import { xpProgressInLevel } from '@/services/gamification';
import { colors, spacing, typography } from '@/theme';
import { useEffect } from 'react';

export default function ProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const { streak, progress, companion, loadToday } = useTodayStore();
  const router = useRouter();

  useEffect(() => {
    if (user) loadToday(user.id);
  }, [user]);

  const xpInfo = progress ? xpProgressInLevel(progress.total_xp) : null;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Profile</Text>
        <Text style={styles.email}>{profile?.display_name ?? user?.email}</Text>

        <View style={styles.statsGrid}>
          {streak && <StreakBadge streak={streak.current_streak} />}
          {progress && (
            <View style={styles.stat}>
              <Text style={styles.statValue}>Lv.{progress.level}</Text>
              <Text style={styles.statLabel}>{progress.total_xp} XP</Text>
            </View>
          )}
        </View>

        {companion && (
          <View style={styles.companionSection}>
            <CompanionWidget companion={companion} />
          </View>
        )}

        {xpInfo && (
          <View style={styles.xpSection}>
            <Text style={styles.xpLabel}>
              {xpInfo.current}/{xpInfo.needed} XP to next level
            </Text>
          </View>
        )}

        <Pressable onPress={() => router.push('/(main)/checkin')} style={styles.link}>
          <Text style={styles.linkText}>Evening Check-in</Text>
        </Pressable>

        <Button title="Sign Out" onPress={signOut} variant="secondary" size="md" style={styles.signOut} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: spacing.lg },
  title: { ...typography.title, color: colors.text },
  email: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xl },
  statsGrid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
  stat: {
    backgroundColor: colors.xpMuted,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: { ...typography.heading, color: colors.xp },
  statLabel: { ...typography.small, color: colors.textSecondary },
  companionSection: { marginBottom: spacing.xl },
  xpSection: { marginBottom: spacing.xl },
  xpLabel: { ...typography.caption, color: colors.textSecondary },
  link: { paddingVertical: spacing.md },
  linkText: { ...typography.bodyMedium, color: colors.primary },
  signOut: { marginTop: 'auto' },
});
