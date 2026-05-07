import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { PieChart } from 'react-native-chart-kit';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { monthStartFromDate } from '@/lib/dates';
import { formatMoney } from '@/lib/format';
import { apiJson } from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';

type Summary = {
  expenseByCategory: { name: string; color: string | null; spent: number }[];
};

const chartCfg = {
  backgroundGradientFrom: '#ffffff',
  backgroundGradientTo: '#ffffff',
  color: (opacity = 1) => `rgba(10, 126, 164, ${opacity})`,
  labelColor: (_opacity = 1) => `#374151`,
};

export default function ReportsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const textColor = Colors[colorScheme].text;
  const user = useAuthStore((s) => s.user);
  const currency = user?.currency ?? 'NGN';
  const month = monthStartFromDate();
  const [summary, setSummary] = useState<Summary | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await apiJson<Summary>(`/summary?month=${encodeURIComponent(month)}`);
      setSummary(s);
    } catch {
      setSummary(null);
    }
  }, [month]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const pieData = useMemo(() => {
    const rows = summary?.expenseByCategory.filter((c) => c.spent > 0) ?? [];
    return rows.map((c) => ({
      name: c.name,
      population: c.spent,
      color: c.color ?? '#94a3b8',
      legendFontColor: textColor,
      legendFontSize: 12,
    }));
  }, [summary, textColor]);

  const w = Dimensions.get('window').width - 32;

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ThemedText type="subtitle">Expense breakdown</ThemedText>
        <ThemedText style={{ opacity: 0.75, marginBottom: 12 }}>This month · {month.slice(0, 7)}</ThemedText>

        {pieData.length === 0 ? (
          <ThemedText style={{ opacity: 0.8 }}>
            Add expense transactions to see a category breakdown.
          </ThemedText>
        ) : (
          <>
            <PieChart
              data={pieData}
              width={w}
              height={220}
              chartConfig={{
                ...chartCfg,
                color: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
              }}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="0"
              absolute
            />
            <View style={{ marginTop: 16, gap: 8 }}>
              {pieData.map((s) => (
                <View key={s.name} style={styles.legendRow}>
                  <View style={[styles.dot, { backgroundColor: s.color }]} />
                  <ThemedText style={{ flex: 1 }}>{s.name}</ThemedText>
                  <ThemedText type="defaultSemiBold">{formatMoney(s.population, currency)}</ThemedText>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
