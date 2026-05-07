import { Stack } from 'expo-router';

export default function TransactionLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        presentation: 'modal',
      }}>
      <Stack.Screen name="add" options={{ title: 'Add transaction' }} />
    </Stack>
  );
}
