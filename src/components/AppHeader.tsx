import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import IconButton from "@mui/material/IconButton";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";
import type { ThemeMode } from "@/hooks/useTheme";
import { refreshWebCache } from "@/pwa";

interface AppHeaderProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
}

export function AppHeader({ theme, onThemeChange }: AppHeaderProps) {
  const { t } = useTranslation();
  const [isRefreshingCache, setIsRefreshingCache] = useState(false);

  async function handleRefreshCache() {
    if (isRefreshingCache) {
      return;
    }

    setIsRefreshingCache(true);

    try {
      await refreshWebCache();
    } finally {
      setIsRefreshingCache(false);
    }
  }

  return (
    <header className="app-header">
      <div className="brand-lockup">
        <img className="app-icon" src="/pwa-192x192.png" alt="" />
        <h1>{t("app.title")}</h1>
      </div>
      <div className="header-actions">
        <LanguageSwitcher />
        <ThemeSwitcher theme={theme} onThemeChange={onThemeChange} />
        <IconButton
          type="button"
          onClick={handleRefreshCache}
          disabled={isRefreshingCache}
          title={t("pwa.refreshCacheTitle")}
          aria-label={t("pwa.refreshCache")}
        >
          <RefreshCw className={isRefreshingCache ? "animate-spin" : undefined} size={19} />
        </IconButton>
      </div>
    </header>
  );
}
