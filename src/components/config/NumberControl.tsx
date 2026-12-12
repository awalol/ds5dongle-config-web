import Slider from "@mui/material/Slider";
import TextField from "@mui/material/TextField";
import { useTranslation } from "react-i18next";
import type { ConfigValidationIssue } from "../../protocol/config";
import { ConfigHelpButton } from "./ConfigHelpButton";

interface NumberControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  helpContent: string;
  issue?: ConfigValidationIssue;
  disabled: boolean;
  onChange: (value: number) => void;
}

export function NumberControl({
  label, value, min, max, step = 1, helpContent, issue, disabled, onChange,
}: NumberControlProps) {
  const { t } = useTranslation();
  return (
    <div className="control-row">
      <span className="control-label">
        <strong>{label}</strong>
        <ConfigHelpButton title={label} content={helpContent} />
      </span>
      <div className="range-inputs">
        <Slider aria-label={label} value={value} min={min} max={max} step={step}
          disabled={disabled} onChange={(_, next) => onChange(next)} />
        <TextField type="number" size="small" value={step === 1 ? value : value.toFixed(2)}
          disabled={disabled} error={Boolean(issue)}
          slotProps={{ htmlInput: { min, max, step, "aria-label": label } }}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) onChange(step === 1 ? Math.round(next) : next);
          }} />
      </div>
      {issue && <small>{t(`validation.${issue.field}`)}</small>}
    </div>
  );
}
