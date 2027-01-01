import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Switch from "@mui/material/Switch";
import { ConfigHelpButton } from "./ConfigHelpButton";

interface ToggleControlProps {
  label: string;
  value: boolean;
  helpContent?: ReactNode;
  description?: string;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

export function ToggleControl({ label, value, helpContent, description, disabled = false, onChange }: ToggleControlProps) {
  const { t } = useTranslation();
  const descriptionId = useId();

  return (
    <div className="control-row toggle-row">
      <span className="control-label">
        <strong>{label}</strong>
        {helpContent && <ConfigHelpButton title={label} content={helpContent} />}
      </span>
      <Switch
        slotProps={{ input: {
          role: "switch",
          "aria-label": label,
          "aria-checked": value,
          "aria-describedby": description ? descriptionId : undefined,
        } }}
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        title={value ? t("toggle.enabled") : t("toggle.disabled")}
      />
      {description && <span id={descriptionId} className="control-description">{description}</span>}
    </div>
  );
}
