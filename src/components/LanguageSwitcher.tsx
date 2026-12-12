import { useId, useState } from "react";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { Check, ChevronDown, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";

type SupportedLanguage = "en" | "ru" | "zh" | "fr";

const languageOptions: Array<{
  value: SupportedLanguage;
  labelKey: "language.english" | "language.russian" | "language.chinese" | "language.french";
}> = [
  { value: "en", labelKey: "language.english" },
  { value: "ru", labelKey: "language.russian" },
  { value: "zh", labelKey: "language.chinese" },
  { value: "fr", labelKey: "language.french" },
];

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const menuId = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const language = (i18n.resolvedLanguage ?? i18n.language)?.split("-")[0];
  const current = languageOptions.find(({ value }) => value === language) ?? languageOptions[0];
  const label = `${t("language.label")}: ${t(current.labelKey)}`;

  return (
    <>
      <Button
        className="language-switcher"
        variant="text"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? menuId : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <Languages size={19} aria-hidden="true" />
        <span className="language-name" lang={current.value}>{t(current.labelKey)}</span>
        <ChevronDown className="language-chevron" size={16} aria-hidden="true" />
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: { className: "language-menu", elevation: 3 },
          list: { id: menuId, "aria-label": t("language.label") },
        }}
      >
        {languageOptions.map(({ value, labelKey }) => (
          <MenuItem
            key={value}
            lang={value}
            role="menuitemradio"
            aria-checked={value === current.value}
            selected={value === current.value}
            onClick={() => {
              setAnchor(null);
              if (value !== current.value) void i18n.changeLanguage(value);
            }}
          >
            {t(labelKey)}
            {value === current.value && <Check size={19} aria-hidden="true" />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
