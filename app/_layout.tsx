import {
  Stack,
  ThemeProvider,
  DarkTheme,
  DefaultTheme,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useFonts } from 'expo-font';
import 'react-native-reanimated';
import { GameProvider } from '@/contexts/GameContext';
import { SettingsProvider } from '@/contexts/SettingsContext';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  useFonts({ 'Tajawal-Bold': require('../assets/fonts/Tajawal-Bold.ttf') });

  return (
    <SettingsProvider>
      <GameProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen
            name="settings"
            options={{
              headerShown: true,
              title: 'الإعدادات',
              headerBackTitle: 'رجوع',
            }}
          />
        </Stack>
        {/* Light status bar for the full-screen AR camera home; the Settings
            screen overrides this with style="auto". */}
        <StatusBar style="light" />
      </ThemeProvider>
      </GameProvider>
    </SettingsProvider>
  );
}
