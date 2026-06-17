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
import { monthStartFromDate } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { apiJson } from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';

type BudgetRow = {
  id: string;
  month: string;
  limit_amount: number;
  category_id: string;
  category_name: string;
  category_color: string | null;
  spent: number;
  remaining: number;
};

type Category = { id: string; name: string; type: string };

export default function BudgetScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const user = useAuthStore((s) => s.user);
  const currency = user?.currency ?? 'NGN';
  const month = monthStartFromDate();
  const [rows, setRows] = useState<BudgetRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [draftLimit, setDraftLimit] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [b, c] = await Promise.all([
        apiJson<BudgetRow[]>(`/budgets?month=${encodeURIComponent(month)}`),
        apiJson<Category[]>('/categories'),
      ]);
      setRows(b);
      setCategories(c.filter((x) => x.type === 'expense'));
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const saveBudget = async (categoryId: string, limitStr: string) => {
    const limit_amount = Number(limitStr);
    if (!Number.isFinite(limit_amount) || limit_amount < 0) {
      Alert.alert('Invalid amount', 'Enter a non-negative number.');
      return;
    }
    try {
      await apiJson('/budgets', {
        method: 'POST',
        body: JSON.stringify({ category_id: categoryId, month, limit_amount }),
      });
      setDraftLimit((d) => ({ ...d, [categoryId]: '' }));
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not save budget');
    }
  };

  const budgetedIds = new Set(rows.map((r) => r.category_id));
  const unbudgeted = categories.filter((c) => !budgetedIds.has(c.id));

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />
        }>
        <ThemedText type="subtitle">This month</ThemedText>
        <ThemedText style={{ opacity: 0.75, marginBottom: 12 }}>
          Set limits per expense category. Remaining updates as you log transactions.
        </ThemedText>

        {loading && !rows.length ? (
          <ThemedText>Loading…</ThemedText>
        ) : (
          <>
            {rows.map((r) => (
              <View key={r.id} style={styles.card}>
                <View style={styles.cardHead}>
                  <View style={[styles.dot, { backgroundColor: r.category_color ?? tint }]} />
                  <ThemedText type="defaultSemiBold" style={{ flex: 1 }}>
                    {r.category_name}
                  </ThemedText>
                </View>
                <ThemedText>
                  Spent {formatMoney(r.spent, currency)} of {formatMoney(r.limit_amount, currency)}
                </ThemedText>
                <ThemedText
                  type="defaultSemiBold"
                  style={{ color: r.remaining < 0 ? '#ef4444' : '#22c55e', marginTop: 4 }}>
                  {r.remaining < 0 ? 'Over by ' : 'Remaining '}
                  {formatMoney(Math.abs(r.remaining), currency)}
                </ThemedText>
                
                {/* Budget Alerts */}
                {r.spent > 0 && r.spent >= (0.8 * r.limit_amount) && r.remaining >= 0 && (
                  <ThemedText style={{ color: '#f59e0b', marginTop: 8, fontWeight: '600', fontSize: 13 }}>
                    ⚠️ Nearing your limit! You've spent {((r.spent / r.limit_amount) * 100).toFixed(0)}%.
                  </ThemedText>
                )}
                {r.remaining < 0 && (
                  <ThemedText style={{ color: '#ef4444', marginTop: 8, fontWeight: '600', fontSize: 13 }}>
                    🚨 You have exceeded your budget!
                  </ThemedText>
                )}
              </View>
            ))}

            {unbudgeted.length > 0 ? (
              <>
                <ThemedText type="subtitle" style={{ marginTop: 16 }}>
                  Add budget
                </ThemedText>
                {unbudgeted.map((c) => (
                  <View key={c.id} style={styles.addRow}>
                    <ThemedText style={{ flex: 1 }}>{c.name}</ThemedText>
                    <TextInput
                      style={[
                        styles.input,
                        { borderColor: tint, color: Colors[colorScheme].text },
                      ]}
                      placeholder="Limit"
                      placeholderTextColor={Colors[colorScheme].icon}
                      keyboardType="decimal-pad"
                      value={draftLimit[c.id] ?? ''}
                      onChangeText={(t) => setDraftLimit((d) => ({ ...d, [c.id]: t }))}
                    />
                    <Pressable
                      style={[styles.saveBtn, { backgroundColor: tint }]}
                      onPress={() => void saveBudget(c.id, draftLimit[c.id] ?? '')}>
                      <ThemedText style={styles.saveTxt}>Save</ThemedText>
                    </Pressable>
                  </View>
                ))}
              </>
            ) : null}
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
    gap: 4,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    flexWrap: 'wrap',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: 100,
    fontSize: 15,
  },
  saveBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8 },
  saveTxt: { color: '#fff', fontWeight: '600' },
});
