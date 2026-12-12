import { useEffect, useId, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { RgbColorPicker } from "react-colorful";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import { DEFAULT_CONFIG, type LightbarColor } from "@/protocol/config";

interface LightbarColorControlProps {
  value: LightbarColor;
  disabled: boolean;
  onChange: (value: LightbarColor) => void;
}

const channels = ["r", "g", "b"] as const;

function ColorSwatch({ color }: { color: LightbarColor }) {
  const hex = "#" + channels.map((key) => color[key].toString(16).padStart(2, "0")).join("").toUpperCase();
  return (
    <span className="color-swatch">
      <span style={{ background: hex }} />
      {hex}
    </span>
  );
}

export function LightbarColorControl({ value, disabled, onChange }: LightbarColorControlProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [color, setColor] = useState(value);
  const [empty, setEmpty] = useState<keyof LightbarColor | null>(null);
  const label = t("config.lightbarColor");

  useEffect(() => {
    if (disabled) dialog.current?.close();
  }, [disabled]);

  function preview(next: LightbarColor) {
    setEmpty(null);
    setColor(next);
  }

  return (
    <div className="control-row toggle-row">
      <strong>{label}</strong>
      <Button
        type="button"
        variant="outlined"
        size="small"
        aria-label={label}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          preview(value);
          dialog.current?.showModal();
        }}
      >
        <ColorSwatch color={value} />
      </Button>
      <dialog ref={dialog} className="help-dialog lightbar-dialog" aria-labelledby={titleId}>
        <form method="dialog" onSubmit={() => onChange(color)}>
          <div className="help-dialog-header">
            <h2 id={titleId}>{label}</h2>
            <IconButton type="button" aria-label={t("config.help.close")}
              onClick={() => dialog.current?.close()}>
              <X size={20} />
            </IconButton>
          </div>
          <div className="color-picker">
            <RgbColorPicker color={color} onChange={preview} />
            <div className="color-channels">
              {channels.map((channel) => (
                <label key={channel}>
                  {channel.toUpperCase()}
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={255}
                    required
                    value={empty === channel ? "" : color[channel]}
                    onBlur={() => setEmpty(null)}
                    onChange={({ currentTarget }) => {
                      if (!currentTarget.value) {
                        setEmpty(channel);
                        return;
                      }
                      const next = Math.max(0, Math.min(255, Math.round(currentTarget.valueAsNumber)));
                      preview({ ...color, [channel]: next });
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="color-actions">
            <ColorSwatch color={color} />
            <IconButton type="button" title={t("config.restoreLightbar")}
              aria-label={t("config.restoreLightbar")} onClick={() => preview(DEFAULT_CONFIG.lightbarColor)}>
              <RotateCcw />
            </IconButton>
            <Button type="submit" disabled={disabled}>{t("actions.apply")}</Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
