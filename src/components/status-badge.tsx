import { Text, View } from "react-native";

import type { SyncStatus } from "@/domain/observation";
import { palette, radius, space } from "@/theme";

const statusAppearance: Record<
  SyncStatus,
  { label: string; color: string; background: string; dot: string }
> = {
  pending: {
    label: "À synchroniser",
    color: palette.amber,
    background: palette.amberSoft,
    dot: "#D49A33",
  },
  synced: {
    label: "Synchronisée",
    color: palette.forest,
    background: palette.mint,
    dot: palette.forest,
  },
  conflict: {
    label: "Conflit à résoudre",
    color: palette.coral,
    background: palette.coralSoft,
    dot: palette.coral,
  },
};

export function StatusBadge({ status }: { status: SyncStatus }) {
  const appearance = statusAppearance[status];
  return (
    <View
      style={{
        alignSelf: "flex-start",
        flexDirection: "row",
        alignItems: "center",
        gap: space.xxs,
        borderRadius: radius.capsule,
        backgroundColor: appearance.background,
        paddingHorizontal: space.sm,
        paddingVertical: 6,
      }}
    >
      <View
        style={{
          width: 6,
          height: 6,
          borderRadius: radius.capsule,
          backgroundColor: appearance.dot,
        }}
      />
      <Text style={{ color: appearance.color, fontSize: 11, fontWeight: "700" }}>
        {appearance.label}
      </Text>
    </View>
  );
}
