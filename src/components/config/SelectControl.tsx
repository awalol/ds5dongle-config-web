import type { ReactNode } from "react";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { useTranslation } from "react-i18next";
import type { ConfigValidationIssue } from "../../protocol/config";
import { ConfigHelpButton } from "./ConfigHelpButton";

interface SelectControlProps<Value extends number> {
  label: string;
  value: Value;
  options: readonly (readonly [NoInfer<Value>, ReactNode])[];
  disabled: boolean;
  helpContent: string;
  issue?: ConfigValidationIssue;
  onChange: (value: Value) => void;
}

export function SelectControl<Value extends number>({
  label, value, options, disabled, helpContent, issue, onChange,
}: SelectControlProps<Value>) {
  const { t } = useTranslation();
  return (
    <div className="control-row select-row">
      <span className="control-label">
        <strong>{label}</strong>
        <ConfigHelpButton title={label} content={helpContent} />
      </span>
      <Select size="small" value={value} disabled={disabled} error={Boolean(issue)}
        inputProps={{ "aria-label": label }}
        onChange={(event) => {
          const option = options.find(([key]) => key === Number(event.target.value));
          if (option) onChange(option[0]);
        }}>
        {options.map(([key, title]) => <MenuItem value={key} key={key}>{title}</MenuItem>)}
      </Select>
      {issue && <small>{t(`validation.${issue.field}`)}</small>}
    </div>
  );
}
