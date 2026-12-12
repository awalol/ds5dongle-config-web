import { useTranslation } from "react-i18next";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { POLLING_RATE_OPTIONS, PollingRateMode } from "../../protocol/config";
import { ConfigHelpButton } from "./ConfigHelpButton";

interface PollingRateControlProps {
  value: PollingRateMode;
  helpContent?: string;
  disabled?: boolean;
  onChange: (value: PollingRateMode) => void;
}

export function PollingRateControl({ value, helpContent, disabled = false, onChange }: PollingRateControlProps) {
  const { t } = useTranslation();
  const label = t("config.pollingRateMode");
  const optionLabels: Record<PollingRateMode, string> = {
    0: t("config.pollingRate.hz250"),
    1: t("config.pollingRate.hz500"),
    2: t("config.pollingRate.hz1000"),
    3: t("config.pollingRate.realTime"),
  };

  return (
    <div className="control-row">
      <span className="control-label">
        <strong>{label}</strong>
        {helpContent && <ConfigHelpButton title={label} content={helpContent} />}
      </span>
      <ToggleButtonGroup exclusive fullWidth value={value} disabled={disabled} aria-label={label}
        onChange={(_, next) => next !== null && onChange(next)}>
        {POLLING_RATE_OPTIONS.map((option) => (
          <ToggleButton key={option.value} value={option.value}>{optionLabels[option.value]}</ToggleButton>
        ))}
      </ToggleButtonGroup>
    </div>
  );
}
