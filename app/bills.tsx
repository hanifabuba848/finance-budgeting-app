import { Stack, router } from 'expo-router';
import { useCallback, useState, useEffect } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  Platform,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import DateTimePicker from '@react-native-community/datetimepicker';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { formatMoney } from '@/lib/format';
import { apiJson } from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useFocusEffect } from '@react-navigation/native';
import { IconSymbol } from '@/components/ui/icon-symbol';

type Bill = {
  id: string;
  name: string;
  amount: number;
  due_date: string;
};

export default function BillsScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const tint = Colors[colorScheme].tint;
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);

  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  
  const [date, setDate] = useState(() => new Date(Date.now() + 5 * 60000)); // Default 5 mins in future
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const WebInput = Platform.OS === 'web' ? ('input' as any) : View;

  useEffect(() => {
    // Request permission for notifications
    async function requestPermissions() {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission required', 'Please enable notifications in your phone settings to receive bill reminders.');
      }
    }
    void requestPermissions();
  }, []);

  const load = useCallback(async () => {
    try {
      const b = await apiJson<Bill[]>('/bills');
      setBills(b);
    } catch {
      setBills([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const onChangeDate = (event: any, selectedDate?: Date) => {
    if (Platform.OS !== 'ios') {
      setShowPicker(false);
    }
    if (selectedDate && event.type !== 'dismissed') {
      setDate(selectedDate);
    }
  };

  const createBill = async () => {
    setErrorMsg('');
    const amount = Number(newAmount);
    if (!newName.trim() || !Number.isFinite(amount) || amount <= 0) {
      setErrorMsg('Please enter a valid name and amount.');
      return;
    }

    if (date.getTime() <= Date.now()) {
      setErrorMsg('Please select a date and time in the future.');
      return;
    }

    try {
      // 1. Save to database
      const newBill = await apiJson<Bill>('/bills', {
        method: 'POST',
        body: JSON.stringify({ name: newName.trim(), amount, due_date: date.toISOString() }),
      });

      // 2. Schedule Local Notification (Mobile only)
      if (Platform.OS !== 'web') {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '🧾 Bill Reminder!',
            body: `Your bill "${newBill.name}" for ${formatMoney(newBill.amount, 'NGN')} is due now.`,
            sound: true,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date },
        });
      }

      setSuccessMsg(Platform.OS === 'web' ? 'Bill saved!' : 'Bill saved and reminder scheduled!');
      setTimeout(() => setSuccessMsg(''), 4000);
      setNewName('');
      setNewAmount('');
      await load();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Could not create bill');
    }
  };

  const deleteBill = async (id: string) => {
    try {
      await apiJson(`/bills/${id}`, { method: 'DELETE' });
      await load();
    } catch (e) {
      Alert.alert('Error', 'Cannot delete this bill.');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ title: 'Upcoming Bills', headerRight: () => (
        <Pressable onPress={() => router.back()} style={{ marginRight: 16 }}>
          <ThemedText style={{ color: tint, fontWeight: '600' }}>Done</ThemedText>
        </Pressable>
      ) }} />
      <ScrollView contentContainerStyle={styles.scroll}>
        
        <ThemedView style={styles.card}>
          <ThemedText type="subtitle" style={{ marginBottom: 12 }}>Schedule Reminder</ThemedText>
          
          <TextInput
            style={[styles.input, { borderColor: tint, color: Colors[colorScheme].text, marginBottom: 8 }]}
            placeholder="Bill Name (e.g. Netflix)"
            placeholderTextColor={Colors[colorScheme].icon}
            value={newName}
            onChangeText={setNewName}
          />
          <TextInput
            style={[styles.input, { borderColor: tint, color: Colors[colorScheme].text, marginBottom: 12 }]}
            placeholder="Amount"
            placeholderTextColor={Colors[colorScheme].icon}
            keyboardType="decimal-pad"
            value={newAmount}
            onChangeText={setNewAmount}
          />

          <ThemedText style={{ fontWeight: '600', marginBottom: 8 }}>Remind me on:</ThemedText>
          
          {Platform.OS === 'web' ? (
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <WebInput
                type="date"
                style={{ flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: tint, fontSize: 16 }}
                value={date.toISOString().split('T')[0]}
                onChange={(e: any) => {
                  const newDate = new Date(e.target.value);
                  if (!isNaN(newDate.getTime())) {
                    newDate.setHours(date.getHours(), date.getMinutes());
                    setDate(newDate);
                  }
                }}
              />
              <WebInput
                type="time"
                style={{ flex: 1, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: tint, fontSize: 16 }}
                value={date.toTimeString().slice(0, 5)}
                onChange={(e: any) => {
                  if (e.target.value) {
                    const [hours, minutes] = e.target.value.split(':');
                    const newDate = new Date(date);
                    newDate.setHours(Number(hours), Number(minutes));
                    setDate(newDate);
                  }
                }}
              />
            </View>
          ) : (
            <>
              <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                <Pressable 
                  style={[styles.dateBtn, { borderColor: tint }]} 
                  onPress={() => { setPickerMode('date'); setShowPicker(true); }}>
                  <ThemedText style={{ color: tint, fontWeight: '600' }}>
                    {date.toLocaleDateString()}
                  </ThemedText>
                </Pressable>
                <Pressable 
                  style={[styles.dateBtn, { borderColor: tint }]} 
                  onPress={() => { setPickerMode('time'); setShowPicker(true); }}>
                  <ThemedText style={{ color: tint, fontWeight: '600' }}>
                    {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </ThemedText>
                </Pressable>
              </View>

              {showPicker && (
                <DateTimePicker
                  value={date}
                  mode={pickerMode}
                  is24Hour={false}
                  display="default"
                  onChange={onChangeDate}
                />
              )}
              {Platform.OS === 'ios' && showPicker && (
                <Pressable onPress={() => setShowPicker(false)} style={{ alignItems: 'flex-end', marginBottom: 16 }}>
                  <ThemedText style={{ color: tint, fontWeight: '600' }}>Confirm Date/Time</ThemedText>
                </Pressable>
              )}
            </>
          )}

          {errorMsg ? (
            <ThemedText style={{ color: '#ef4444', marginBottom: 12, fontWeight: '600' }}>{errorMsg}</ThemedText>
          ) : null}
          {successMsg ? (
            <ThemedText style={{ color: '#10b981', marginBottom: 12, fontWeight: '600' }}>{successMsg}</ThemedText>
          ) : null}

          <Pressable style={[styles.saveBtn, { backgroundColor: tint }]} onPress={() => void createBill()}>
            <ThemedText style={styles.saveTxt}>Save & Schedule</ThemedText>
          </Pressable>
        </ThemedView>

        <ThemedText type="subtitle" style={{ marginTop: 24, marginBottom: 8 }}>Scheduled Bills</ThemedText>
        
        {loading ? (
          <ThemedText>Loading...</ThemedText>
        ) : bills.length === 0 ? (
          <ThemedText style={{ opacity: 0.7 }}>No upcoming bills scheduled.</ThemedText>
        ) : (
          bills.map(b => {
            const isPast = new Date(b.due_date).getTime() < Date.now();
            return (
              <View key={b.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="defaultSemiBold" style={{ textDecorationLine: isPast ? 'line-through' : 'none', opacity: isPast ? 0.6 : 1 }}>
                    {b.name} - {formatMoney(b.amount, 'NGN')}
                  </ThemedText>
                  <ThemedText style={{ fontSize: 13, color: isPast ? '#ef4444' : '#10b981', marginTop: 4 }}>
                    {isPast ? 'Past Due' : 'Due'}: {new Date(b.due_date).toLocaleString()}
                  </ThemedText>
                </View>
                <Pressable onPress={() => void deleteBill(b.id)} style={{ padding: 8 }}>
                  <IconSymbol name="trash.fill" size={20} color="#ef4444" />
                </Pressable>
              </View>
            );
          })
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
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  dateBtn: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveBtn: { paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  saveTxt: { color: '#fff', fontWeight: '600', fontSize: 16 },
  row: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: 12, 
    borderBottomWidth: StyleSheet.hairlineWidth, 
    borderColor: '#ccc' 
  },
});
