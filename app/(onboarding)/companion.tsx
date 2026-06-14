import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Input } from '@/components/Screen';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { createCompanion } from '@/services/gamification';
import { isSupabaseConfigured } from '@/lib/supabase';
import { setDemoCompanion } from '@/lib/demo';
import { COMPANION_TYPES, CompanionType } from '@/constants';
import { colors, spacing, radius, typography } from '@/theme';

const COMPANION_INFO: Record<CompanionType, { emoji: string; label: string }> = {
  fox: { emoji: '🦊', label: 'Fox' },
  robot: { emoji: '🤖', label: 'Robot' },
  dragon: { emoji: '🐉', label: 'Dragon' },
  dog: { emoji: '🐕', label: 'Dog' },
};

export default function CompanionScreen() {
  const [selected, setSelected] = useState<CompanionType>('fox');
  const [name, setName] = useState('Buddy');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);

  const handleContinue = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isDemoMode || !isSupabaseConfigured()) {
        await setDemoCompanion(selected, name.trim() || 'Buddy');
      } else {
        await createCompanion(user.id, selected, name.trim() || 'Buddy');
      }
      router.push('/(onboarding)/notifications');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen title="Choose your companion" subtitle="They grow as you succeed. No feeding required.">
      <View style={styles.grid}>
        {COMPANION_TYPES.map((type) => (
          <Pressable
            key={type}
            onPress={() => setSelected(type)}
            style={[styles.option, selected === type && styles.optionSelected]}
          >
            <Text style={styles.optionEmoji}>{COMPANION_INFO[type].emoji}</Text>
            <Text style={[styles.optionLabel, selected === type && styles.optionLabelSelected]}>
              {COMPANION_INFO[type].label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Input
        label="Name your companion"
        value={name}
        onChangeText={setName}
        placeholder="Buddy"
      />

      <Button title="Continue" onPress={handleContinue} loading={loading} size="lg" style={styles.btn} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  option: {
    width: '47%',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.borderSubtle,
  },
  optionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  optionEmoji: { fontSize: 40, marginBottom: spacing.sm },
  optionLabel: { ...typography.caption, color: colors.textSecondary },
  optionLabelSelected: { color: colors.primaryLight },
  btn: { marginTop: spacing.md },
});
