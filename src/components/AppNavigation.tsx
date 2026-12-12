import ButtonBase from "@mui/material/ButtonBase";
import useMediaQuery from "@mui/material/useMediaQuery";
import {
  Cpu, Gamepad2, Keyboard, SlidersHorizontal, Sparkles, Touchpad, Volume2, type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ConfigGroup, getRoute } from "../navigation";

type NavItem =
  | { kind: "config"; group: ConfigGroup; href: string; icon: LucideIcon; labelKey: string }
  | { kind: "page"; page: "remap" | "shortcuts"; href: string; icon: LucideIcon; labelKey: string };

const navSections: ReadonlyArray<{ id: "controller" | "controls" | "adapter"; items: readonly NavItem[] }> = [
  {
    id: "controller",
    items: [
      { kind: "config", group: "controller", href: "#config", icon: Sparkles, labelKey: "config.groups.controller" },
      { kind: "config", group: "audio", href: "#config/audio", icon: Volume2, labelKey: "config.groups.audio" },
      { kind: "config", group: "touchpad", href: "#config/touchpad", icon: Touchpad, labelKey: "config.groups.touchpad" },
    ],
  },
  {
    id: "controls",
    items: [
      { kind: "page", page: "remap", href: "#remap", icon: Gamepad2, labelKey: "nav.remap" },
      { kind: "page", page: "shortcuts", href: "#shortcuts", icon: Keyboard, labelKey: "nav.shortcuts" },
    ],
  },
  {
    id: "adapter",
    items: [
      { kind: "config", group: "system", href: "#config/system", icon: Cpu, labelKey: "config.groups.system" },
    ],
  },
];

const compactTabs = [
  { id: "config", href: "#config", icon: SlidersHorizontal },
  { id: "remap", href: "#remap", icon: Gamepad2 },
  { id: "shortcuts", href: "#shortcuts", icon: Keyboard },
] as const;

export function AppNavigation({ page, group }: ReturnType<typeof getRoute>) {
  const { t } = useTranslation();
  const compact = useMediaQuery("(max-width: 720px)");

  if (compact) {
    return (
      <nav className="app-page-nav" aria-label={t("app.title")}>
        {compactTabs.map(({ id, href, icon: Icon }) => {
          const active = page === id;
          const resolvedHref = id === "config" && group !== "controller" ? `#config/${group}` : href;
          return (
            <ButtonBase
              className="nav-item"
              component="a"
              key={id}
              href={resolvedHref}
              aria-current={active ? "page" : undefined}
              data-active={active}
            >
              <span className="nav-icon"><Icon aria-hidden="true" size={21} /></span>
              {t(`nav.${id}`)}
            </ButtonBase>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="app-page-nav" aria-label={t("app.title")}>
      {navSections.map((section) => (
        <div className="nav-section" key={section.id}>
          <div className="nav-section-label">{t(`nav.sections.${section.id}`)}</div>
          {section.items.map((item) => {
            const active =
              item.kind === "config"
                ? page === "config" && group === item.group
                : page === item.page;
            const Icon = item.icon;
            return (
              <ButtonBase
                key={item.href}
                className="nav-item"
                component="a"
                href={item.href}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-icon"><Icon aria-hidden="true" size={20} /></span>
                <span>{t(item.labelKey)}</span>
              </ButtonBase>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
