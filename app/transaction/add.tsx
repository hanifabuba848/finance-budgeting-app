import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { z } from 'zod';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiJson } from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAuthStore } from '@/stores/auth-store';

type Category = {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string | null;
};

function todayStr() {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

const schema = z.object({
  type: z.enum(['income', 'expense']),
  category_id: z.string().uuid('Choose a category'),
  amount: z.string().refine((s) => Number.isFinite(Number(s)) && Number(s) > 0, 'Enter a valid amount'),
  note: z.string().max(500).optional(),
  occurred_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
});

type Form = z.infer<typeof schema>;

export default function AddTransactionScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const tintText = colorScheme === 'dark' ? '#000' : '#fff';
  const user = useAuthStore((s) => s.user);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const { control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: 'expense',
      category_id: '',
      amount: '',
      note: '',
      occurred_at: todayStr(),
    },
  });

  const type = watch('type');

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await apiJson<Category[]>('/categories');
      setCategories(rows);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    setValue('category_id', '');
  }, [type, setValue]);

  const filtered = categories.filter((c) => c.type === type);

  const onSubmit = handleSubmit(async (data) => {
    const amount = Number(data.amount);
    try {
      await apiJson('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          category_id: data.category_id,
          amount,
          type: data.type,
          note: data.note || undefined,
          occurred_at: data.occurred_at,
        }),
      });
      router.back();
    } catch (e) {
      // handled by form if we add setError
    }
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <ThemedText type="subtitle">Type</ThemedText>
        <Controller
          control={control}
          name="type"
          render={({ field: { value, onChange } }) => (
            <ThemedView style={styles.segment}>
              {(['expense', 'income'] as const).map((t) => (
                  <Pressable
                  key={t}
                  style={({ pressed }) => [
                    styles.segBtn,
                    value === t && { backgroundColor: tint },
                    pressed && { opacity: 0.8 }
                  ]}
                  onPress={() => onChange(t)}>
                  <ThemedText style={value === t ? { color: tintText, fontWeight: '600' } : undefined}>
                    {t === 'expense' ? 'Expense' : 'Income'}
                  </ThemedText>
                </Pressable>
              ))}
            </ThemedView>
          )}
        />

        <ThemedText type="subtitle">Category</ThemedText>
        {loading ? (
          <ActivityIndicator />
        ) : (
          <Controller
            control={control}
            name="category_id"
            render={({ field: { value, onChange } }) => (
              <ThemedView style={styles.catList}>
                {filtered.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => onChange(c.id)}
                    style={({ pressed }) => [
                      styles.cat,
                      { borderColor: c.color ?? tint },
                      value === c.id && { backgroundColor: (c.color ?? tint) + '33' },
                      pressed && { opacity: 0.7 }
                    ]}>
                    <ThemedText>{c.name}</ThemedText>
                  </Pressable>
                ))}
              </ThemedView>
            )}
          />
        )}
        {errors.category_id ? (
          <ThemedText style={styles.err}>{errors.category_id.message}</ThemedText>
        ) : null}

        <ThemedText type="subtitle">Amount ({user?.currency ?? 'NGN'})</ThemedText>
        <Controller
          control={control}
          name="amount"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, { borderColor: tint, color: Colors[colorScheme].text }]}
              placeholder="0.00"
              placeholderTextColor={Colors[colorScheme].icon}
              keyboardType="decimal-pad"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.amount ? <ThemedText style={styles.err}>{errors.amount.message}</ThemedText> : null}

        <ThemedText type="subtitle">Date (YYYY-MM-DD)</ThemedText>
        <Controller
          control={control}
          name="occurred_at"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, { borderColor: tint, color: Colors[colorScheme].text }]}
              placeholder={todayStr()}
              placeholderTextColor={Colors[colorScheme].icon}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
            />
          )}
        />
        {errors.occurred_at ? (
          <ThemedText style={styles.err}>{errors.occurred_at.message}</ThemedText>
        ) : null}

        <ThemedText type="subtitle">Note (optional)</ThemedText>
        <Controller
          control={control}
          name="note"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, styles.note, { borderColor: tint, color: Colors[colorScheme].text }]}
              placeholder="Coffee, groceries..."
              placeholderTextColor={Colors[colorScheme].icon}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              multiline
            />
          )}
        />

        <Pressable
          style={({ pressed }) => [
            styles.button,
            { backgroundColor: tint },
            pressed && { opacity: 0.8 }
          ]}
          onPress={() => void onSubmit()}
          disabled={isSubmitting}>
          {isSubmitting ? (
            <ActivityIndicator color={tintText} />
          ) : (
            <ThemedText style={[styles.buttonText, { color: tintText }]}>Save</ThemedText>
          )}
        </Pressable>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40, gap: 8 },
  segment: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#8884',
  },
  catList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cat: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  note: { minHeight: 72, textAlignVertical: 'top' },
  err: { color: '#ef4444', fontSize: 13 },
  button: {
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
