export const configGroups = ["controller", "audio", "touchpad", "system"] as const;
export type ConfigGroup = typeof configGroups[number];

export function getRoute(hash: string) {
  const [page, group] = hash.split("/");
  return {
    page: page === "#remap" ? "remap" : page === "#shortcuts" ? "shortcuts" : "config",
    group: configGroups.find((id) => id === group) ?? "controller",
  } as const;
}
