import { Link, Redirect } from 'expo-router';
import { View, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAuthStore } from '@/stores/auth-store';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function Index() {
  const token = useAuthStore((s) => s.token);
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const insets = useSafeAreaInsets();

  if (token) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="wallet" size={80} color={tint} />
        </View>
        
        <ThemedText type="title" style={styles.title}>
          FinanceBudgeting
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Track your spending, manage your budgets, and achieve your financial goals with ease.
        </ThemedText>
      </View>

      <View style={styles.footer}>
        <Link href="/(auth)/register" asChild>
          <Pressable style={[styles.button, { backgroundColor: tint }]}>
            <ThemedText style={styles.buttonText}>
              Register Now
            </ThemedText>
          </Pressable>
        </Link>

        <Link href="/(auth)/login" asChild>
          <Pressable style={styles.loginLink}>
            <ThemedText style={styles.loginText}>
              Already have an account? <ThemedText type="link">Login</ThemedText>
            </ThemedText>
          </Pressable>
        </Link>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(10, 126, 164, 0.1)',
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
    fontSize: 32,
  },
  subtitle: {
    textAlign: 'center',
    opacity: 0.8,
    fontSize: 16,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  footer: {
    width: '100%',
    paddingBottom: 24,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  loginText: {
    fontSize: 15,
  },
});
