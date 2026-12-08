import { Pressable, Text, View } from "react-native";

import { AppIcon, type AppIconName } from "@/components/app-icon";
import type { Observation } from "@/domain/observation";
import { palette, radius, space } from "@/theme";
import { StatusBadge } from "@/components/status-badge";

const categoryIcons: Record<string, AppIconName> = {
  Santé: "health",
  Eau: "water",
  Éducation: "education",
  Autre: "other",
};

export function ObservationCard({
  observation,
  onPress,
}: {
  observation: Observation;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={observation.title + ", " + observation.locality}
      onPress={onPress}
      style={({ pressed }) => ({
        padding: space.md,
        gap: space.sm,
        backgroundColor: palette.white,
        borderRadius: radius.md,
        borderCurve: "continuous",
        borderWidth: 1,
        borderColor: palette.line,
        opacity: pressed ? 0.82 : 1,
        boxShadow: palette.shadow,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.sm }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: radius.sm,
            backgroundColor: palette.paper,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <AppIcon name={categoryIcons[observation.category]} color={palette.forest} size={18} />
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ color: palette.ink, fontSize: 15, fontWeight: "700" }}>
            {observation.title}
          </Text>
          <Text style={{ color: palette.muted, fontSize: 13 }}>
            {observation.locality} · {observation.category}
          </Text>
        </View>
        <AppIcon name="chevron" color={palette.faint} size={14} />
      </View>
      <Text numberOfLines={2} style={{ color: palette.muted, fontSize: 13, lineHeight: 19 }}>
        {observation.notes || "Aucune note ajoutée."}
      </Text>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <StatusBadge status={observation.syncStatus} />
        <Text style={{ color: palette.faint, fontSize: 11 }}>
          {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(
            new Date(observation.updatedAt),
          )}
        </Text>
      </View>
    </Pressable>
  );
}
