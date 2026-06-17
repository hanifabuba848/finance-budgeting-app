import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { API_URL } from '@/constants/config';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';

export default function ProfileScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const onLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title">Account</ThemedText>
      {user ? (
        <>
          <ThemedText style={styles.rowLabel}>Name</ThemedText>
          <ThemedText type="defaultSemiBold">{user.name}</ThemedText>
          <ThemedText style={[styles.rowLabel, styles.mt]}>Email</ThemedText>
          <ThemedText type="defaultSemiBold">{user.email}</ThemedText>
          <ThemedText style={[styles.rowLabel, styles.mt]}>Currency</ThemedText>
          <ThemedText type="defaultSemiBold">{user.currency}</ThemedText>
        </>
      ) : (
        <ThemedText>Not signed in</ThemedText>
      )}

      <ThemedText style={[styles.rowLabel, styles.mt]}>API</ThemedText>
      <ThemedText style={{ opacity: 0.85, fontSize: 13 }} selectable>
        {API_URL || '(set EXPO_PUBLIC_API_URL)'}
      </ThemedText>

      <Pressable style={[styles.catButton, { borderColor: tint }]} onPress={() => router.push('/categories' as any)}>
        <ThemedText style={[styles.catButtonText, { color: tint }]}>Manage Custom Categories</ThemedText>
      </Pressable>

      <Pressable style={[styles.button, { backgroundColor: tint }]} onPress={() => void onLogout()}>
        <ThemedText style={styles.buttonText}>Log out</ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 4 },
  rowLabel: { opacity: 0.65, fontSize: 13, marginTop: 12 },
  mt: { marginTop: 8 },
  button: {
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  catButton: {
    marginTop: 32,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  catButtonText: { fontWeight: '600', fontSize: 16 },
});
