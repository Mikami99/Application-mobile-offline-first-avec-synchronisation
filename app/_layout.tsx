import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

import { AutoSync } from "@/components/auto-sync";
import { migrateDatabase } from "@/storage/database";
import { palette } from "@/theme";

export { ErrorBoundary } from "expo-router";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <SQLiteProvider databaseName="mivo-terrain.db" onInit={migrateDatabase}>
        <AutoSync />
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: palette.paper },
            headerTintColor: palette.ink,
            headerTitleStyle: { fontWeight: "700" },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="collect"
            options={{
              title: "Nouvelle enquête",
              presentation: "formSheet",
              sheetGrabberVisible: true,
              sheetAllowedDetents: [0.92, 1],
            }}
          />
          <Stack.Screen name="record/[id]" options={{ title: "Fiche terrain" }} />
        </Stack>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
