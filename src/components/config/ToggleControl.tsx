import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Switch from "@mui/material/Switch";
import { ConfigHelpButton } from "./ConfigHelpButton";

interface ToggleControlProps {
  label: string;
  value: boolean;
  helpContent?: ReactNode;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

export function ToggleControl({ label, value, helpContent, disabled = false, onChange }: ToggleControlProps) {
  const { t } = useTranslation();

  return (
    <div className="control-row toggle-row">
      <span className="control-label">
        <strong>{label}</strong>
        {helpContent && <ConfigHelpButton title={label} content={helpContent} />}
      </span>
      <Switch
        slotProps={{ input: { role: "switch", "aria-label": label, "aria-checked": value } }}
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        title={value ? t("toggle.enabled") : t("toggle.disabled")}
      />
    </div>
  );
}
