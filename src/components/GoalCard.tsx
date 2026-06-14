import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Goal } from '@/types';
import { colors, spacing, radius, typography } from '@/theme';
import { Card } from './ui';

interface GoalCardProps {
  goal: Goal;
  onComplete: () => void;
  onSkip: () => void;
  onStart: () => void;
}

export function GoalCard({ goal, onComplete, onSkip, onStart }: GoalCardProps) {
  const isCompleted = goal.status === 'completed';
  const isSkipped = goal.status === 'skipped';
  const isInProgress = goal.status === 'in_progress';

  const handleComplete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete();
  };

  return (
    <Card style={{ ...styles.card, ...(isCompleted ? styles.completed : {}), ...(isSkipped ? styles.skipped : {}) }}>
      <View style={styles.header}>
        <Pressable
          onPress={handleComplete}
          disabled={isCompleted || isSkipped}
          style={[styles.checkbox, isCompleted && styles.checkboxDone]}
        >
          {isCompleted && <Ionicons name="checkmark" size={18} color={colors.text} />}
        </Pressable>

        <View style={styles.content}>
          <Text style={[styles.title, isCompleted && styles.titleDone, isSkipped && styles.titleSkipped]}>
            {goal.title}
          </Text>
          {goal.estimated_minutes && (
            <Text style={styles.duration}>{goal.estimated_minutes} min</Text>
          )}
        </View>
      </View>

      {!isCompleted && !isSkipped && (
        <View style={styles.actions}>
          {!isInProgress && (
            <Pressable onPress={onStart} style={styles.actionBtn}>
              <Ionicons name="play" size={16} color={colors.primary} />
              <Text style={styles.actionText}>Start</Text>
            </Pressable>
          )}
          <Pressable onPress={onSkip} style={styles.actionBtn}>
            <Ionicons name="close" size={16} color={colors.textMuted} />
            <Text style={[styles.actionText, { color: colors.textMuted }]}>Skip</Text>
          </Pressable>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.md,
  },
  completed: {
    backgroundColor: colors.successMuted,
    borderColor: colors.success + '33',
  },
  skipped: {
    opacity: 0.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  content: {
    flex: 1,
  },
  title: {
    ...typography.bodyMedium,
    color: colors.text,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: colors.textSecondary,
  },
  titleSkipped: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  duration: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
    marginLeft: 28 + spacing.md,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionText: {
    ...typography.caption,
    color: colors.primary,
  },
});
