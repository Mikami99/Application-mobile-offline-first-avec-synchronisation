import { Text, type ColorValue } from "react-native";

export type AppIconName =
  | "dashboard"
  | "document"
  | "sync"
  | "check"
  | "upload"
  | "warning"
  | "location"
  | "leaf"
  | "clock"
  | "health"
  | "water"
  | "education"
  | "other"
  | "chevron"
  | "plus"
  | "tray"
  | "edit"
  | "cloudOn"
  | "cloudOff";

export type AppIconProps = {
  name: AppIconName;
  color: ColorValue;
  size?: number;
};

const glyphs: Record<AppIconName, string> = {
  dashboard: "▦",
  document: "▤",
  sync: "↻",
  check: "✓",
  upload: "↑",
  warning: "!",
  location: "⌖",
  leaf: "❧",
  clock: "◷",
  health: "+",
  water: "◉",
  education: "▤",
  other: "◇",
  chevron: "›",
  plus: "+",
  tray: "▣",
  edit: "✎",
  cloudOn: "☁✓",
  cloudOff: "☁×",
};

export function AppIcon({ name, color, size = 20 }: AppIconProps) {
  return (
    <Text
      accessible={false}
      style={{
        color,
        fontSize: size,
        lineHeight: size + 2,
        fontWeight: "600",
        textAlign: "center",
        includeFontPadding: false,
      }}
    >
      {glyphs[name]}
    </Text>
  );
}
