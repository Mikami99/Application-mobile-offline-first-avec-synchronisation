import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from "react-native";

import { palette, radius, space } from "@/theme";

export function ActionButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  tone = "primary",
  style,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  tone?: "primary" | "secondary" | "outline";
  style?: StyleProp<ViewStyle>;
}) {
  const backgroundColor =
    tone === "primary" ? palette.forest : tone === "secondary" ? palette.mint : palette.white;
  const foregroundColor = tone === "primary" ? palette.white : palette.forest;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 50,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: space.xs,
          paddingHorizontal: space.lg,
          paddingVertical: space.sm,
          borderRadius: radius.md,
          borderCurve: "continuous",
          borderWidth: tone === "outline" ? 1 : 0,
          borderColor: palette.line,
          backgroundColor,
          opacity: disabled ? 0.48 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foregroundColor} />
      ) : (
        <ActionButtonLabel title={title} color={foregroundColor} />
      )}
    </Pressable>
  );
}

function ActionButtonLabel({ title, color }: { title: string; color: string }) {
  const { Text } = require("react-native") as typeof import("react-native");
  return <Text style={{ color, fontSize: 15, fontWeight: "700" }}>{title}</Text>;
}
