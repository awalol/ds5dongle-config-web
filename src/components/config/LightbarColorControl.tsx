import { useEffect, useId, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { RgbColorPicker } from "react-colorful";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <span className="inline-flex items-center gap-2 font-mono text-sm">
      <span className="h-5 w-8 rounded border border-black/15 dark:border-white/20" style={{ background: hex }} />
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
        variant="outline"
        size="sm"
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
            <button type="button" className="help-dialog-close" aria-label={t("config.help.close")}
              onClick={() => dialog.current?.close()}>
              <X size={16} />
            </button>
          </div>
          <div className="my-4 grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-4">
            <RgbColorPicker color={color} onChange={preview} />
            <div className="grid gap-3">
              {channels.map((channel) => (
                <label key={channel} className="flex items-center gap-2 text-sm font-medium">
                  {channel.toUpperCase()}
                  <Input
                    type="number"
                    inputMode="numeric"
                    className="px-2"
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
          <div className="flex flex-wrap items-center gap-2">
            <ColorSwatch color={color} />
            <Button type="button" size="icon" variant="ghost" title={t("config.restoreLightbar")}
              aria-label={t("config.restoreLightbar")} onClick={() => preview(DEFAULT_CONFIG.lightbarColor)}>
              <RotateCcw />
            </Button>
            <Button className="ml-auto" type="submit" disabled={disabled}>{t("actions.apply")}</Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
