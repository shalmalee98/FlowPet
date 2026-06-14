import { View, Text, StyleSheet } from 'react-native';
import { Companion } from '@/types';
import { colors, spacing, radius, typography } from '@/theme';

const COMPANION_EMOJI: Record<Companion['type'], Record<Companion['stage'], string>> = {
  fox: { egg: '🥚', baby: '🦊', teen: '🦊', adult: '🦊', legendary: '🌟🦊' },
  robot: { egg: '🥚', baby: '🤖', teen: '🤖', adult: '🤖', legendary: '🌟🤖' },
  dragon: { egg: '🥚', baby: '🐉', teen: '🐉', adult: '🐉', legendary: '🌟🐉' },
  dog: { egg: '🥚', baby: '🐕', teen: '🐕', adult: '🐕', legendary: '🌟🐕' },
};

const STAGE_LABELS: Record<Companion['stage'], string> = {
  egg: 'Hatching...',
  baby: 'Growing',
  teen: 'Getting stronger',
  adult: 'Fully grown',
  legendary: 'Legendary!',
};

interface CompanionWidgetProps {
  companion: Companion;
  compact?: boolean;
}

export function CompanionWidget({ companion, compact = false }: CompanionWidgetProps) {
  const emoji = COMPANION_EMOJI[companion.type][companion.stage];
  const stageLabel = STAGE_LABELS[companion.stage];

  if (compact) {
    return (
      <View style={styles.compact}>
        <Text style={styles.compactEmoji}>{emoji}</Text>
        <Text style={styles.compactName}>{companion.name}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.name}>{companion.name}</Text>
      <Text style={styles.stage}>{stageLabel}</Text>
      <View style={styles.xpBar}>
        <View style={[styles.xpFill, { width: `${Math.min((companion.xp % 100), 100)}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  emoji: { fontSize: 48, marginBottom: spacing.sm },
  name: { ...typography.heading, color: colors.text },
  stage: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
  xpBar: {
    width: '100%',
    height: 4,
    backgroundColor: colors.borderSubtle,
    borderRadius: radius.full,
    marginTop: spacing.md,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryMuted,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
  },
  compactEmoji: { fontSize: 20 },
  compactName: { ...typography.caption, color: colors.primaryLight },
});
