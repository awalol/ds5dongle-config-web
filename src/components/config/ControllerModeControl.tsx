import { useTranslation } from "react-i18next";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { CONTROLLER_MODE_OPTIONS, ControllerMode } from "../../protocol/config";
import { ConfigHelpButton } from "./ConfigHelpButton";

interface ControllerModeControlProps {
  value: ControllerMode;
  helpContent?: string;
  disabled?: boolean;
  onChange: (value: ControllerMode) => void;
}

export function ControllerModeControl({ value, helpContent, disabled = false, onChange }: ControllerModeControlProps) {
  const { t } = useTranslation();
  const label = t("config.controllerMode");
  const optionLabels: Record<ControllerMode, string> = {
    0: t("config.controllerModeOptions.ds5"),
    1: t("config.controllerModeOptions.dse"),
    2: t("config.controllerModeOptions.auto"),
  };

  return (
    <div className="control-row">
      <span className="control-label">
        <strong>{label}</strong>
        {helpContent && <ConfigHelpButton title={label} content={helpContent} />}
      </span>
      <ToggleButtonGroup exclusive fullWidth value={value} disabled={disabled} aria-label={label}
        onChange={(_, next) => next !== null && onChange(next)}>
        {CONTROLLER_MODE_OPTIONS.map((option) => (
          <ToggleButton key={option.value} value={option.value}>{optionLabels[option.value]}</ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}
