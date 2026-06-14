import { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { Screen, Input } from '@/components/Screen';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, typography } from '@/theme';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const { signUp, isLoading } = useAuthStore();

  const handleSignup = async () => {
    setError('');
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    try {
      await signUp(email.trim(), password);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    }
  };

  if (success) {
    return (
      <Screen title="Check your email" subtitle="We sent a confirmation link. Tap it to get started.">
        <Link href="/(auth)/login" asChild>
          <Button title="Back to Sign In" onPress={() => {}} size="lg" />
        </Link>
      </Screen>
    );
  }

  return (
    <Screen title="Create account" subtitle="3 goals a day. That's it.">
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="At least 6 characters"
        secureTextEntry
        autoCapitalize="none"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button title="Create Account" onPress={handleSignup} loading={isLoading} size="lg" style={styles.btn} />

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <Link href="/(auth)/login" asChild>
          <Pressable>
            <Text style={styles.link}>Sign in</Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { ...typography.caption, color: colors.error, marginBottom: spacing.md },
  btn: { marginTop: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.xl },
  footerText: { ...typography.body, color: colors.textSecondary },
  link: { ...typography.bodyMedium, color: colors.primary },
});
