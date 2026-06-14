import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { registerForPushNotifications, scheduleDailyNotifications, savePushToken } from '@/services/notifications';
import { colors, spacing, typography } from '@/theme';

export default function NotificationsScreen() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const finishOnboarding = async (enableNotifications: boolean) => {
    if (!user) return;
    setLoading(true);
    try {
      if (enableNotifications) {
        const token = await registerForPushNotifications();
        if (token) await savePushToken(user.id, token);
        await scheduleDailyNotifications();
      }

      await updateProfile({ onboarding_completed: true });
      router.replace('/(main)/today');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="Stay on track" subtitle="Gentle reminders, not nagging. You control the timing.">
      <View style={styles.schedule}>
        <ScheduleItem time="8:00 AM" label="Morning mission" emoji="☀️" />
        <ScheduleItem time="8:00 PM" label="Evening check-in" emoji="🌙" />
        <ScheduleItem time="9:00 PM" label="Plan tomorrow" emoji="📋" />
      </View>

      <Button
        title="Enable Notifications"
        onPress={() => finishOnboarding(true)}
        loading={loading}
        size="lg"
        style={styles.btn}
      />
      <Button
        title="Skip for now"
        onPress={() => finishOnboarding(false)}
        variant="ghost"
        size="md"
        style={styles.skip}
      />
    </Screen>
  );
}

function ScheduleItem({ time, label, emoji }: { time: string; label: string; emoji: string }) {
  return (
    <View style={styles.scheduleItem}>
      <Text style={styles.scheduleEmoji}>{emoji}</Text>
      <View>
        <Text style={styles.scheduleLabel}>{label}</Text>
        <Text style={styles.scheduleTime}>{time}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  schedule: { gap: spacing.md, marginBottom: spacing.xxl },
  scheduleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  scheduleEmoji: { fontSize: 24 },
  scheduleLabel: { ...typography.bodyMedium, color: colors.text },
  scheduleTime: { ...typography.caption, color: colors.textMuted },
  btn: { marginTop: 'auto' },
  skip: { marginTop: spacing.md },
});
