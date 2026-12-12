import { Circle } from "lucide-react";
import { useTranslation } from "react-i18next";

const BATTERY_LEVELS = [
  { range: "0–20%", lights: [3] },
  { range: "21–40%", lights: [2, 4] },
  { range: "41–60%", lights: [2, 3, 4] },
  { range: "61–80%", lights: [1, 2, 4, 5] },
  { range: "81–100%", lights: [1, 2, 3, 4, 5] },
];

export function PlayerLightBatteryHelp() {
  const { t } = useTranslation();

  return (
    <>
      <p>{t("config.help.playerLightBattery")}</p>
      <dl className="mt-3 divide-y divide-border text-sm tabular-nums">
        {BATTERY_LEVELS.map(({ range, lights }) => (
          <div key={range} className="flex items-center justify-between gap-2 py-2">
            <dt>{range}</dt>
            <dd className="flex items-center gap-4">
              <span className="flex gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((position) => (
                  <Circle
                    key={position}
                    size={13}
                    className={lights.includes(position) ? "fill-current text-primary" : "text-muted-foreground"}
                  />
                ))}
              </span>
              <span className="text-muted-foreground">{lights.length} / 5</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
