import { Laptop, Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import type { ThemeMode } from "@/hooks/useTheme";

interface ThemeSwitcherProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
}

const themeOptions: Array<{ value: ThemeMode; icon: typeof Sun }> = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Laptop },
];

export function ThemeSwitcher({ theme, onThemeChange }: ThemeSwitcherProps) {
  const { t } = useTranslation();

  return (
    <ToggleButtonGroup className="theme-switcher" aria-label={t("theme.label")} exclusive
      value={theme} onChange={(_, value) => value && onThemeChange(value)}>
      {themeOptions.map(({ value, icon: Icon }) => (
        <ToggleButton key={value} value={value} title={t(`theme.${value}`)} aria-label={t(`theme.${value}`)}>
          <Icon size={18} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
