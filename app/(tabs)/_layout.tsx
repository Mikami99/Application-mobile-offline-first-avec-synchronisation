import { Tabs } from "expo-router";

import { AppIcon } from "@/components/app-icon";
import { palette } from "@/theme";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: palette.paper },
        headerTintColor: palette.ink,
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: palette.paper },
        tabBarActiveTintColor: palette.forest,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: {
          backgroundColor: palette.white,
          borderTopColor: palette.line,
          height: 68,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Vue d’ensemble",
          tabBarLabel: "Accueil",
          tabBarIcon: ({ color }) => <AppIcon name="dashboard" color={color} size={21} />,
        }}
      />
      <Tabs.Screen
        name="records"
        options={{
          title: "Enquêtes",
          tabBarLabel: "Fiches",
          tabBarIcon: ({ color }) => <AppIcon name="document" color={color} size={21} />,
        }}
      />
      <Tabs.Screen
        name="sync"
        options={{
          title: "Synchronisation",
          tabBarLabel: "Sync",
          tabBarIcon: ({ color }) => <AppIcon name="sync" color={color} size={21} />,
        }}
      />
    </Tabs>
  );
}
