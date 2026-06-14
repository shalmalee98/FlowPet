import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Button } from '@/components/ui';
import { colors, spacing, typography } from '@/theme';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <Screen
      title="Welcome to FlowPet"
      subtitle="No overwhelming task lists. Just 3 goals a day, an AI coach, and a companion that grows with you."
    >
      <View style={styles.features}>
        <Feature emoji="🎯" text="3 focused goals — no more, no less" />
        <Feature emoji="🤖" text="AI plans your day and checks in" />
        <Feature emoji="🔥" text="Streaks, XP, and a growing companion" />
        <Feature emoji="🧠" text="Learns your patterns over time" />
      </View>

      <Button
        title="Let's Go"
        onPress={() => router.push('/(onboarding)/companion')}
        size="lg"
        style={styles.btn}
      />
    </Screen>
  );
}

function Feature({ emoji, text }: { emoji: string; text: string }) {
  return (
    <View style={styles.feature}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  features: { gap: spacing.md, marginBottom: spacing.xxl },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  emoji: { fontSize: 24, width: 36 },
  featureText: { ...typography.body, color: colors.textSecondary, flex: 1 },
  btn: { marginTop: 'auto' },
});
