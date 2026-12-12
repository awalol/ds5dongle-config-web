import { Cpu, RefreshCw, RotateCcw, Save, Sparkles, Touchpad, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import type { UseDs5BridgeResult } from "../hooks/useDs5Bridge";
import { configGroups, type ConfigGroup } from "../navigation";

const groupIcons = { controller: Sparkles, audio: Volume2, touchpad: Touchpad, system: Cpu };

interface ActionsPanelProps {
  bridge: UseDs5BridgeResult;
  isBusy: boolean;
  group: ConfigGroup;
}

export function ActionsPanel({ bridge, isBusy, group }: ActionsPanelProps) {
  const { t } = useTranslation();
  const disabled = !bridge.client || isBusy;
  const GroupIcon = groupIcons[group];

  return (
    <>
      <div className="feature-page-header">
        <div className="feature-page-title">
          <span className="feature-page-icon" aria-hidden="true"><GroupIcon size={20} /></span>
          <div>
            <h2>{t(`config.groups.${group}`)}</h2>
            <p>{t(`config.groupDescriptions.${group}`)}</p>
          </div>
        </div>
        <div className="feature-page-actions">
          <Button type="button" variant="outlined" onClick={bridge.readConfig}
            disabled={disabled} title={t("actions.readTitle")}>
            <RefreshCw size={16} />
            {t("actions.read")}
          </Button>
          <Button type="button" variant="text" onClick={bridge.resetToDefaults}
            disabled={disabled || bridge.isDefaultConfig} title={t("actions.resetTitle")}>
            <RotateCcw size={16} />
            {t("actions.reset")}
          </Button>
          <Button type="button" onClick={bridge.saveToFlash} disabled={disabled || bridge.isDirty}
            title={bridge.isDirty ? t("actions.saveDirtyTitle") : t("actions.saveTitle")}>
            <Save size={16} />
            {t("actions.save")}
          </Button>
        </div>
      </div>
      <div className="config-mobile-tabs" role="navigation" aria-label={t("nav.config")}>
        {configGroups.map((id) => {
          const Icon = groupIcons[id];
          const selected = id === group;
          const href = id === "controller" ? "#config" : `#config/${id}`;
          return (
            <ButtonBase
              key={id}
              component="a"
              href={href}
              className="config-mobile-tab"
              aria-current={selected ? "page" : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{t(`config.groups.${id}`)}</span>
            </ButtonBase>
          );
        })}
      </div>
      {bridge.issues.length > 0 && (
        <ul className="feature-warning" role="alert">
          {bridge.issues.map((issue) => <li key={issue.field}>{t(`validation.${issue.field}`)}</li>)}
        </ul>
      )}
    </>
  );
}
