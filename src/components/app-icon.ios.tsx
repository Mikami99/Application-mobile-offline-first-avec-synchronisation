import { SymbolView } from "expo-symbols";
import type { ComponentProps } from "react";

import type { AppIconName, AppIconProps } from "@/components/app-icon";

const symbols: Record<AppIconName, string> = {
  dashboard: "square.grid.2x2.fill",
  document: "doc.text.fill",
  sync: "arrow.triangle.2.circlepath",
  check: "checkmark.circle.fill",
  upload: "arrow.up.circle.fill",
  warning: "exclamationmark.triangle.fill",
  location: "mappin.and.ellipse",
  leaf: "leaf.fill",
  clock: "clock",
  health: "cross.case.fill",
  water: "drop.fill",
  education: "book.closed.fill",
  other: "mappin.and.ellipse",
  chevron: "chevron.right",
  plus: "plus",
  tray: "tray",
  edit: "square.and.pencil",
  cloudOn: "checkmark.icloud.fill",
  cloudOff: "icloud",
};

export function AppIcon({ name, color, size = 20 }: AppIconProps) {
  return (
    <SymbolView
      name={symbols[name] as ComponentProps<typeof SymbolView>["name"]}
      tintColor={color}
      size={size}
    />
  );
}
