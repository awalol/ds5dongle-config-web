import {
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  Power,
  Usb,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import controllerArtwork from "@/assets/dualsense.svg";
import type { ControllerBatteryState } from "../protocol/controllerState";
import type { AudioActivityState } from "../protocol/ds5BridgeHid";

interface DeviceStripProps {
  authorizedDevices: HIDDevice[];
  connected: boolean;
  statusText: string;
  needsReconnect: boolean;
  onReconnect: () => void;
  deviceLabel: string;
  firmwareVersion: string | null;
  battery: ControllerBatteryState | null;
  signalStrengthRssi: number | null;
  audioActivity: AudioActivityState | null;
  isBusy: boolean;
  supported: boolean;
  onConnect: () => void;
  onConnectAuthorized: (device: HIDDevice) => void;
}

export function DeviceStrip({
  authorizedDevices,
  connected,
  statusText,
  needsReconnect,
  onReconnect,
  deviceLabel,
  firmwareVersion,
  battery,
  signalStrengthRssi,
  audioActivity,
  isBusy,
  supported,
  onConnect,
  onConnectAuthorized,
}: DeviceStripProps) {
  const { t } = useTranslation();
  const batteryDisplay = formatBattery(battery, t);

  return (
    <section aria-label={t("device.label")} className="device-strip-card">
      <div className="device-strip">
        <div className="device-main">
          <img src={controllerArtwork} alt="" className="device-artwork" />
          <div>
            <strong>{connected ? deviceLabel : t("device.disconnected")}</strong>
            <div className="device-status" data-connected={connected} role="status">{statusText}</div>
            {connected && (
              <div className="device-metadata">
                <span className="device-metadata-item">
                  <span>{t("device.firmwareVersion")}</span>
                  <code>{firmwareVersion || t("device.firmwareUnknown")}</code>
                </span>
                <span className="device-metadata-item" title={t("device.batteryTitle")}>
                  <span>{t("device.battery")}</span>
                  <code className="device-battery-value" data-battery-state={batteryDisplay.state}>
                    <BatteryIcon battery={battery} />
                    <span>{batteryDisplay.text}</span>
                  </code>
                </span>
                <span className="device-metadata-item" title={t("device.signalStrengthTitle")}>
                  <span>{t("device.signalStrength")}</span>
                  <code>{formatSignalStrength(signalStrengthRssi, t)}</code>
                </span>
                {audioActivity && (
                  <span className="device-metadata-item device-audio-activity">
                    <span>{t("device.audioSpeaker")}</span>
                    <code>{audioActivity.speakerActive ? t("device.audioActive") : t("device.audioInactive")}</code>
                    <span>{t("device.audioMicrophone")}</span>
                    <code>{audioActivity.micActive ? t("device.audioActive") : t("device.audioInactive")}</code>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="device-actions">
          {connected && (
            <Button type="button" variant={needsReconnect ? "contained" : "outlined"}
              onClick={onReconnect} disabled={isBusy} title={t("actions.reconnectTitle")}>
              <Power size={18} />
              {t("actions.reconnect")}
            </Button>
          )}
          {authorizedDevices.length > 0 && !connected && (
            <Button
              type="button"
              variant="outlined"
              onClick={() => onConnectAuthorized(authorizedDevices[0])}
              disabled={isBusy}
              title={t("device.openTitle")}
            >
              <Power size={17} />
              {t("device.open")}
            </Button>
          )}
          <Button
            type="button"
            variant={connected ? "outlined" : "contained"}
            onClick={onConnect}
            disabled={!supported || isBusy}
            title={t("device.connectTitle")}
          >
            <Usb size={17} />
            {t("device.connect")}
          </Button>
        </div>
      </div>
      {connected && needsReconnect && <div className="feature-warning" role="status">{t("actions.reconnectRequired")}</div>}
    </section>
  );
}

function BatteryIcon({ battery }: { battery: ControllerBatteryState | null }) {
  if (!battery) {
    return <Battery size={15} aria-hidden="true" />;
  }
  if (battery.status === "charging") {
    return <BatteryCharging size={15} aria-hidden="true" />;
  }
  if (battery.status === "full") {
    return <BatteryFull size={15} aria-hidden="true" />;
  }
  if (battery.status === "error") {
    return <BatteryWarning size={15} aria-hidden="true" />;
  }
  const percent = battery.percent ?? 0;
  if (percent <= 20) {
    return <BatteryLow size={15} aria-hidden="true" />;
  }
  if (percent <= 60) {
    return <BatteryMedium size={15} aria-hidden="true" />;
  }
  return <BatteryFull size={15} aria-hidden="true" />;
}

function formatBattery(
  battery: ControllerBatteryState | null,
  t: (key: string) => string,
): { text: string; state: "unknown" | "normal" | "low" | "charging" | "full" | "error" } {
  if (!battery) {
    return { text: t("device.batteryUnknown"), state: "unknown" };
  }

  switch (battery.status) {
    case "charging":
      return {
        text: `${battery.percent ?? 0}% · ${t("device.batteryCharging")}`,
        state: "charging",
      };
    case "full":
      return {
        text: `100% · ${t("device.batteryFull")}`,
        state: "full",
      };
    case "error":
      return {
        text: t("device.batteryError"),
        state: "error",
      };
    case "discharging": {
      const percent = battery.percent ?? 0;
      return {
        text: `${percent}%`,
        state: percent <= 20 ? "low" : "normal",
      };
    }
  }
}

function formatSignalStrength(
  signalStrengthRssi: number | null,
  t: (key: string) => string,
): string {
  return signalStrengthRssi === null ? t("device.signalStrengthUnknown") : `${signalStrengthRssi} dBm`;
}
