import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

import { palette, radius, space } from "@/theme";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Page introuvable" }} />
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: space.md,
          padding: space.xl,
          backgroundColor: palette.paper,
        }}
      >
        <Text style={{ color: palette.ink, fontSize: 22, fontWeight: "700" }}>
          Cette page n’existe pas
        </Text>
        <Text style={{ color: palette.muted, fontSize: 14, textAlign: "center" }}>
          Reviens au tableau de bord pour retrouver tes fiches.
        </Text>
        <Link
          href="/"
          style={{
            overflow: "hidden",
            borderRadius: radius.capsule,
            backgroundColor: palette.forest,
            paddingHorizontal: space.lg,
            paddingVertical: space.sm,
            color: palette.white,
            fontSize: 14,
            fontWeight: "700",
          }}
        >
          Retour à l’accueil
        </Link>
      </View>
    </>
  );
}
