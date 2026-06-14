import { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GoalCard } from '@/components/GoalCard';
import { CompanionWidget } from '@/components/CompanionWidget';
import { ProgressBar, StreakBadge, XPBadge } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { useTodayStore } from '@/stores/todayStore';
import { xpProgressInLevel } from '@/services/gamification';
import { colors, spacing, typography } from '@/theme';

export default function TodayScreen() {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const {
    mission,
    goals,
    streak,
    progress,
    companion,
    isLoading,
    loadToday,
    completeGoalById,
    skipGoalById,
    startGoalById,
    cleanup,
  } = useTodayStore();

  useEffect(() => {
    if (user) loadToday(user.id);
    return () => cleanup();
  }, [user]);

  const completedCount = goals.filter((g) => g.status === 'completed').length;
  const xpInfo = progress ? xpProgressInLevel(progress.total_xp) : null;

  if (isLoading && !mission) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.date}>{format(new Date(), 'EEEE, MMM d')}</Text>
          </View>
          {companion && <CompanionWidget companion={companion} compact />}
        </View>

        {/* Stats row */}
        <View style={styles.stats}>
          {streak && <StreakBadge streak={streak.current_streak} />}
          {progress && xpInfo && (
            <XPBadge level={progress.level} xp={xpInfo.current} xpNeeded={xpInfo.needed} />
          )}
        </View>

        {/* Mission */}
        {mission && goals.length > 0 ? (
          <>
            <View style={styles.missionHeader}>
              <Text style={styles.missionTitle}>Today's Mission</Text>
              <Text style={styles.missionProgress}>
                {completedCount}/{goals.length} complete
              </Text>
            </View>

            <ProgressBar
              current={completedCount}
              total={goals.length}
              color={completedCount === goals.length ? colors.success : colors.primary}
            />

            <View style={styles.goals}>
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onComplete={() => user && completeGoalById(goal.id, user.id)}
                  onSkip={() => skipGoalById(goal.id)}
                  onStart={() => startGoalById(goal.id)}
                />
              ))}
            </View>

            {completedCount === goals.length && goals.length > 0 && (
              <View style={styles.celebration}>
                <Text style={styles.celebrationText}>Mission complete! 🎉</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyTitle}>No mission yet</Text>
            <Text style={styles.emptySubtitle}>
              Plan your 3 goals for today
            </Text>
            <Pressable onPress={() => router.push('/(main)/plan')} style={styles.emptyBtn}>
              <Text style={styles.emptyBtnText}>Plan Today</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, justifyContent: 'center' },
  container: { flex: 1, padding: spacing.lg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.lg,
  },
  greeting: { ...typography.title, color: colors.text },
  date: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  missionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  missionTitle: { ...typography.heading, color: colors.text },
  missionProgress: { ...typography.caption, color: colors.textSecondary },
  goals: { marginTop: spacing.lg },
  celebration: {
    alignItems: 'center',
    marginTop: spacing.xl,
    padding: spacing.lg,
    backgroundColor: colors.successMuted,
    borderRadius: 16,
  },
  celebrationText: { ...typography.heading, color: colors.success },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  emptyEmoji: { fontSize: 48, marginBottom: spacing.md },
  emptyTitle: { ...typography.heading, color: colors.text },
  emptySubtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  emptyBtn: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
  },
  emptyBtnText: { ...typography.bodyMedium, color: colors.text },
});
