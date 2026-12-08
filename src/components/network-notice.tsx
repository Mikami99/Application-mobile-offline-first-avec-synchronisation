import { Text, View } from "react-native";

import { palette, radius, space } from "@/theme";

export function NetworkNotice({ connected }: { connected: boolean | null | undefined }) {
  const online = connected === true;
  const offline = connected === false;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        paddingHorizontal: space.md,
        paddingVertical: space.sm,
        borderRadius: radius.md,
        borderCurve: "continuous",
        backgroundColor: online ? palette.mint : offline ? palette.amberSoft : palette.paper,
      }}
    >
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: radius.capsule,
          backgroundColor: online ? palette.forest : offline ? palette.amber : palette.muted,
        }}
      />
      <Text style={{ color: palette.ink, fontSize: 13, lineHeight: 19, flex: 1 }}>
        {online
          ? "Connexion disponible. Les fiches restent enregistrées localement."
          : offline
            ? "Mode hors ligne. Tu peux continuer la collecte, la synchronisation attendra."
            : "Vérification de la connexion…"}
      </Text>
    </View>
  );
}
