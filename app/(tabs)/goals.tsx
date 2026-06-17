import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { formatMoney } from '@/lib/format';
import { apiJson } from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';
import { IconSymbol } from '@/components/ui/icon-symbol';

type Goal = {
  id: string;
  name: string;
  target_amount: number;
  saved_amount: number;
  color: string | null;
  deadline: string | null;
};

export default function GoalsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const user = useAuthStore((s) => s.user);
  const currency = user?.currency ?? 'NGN';
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // New goal state
  const [newName, setNewName] = useState('');
  const [newTarget, setNewTarget] = useState('');

  // Add funds state
  const [fundAmounts, setFundAmounts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const g = await apiJson<Goal[]>('/goals');
      setGoals(g);
    } catch {
      setGoals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const createGoal = async () => {
    const target_amount = Number(newTarget);
    if (!newName || !Number.isFinite(target_amount) || target_amount <= 0) {
      Alert.alert('Invalid goal', 'Please enter a valid name and target amount.');
      return;
    }
    try {
      await apiJson('/goals', {
        method: 'POST',
        body: JSON.stringify({ name: newName, target_amount, color: tint }),
      });
      setNewName('');
      setNewTarget('');
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not create goal');
    }
  };

  const addFunds = async (id: string) => {
    const amount = Number(fundAmounts[id]);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid amount.');
      return;
    }
    try {
      await apiJson(`/goals/${id}/add-funds`, {
        method: 'PATCH',
        body: JSON.stringify({ amount }),
      });
      setFundAmounts((prev) => ({ ...prev, [id]: '' }));
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not add funds');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />
        }>
        <ThemedText type="subtitle">Savings Goals</ThemedText>
        <ThemedText style={{ opacity: 0.75, marginBottom: 12 }}>
          Track progress towards your financial goals.
        </ThemedText>

        {loading && !goals.length ? (
          <ThemedText>Loading…</ThemedText>
        ) : (
          <>
            {goals.map((g) => {
              const progress = Math.min((g.saved_amount / g.target_amount) * 100, 100);
              const isCompleted = g.saved_amount >= g.target_amount;

              return (
                <View key={g.id} style={styles.card}>
                  <View style={styles.cardHead}>
                    <View style={[styles.dot, { backgroundColor: g.color ?? tint }]} />
                    <ThemedText type="defaultSemiBold" style={{ flex: 1 }}>
                      {g.name}
                    </ThemedText>
                    {isCompleted && (
                      <IconSymbol name="checkmark.seal.fill" size={20} color="#22c55e" />
                    )}
                  </View>

                  <ThemedText>
                    Saved {formatMoney(g.saved_amount, currency)} of {formatMoney(g.target_amount, currency)}
                  </ThemedText>

                  {/* Progress Bar */}
                  <View style={styles.progressBarBg}>
                    <View
                      style={[
                        styles.progressBarFill,
                        { width: `${progress}%`, backgroundColor: isCompleted ? '#22c55e' : (g.color ?? tint) }
                      ]}
                    />
                  </View>

                  {!isCompleted && (
                    <View style={styles.addRow}>
                      <TextInput
                        style={[
                          styles.input,
                          { borderColor: tint, color: Colors[colorScheme].text, flex: 1 },
                        ]}
                        placeholder="Amount to add"
                        placeholderTextColor={Colors[colorScheme].icon}
                        keyboardType="decimal-pad"
                        value={fundAmounts[g.id] ?? ''}
                        onChangeText={(t) => setFundAmounts((prev) => ({ ...prev, [g.id]: t }))}
                      />
                      <Pressable
                        style={[styles.saveBtn, { backgroundColor: tint }]}
                        onPress={() => void addFunds(g.id)}>
                        <ThemedText style={styles.saveTxt}>Add</ThemedText>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })}

            <ThemedView style={[styles.card, { marginTop: 16 }]}>
              <ThemedText type="subtitle" style={{ marginBottom: 12 }}>
                Create new goal
              </ThemedText>
              <TextInput
                style={[
                  styles.input,
                  { borderColor: tint, color: Colors[colorScheme].text, marginBottom: 8 },
                ]}
                placeholder="Goal Name (e.g. New Car)"
                placeholderTextColor={Colors[colorScheme].icon}
                value={newName}
                onChangeText={setNewName}
              />
              <TextInput
                style={[
                  styles.input,
                  { borderColor: tint, color: Colors[colorScheme].text, marginBottom: 12 },
                ]}
                placeholder="Target Amount"
                placeholderTextColor={Colors[colorScheme].icon}
                keyboardType="decimal-pad"
                value={newTarget}
                onChangeText={setNewTarget}
              />
              <Pressable
                style={[styles.saveBtn, { backgroundColor: tint, alignItems: 'center' }]}
                onPress={() => void createGoal()}>
                <ThemedText style={styles.saveTxt}>Create Goal</ThemedText>
              </Pressable>
            </ThemedView>
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 12 },
  card: {
    borderRadius: 12,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#8884',
    gap: 8,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e2e8f0',
    overflow: 'hidden',
    marginVertical: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
  },
  saveBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  saveTxt: { color: '#fff', fontWeight: '600' },
});
