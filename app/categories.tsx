import { Stack, router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { apiJson } from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFocusEffect } from '@react-navigation/native';
import { IconSymbol } from '@/components/ui/icon-symbol';

type Category = {
  id: string;
  name: string;
  type: string;
  color: string | null;
};

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#0EA5E9', '#8b5cf6', '#ec4899'];

export default function CategoriesScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'income' | 'expense'>('expense');
  const [newColor, setNewColor] = useState(COLORS[0]);

  const load = useCallback(async () => {
    try {
      const c = await apiJson<Category[]>('/categories');
      setCategories(c);
    } catch {
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const createCategory = async () => {
    if (!newName.trim()) {
      Alert.alert('Validation Error', 'Please enter a category name');
      return;
    }
    try {
      await apiJson('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim(), type: newType, color: newColor }),
      });
      setNewName('');
      await load();
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not create category');
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await apiJson(`/categories/${id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      Alert.alert('Error', 'Cannot delete this category because it is in use.');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: 'Custom Categories', headerRight: () => (
        <Pressable onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ThemedText style={{ color: tint, fontWeight: '600' }}>Done</ThemedText>
        </Pressable>
      ) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        
        {/* Create new category */}
        <ThemedView style={styles.card}>
          <ThemedText type="subtitle" style={{ marginBottom: 12 }}>Create Category</ThemedText>
          
          <View style={styles.typeRow}>
            <Pressable
              style={[styles.typeBtn, newType === 'expense' && { backgroundColor: '#ef4444' }]}
              onPress={() => setNewType('expense')}>
              <ThemedText style={[styles.typeTxt, newType === 'expense' && { color: '#fff' }]}>Expense</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.typeBtn, newType === 'income' && { backgroundColor: '#22c55e' }]}
              onPress={() => setNewType('income')}>
              <ThemedText style={[styles.typeTxt, newType === 'income' && { color: '#fff' }]}>Income</ThemedText>
            </Pressable>
          </View>

          <TextInput
            style={[styles.input, { borderColor: tint, color: Colors[colorScheme].text, marginBottom: 12 }]}
            placeholder="Category Name"
            placeholderTextColor={Colors[colorScheme].icon}
            value={newName}
            onChangeText={setNewName}
          />

          <View style={styles.colorRow}>
            {COLORS.map(c => (
              <Pressable
                key={c}
                style={[styles.colorCircle, { backgroundColor: c }, newColor === c && styles.colorSelected]}
                onPress={() => setNewColor(c)}
              />
            ))}
          </View>

          <Pressable style={[styles.saveBtn, { backgroundColor: tint }]} onPress={() => void createCategory()}>
            <ThemedText style={styles.saveTxt}>Add Category</ThemedText>
          </Pressable>
        </ThemedView>

        {/* Existing categories */}
        <ThemedText type="subtitle" style={{ marginTop: 24, marginBottom: 8 }}>Your Categories</ThemedText>
        
        {loading ? (
          <ThemedText>Loading...</ThemedText>
        ) : (
          categories.map(c => (
            <View key={c.id} style={styles.catRow}>
              <View style={[styles.dot, { backgroundColor: c.color ?? tint }]} />
              <ThemedText style={{ flex: 1 }}>{c.name}</ThemedText>
              <View style={[styles.badge, { backgroundColor: c.type === 'expense' ? '#fecaca' : '#bbf7d0' }]}>
                <ThemedText style={{ fontSize: 11, color: c.type === 'expense' ? '#991b1b' : '#166534' }}>
                  {c.type}
                </ThemedText>
              </View>
              <Pressable onPress={() => void deleteCategory(c.id)} style={{ padding: 4 }}>
                <IconSymbol name="trash.fill" size={20} color="#ef4444" />
              </Pressable>
            </View>
          ))
        )}

      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 32 },
  card: {
    borderRadius: 12,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#8884',
    gap: 8,
  },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  typeBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: '#ccc', alignItems: 'center' },
  typeTxt: { fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  colorRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  colorCircle: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent' },
  colorSelected: { borderColor: '#000' },
  saveBtn: { paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  saveTxt: { color: '#fff', fontWeight: '600', fontSize: 16 },
  catRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#ccc', gap: 12 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
});
