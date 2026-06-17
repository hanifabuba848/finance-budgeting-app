import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { addMonths, monthLabel, monthStartFromDate } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { apiJson } from '@/lib/api';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';

type Summary = {
  month: string;
  income: number;
  expense: number;
  balance: number;
  expenseByCategory: { category_id: string; name: string; color: string | null; spent: number }[];
};

export default function DashboardScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const user = useAuthStore((s) => s.user);
  const currency = user?.currency ?? 'NGN';
  const [month, setMonth] = useState(() => monthStartFromDate());
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await apiJson<Summary>(`/summary?month=${encodeURIComponent(month)}`);
      setSummary(s);
    } catch {
      setSummary(null);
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

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => setMonth((m) => addMonths(m, -1))}
          style={({ pressed }) => [styles.monthBtn, pressed && { opacity: 0.6 }]}>
          <ThemedText type="defaultSemiBold">‹</ThemedText>
        </Pressable>
        <ThemedText type="subtitle">{monthLabel(month)}</ThemedText>
        <Pressable
          onPress={() => setMonth((m) => addMonths(m, 1))}
          style={({ pressed }) => [styles.monthBtn, pressed && { opacity: 0.6 }]}>
          <ThemedText type="defaultSemiBold">›</ThemedText>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {loading && !summary ? (
          <ThemedText>Loading…</ThemedText>
        ) : summary ? (
          <>
            <ThemedView style={styles.card}>
              <ThemedText type="defaultSemiBold">Balance (this month)</ThemedText>
              <ThemedText type="title" style={{ marginTop: 4 }}>
                {formatMoney(summary.balance, currency)}
              </ThemedText>
            </ThemedView>
            <View style={styles.row}>
              <ThemedView style={[styles.card, styles.half]}>
                <ThemedText>Income</ThemedText>
                <ThemedText type="defaultSemiBold" style={{ color: '#22c55e', marginTop: 4 }}>
                  {formatMoney(summary.income, currency)}
                </ThemedText>
              </ThemedView>
              <ThemedView style={[styles.card, styles.half]}>
                <ThemedText>Expenses</ThemedText>
                <ThemedText type="defaultSemiBold" style={{ color: '#ef4444', marginTop: 4 }}>
                  {formatMoney(summary.expense, currency)}
                </ThemedText>
              </ThemedView>
            </View>

            <ThemedText type="subtitle" style={styles.section}>
              Spending by category
            </ThemedText>
            {summary.expenseByCategory
              .filter((c) => c.spent > 0)
              .map((c) => (
                <View key={c.category_id} style={styles.catRow}>
                  <View style={[styles.dot, { backgroundColor: c.color ?? tint }]} />
                  <ThemedText style={{ flex: 1 }}>{c.name}</ThemedText>
                  <ThemedText type="defaultSemiBold">{formatMoney(c.spent, currency)}</ThemedText>
                </View>
              ))}
            {summary.expenseByCategory.every((c) => c.spent <= 0) ? (
              <ThemedText style={{ opacity: 0.7 }}>No expenses this month yet.</ThemedText>
            ) : null}

            <ThemedView style={[styles.card, { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
              <View>
                <ThemedText type="defaultSemiBold">Upcoming Bills</ThemedText>
                <ThemedText style={{ opacity: 0.7, fontSize: 13 }}>Manage recurring payments</ThemedText>
              </View>
              <Pressable
                style={{ backgroundColor: tint, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 }}
                onPress={() => router.push('/bills' as any)}>
                <ThemedText style={{ color: '#fff', fontWeight: '600' }}>View</ThemedText>
              </Pressable>
            </ThemedView>
          </>
        ) : (
          <ThemedText>Could not load summary. Is the API running?</ThemedText>
        )}
      </ScrollView>

      <Pressable
        style={[styles.fab, { backgroundColor: tint }]}
        onPress={() => router.push('/transaction/add')}
        accessibilityRole="button"
        accessibilityLabel="Add transaction">
        <IconSymbol name="plus.circle.fill" size={28} color="#fff" />
      </Pressable>
    </ThemedView>
  );
}

const fabSize = 56;

const styles = StyleSheet.create({
  container: { flex: 1 },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  monthBtn: { padding: 8, minWidth: 44, alignItems: 'center' },
  scroll: { padding: 16, paddingBottom: fabSize + 32, gap: 12 },
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#8884',
  },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  section: { marginTop: 8 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: fabSize,
    height: fabSize,
    borderRadius: fabSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
});
