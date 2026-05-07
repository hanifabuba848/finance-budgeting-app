import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { monthStartFromDate } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { apiJson } from '@/lib/api';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';

type Tx = {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  note: string | null;
  occurred_at: string;
  category_name: string;
  category_color: string | null;
};

export default function TransactionsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const user = useAuthStore((s) => s.user);
  const currency = user?.currency ?? 'NGN';
  const month = monthStartFromDate();
  const [items, setItems] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const rows = await apiJson<Tx[]>(`/transactions?month=${encodeURIComponent(month)}`);
      setItems(rows);
    } catch {
      setItems([]);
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

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />}
        ListEmptyComponent={
          loading ? (
            <ThemedText style={{ padding: 16, textAlign: 'center', marginTop: 24 }}>Loading…</ThemedText>
          ) : (
            <View style={styles.emptyState}>
              <View style={[styles.emptyIconContainer, { backgroundColor: tint + '15' }]}>
                <IconSymbol name="list.bullet.rectangle.fill" size={48} color={tint} />
              </View>
              <ThemedText type="defaultSemiBold" style={styles.emptyTitle}>
                No Transactions Yet
              </ThemedText>
              <ThemedText style={styles.emptyDescription}>
                You haven't recorded any income or expenses for this month. Need to log a coffee or a paycheck? Add your first transaction!
              </ThemedText>
              <Pressable
                style={({ pressed }) => [
                  styles.emptyButton,
                  { backgroundColor: tint, opacity: pressed ? 0.8 : 1 }
                ]}
                onPress={() => router.push('/transaction/add')}
              >
                <IconSymbol name="plus.circle.fill" size={20} color="#fff" />
                <ThemedText style={styles.emptyButtonText}>Add Transaction</ThemedText>
              </Pressable>
            </View>
          )
        }
        contentContainerStyle={{ paddingBottom: 88 }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: item.category_color ?? tint }]} />
            <View style={{ flex: 1 }}>
              <ThemedText type="defaultSemiBold">{item.category_name}</ThemedText>
              <ThemedText style={{ opacity: 0.75, fontSize: 13 }}>
                {item.occurred_at}
                {item.note ? ` · ${item.note}` : ''}
              </ThemedText>
            </View>
            <ThemedText
              type="defaultSemiBold"
              style={{ color: item.type === 'income' ? '#22c55e' : '#ef4444' }}>
              {item.type === 'income' ? '+' : '−'}
              {formatMoney(item.amount, currency)}
            </ThemedText>
          </View>
        )}
      />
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8883',
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  emptyIconContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 16,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 30,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  emptyButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
