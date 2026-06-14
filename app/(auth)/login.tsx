import { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Link } from 'expo-router';
import { Screen, Input } from '@/components/Screen';
import { Button } from '@/components/ui';
import { useAuthStore } from '@/stores/authStore';
import { isSupabaseConfigured } from '@/lib/supabase';
import { colors, spacing, typography } from '@/theme';
import { APP_NAME } from '@/constants';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { signIn, signInDemo, isLoading } = useAuthStore();
  const supabaseReady = isSupabaseConfigured();

  const handleLogin = async () => {
    setError('');
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.logo}>{APP_NAME}</Text>
        <Text style={styles.tagline}>Your accountability companion</Text>
      </View>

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
        placeholder="••••••••"
        secureTextEntry
        autoCapitalize="none"
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!supabaseReady && (
        <View style={styles.demoBanner}>
          <Text style={styles.demoBannerText}>
            No Supabase keys found — use Demo Mode to explore the app.
          </Text>
        </View>
      )}

      <Button title="Sign In" onPress={handleLogin} loading={isLoading} size="lg" style={styles.btn} disabled={!supabaseReady} />

      <Button
        title="Try Demo Mode"
        onPress={async () => {
          setError('');
          try {
            await signInDemo();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Demo mode failed');
          }
        }}
        loading={isLoading}
        variant={supabaseReady ? 'secondary' : 'primary'}
        size="lg"
        style={styles.btn}
      />

      <View style={styles.footer}>
        <Text style={styles.footerText}>Don't have an account?</Text>
        <Link href="/(auth)/signup" asChild>
          <Pressable>
            <Text style={styles.link}>Sign up</Text>
          </Pressable>
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: spacing.xxl },
  logo: { ...typography.hero, color: colors.primary },
  tagline: { ...typography.body, color: colors.textSecondary, marginTop: spacing.sm },
  error: { ...typography.caption, color: colors.error, marginBottom: spacing.md },
  demoBanner: {
    backgroundColor: colors.primaryMuted,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  demoBannerText: { ...typography.caption, color: colors.primaryLight, textAlign: 'center' },
  btn: { marginTop: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.xl },
  footerText: { ...typography.body, color: colors.textSecondary },
  link: { ...typography.bodyMedium, color: colors.primary },
});
