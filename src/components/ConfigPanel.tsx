import type { ReactNode } from "react";
import {
  AlertTriangle, Cpu, Gauge, Headphones, MousePointer2, Palette, Touchpad, Usb, Zap, type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import type { ConfigGroup } from "../navigation";
import type { UseDs5BridgeResult } from "../hooks/useDs5Bridge";
import {
  BUTTON_DISABLE_ID,
  BUTTON_TRANSLATION_KEYS,
} from "../protocol/buttons";
import {
  type ConfigBody,
  AUDIO_DEVICE_SELECT_OPTIONS,
  PICO2_W_STATUS_GPIO_PINS,
  fieldIssue,
  shouldSuggestSinglePacket,
  STATUS_GPIO_DISABLED,
  TOUCHPAD_MOUSE_ACCEL_MAX,
  TOUCHPAD_MOUSE_SPEED_MAX,
  TOUCHPAD_MOUSE_SPEED_MIN,
  TOUCHPAD_MOUSE_TOGGLE_BUTTON_DEFAULT,
  TOUCHPAD_MOUSE_TOGGLE_BUTTON_OPTIONS,
} from "../protocol/config";
import { Ds5ButtonOption } from "./Ds5ButtonIcon";
import { ControllerModeControl } from "./config/ControllerModeControl";
import { NumberControl } from "./config/NumberControl";
import { LightbarColorControl } from "./config/LightbarColorControl";
import { PlayerLightBatteryHelp } from "./config/PlayerLightBatteryHelp";
import { PollingRateControl } from "./config/PollingRateControl";
import { SelectControl } from "./config/SelectControl";
import { ToggleControl } from "./config/ToggleControl";

const TOUCHPAD_GESTURES = ["move", "scroll", "leftClick", "rightClick", "drag", "toggle"] as const;

interface ConfigPanelProps {
  bridge: UseDs5BridgeResult;
  group: ConfigGroup;
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="config-section">
      <div className="config-section-header">
        <h3>
          <span className="config-section-icon" aria-hidden="true">
            <Icon size={18} />
          </span>
          {title}
        </h3>
        {description && <p className="config-section-desc">{description}</p>}
      </div>
      <div className="config-section-body">{children}</div>
    </section>
  );
}

export function ConfigPanel({ bridge, group }: ConfigPanelProps) {
  const { t } = useTranslation();
  const { draft, isConnected, issues, setDraftField } = bridge;

  function control<Key extends keyof ConfigBody>(field: Key, disabled = !isConnected) {
    return {
      label: t(`config.${field}`),
      value: draft[field],
      helpContent: t(`config.help.${field}`),
      issue: fieldIssue(issues, field),
      disabled,
      onChange: (value: ConfigBody[Key]) => setDraftField(field, value),
    };
  }

  if (group === "controller") {
    return (
      <div className="config-sections">
        <Section icon={Gauge} title={t("config.sections.feedback")}>
          <NumberControl {...control("hapticsGain")} min={1} max={2} step={0.05} />
          <NumberControl {...control("triggerReduce")} min={0} max={10} />
        </Section>
        <Section
          icon={Palette}
          title={t("config.sections.lightbar")}
          description={t("config.sections.lightbarDescription")}
        >
          <LightbarColorControl value={draft.lightbarColor} disabled={!isConnected}
            onChange={(value) => setDraftField("lightbarColor", value)} />
          <ToggleControl {...control("resetLightOnExit")} />
          <ToggleControl {...control("lockLight")} />
          <ToggleControl {...control("playerLightBattery")} helpContent={<PlayerLightBatteryHelp />} />
        </Section>
      </div>
    );
  }

  if (group === "audio") {
    const deviceNames = ["auto", "builtin", "headphone", "disabled"] as const;
    const audioOptions = AUDIO_DEVICE_SELECT_OPTIONS.map(({ value }) =>
      [value, t(`config.audioDeviceSelectOptions.${deviceNames[value]}`)] as const);
    return (
      <div className="config-sections">
        <Section icon={Headphones} title={t("config.sections.devices")}>
          <SelectControl {...control("speakerSelect")} options={audioOptions} />
          <SelectControl {...control("micSelect")} options={audioOptions} />
          <NumberControl {...control("speakerGain")} min={0} max={7} />
          <SelectControl {...control("lockVolume")} options={[
            [0, t("config.lockVolumeOptions.off")],
            [1, t("config.lockVolumeOptions.gameSoftware")],
            [2, t("config.lockVolumeOptions.uac")],
          ]} />
        </Section>
        <Section icon={Gauge} title={t("config.sections.performance")}>
          <NumberControl {...control("audioBufferLength")} min={16} max={128} />
          <ToggleControl label={t("config.packetMode")} value={draft.packetMode === 1}
            helpContent={t("config.help.packetMode")} disabled={!isConnected}
            onChange={(value) => setDraftField("packetMode", value ? 1 : 0)} />
          {shouldSuggestSinglePacket(draft) && (
            <div className="config-inline-hint" role="status">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>{t("config.singlePacketHint")}</span>
              <Button
                type="button"
                variant="outlined"
                size="small"
                color="inherit"
                disabled={!isConnected}
                onClick={() => setDraftField("packetMode", 1)}
              >
                {t("config.enableSinglePacket")}
              </Button>
            </div>
          )}
        </Section>
      </div>
    );
  }

  if (group === "touchpad") {
    const mouseDisabled = !isConnected || draft.touchpadMouse === 0;
    const toggleButton = draft.touchpadMouseToggleButton;
    const toggleDisabled = toggleButton === BUTTON_DISABLE_ID;
    const toggleButtonName = t(`buttons.${BUTTON_TRANSLATION_KEYS[toggleButton] ?? "home"}`);
    const toggleOptions = TOUCHPAD_MOUSE_TOGGLE_BUTTON_OPTIONS.map((buttonId) => {
      const label =
        buttonId === BUTTON_DISABLE_ID
          ? t("config.touchpadMouseToggleButtonDisable")
          : t(`buttons.${BUTTON_TRANSLATION_KEYS[buttonId]}`);
      return [
        buttonId,
        <Ds5ButtonOption
          key={buttonId}
          buttonId={buttonId}
          label={label}
          suffix={buttonId === TOUCHPAD_MOUSE_TOGGLE_BUTTON_DEFAULT ? ` · ${t("remap.default")}` : undefined}
        />,
      ] as const;
    });
    return (
      <div className="config-sections">
        <Section
          icon={MousePointer2}
          title={t("config.sections.touchpadMouse")}
          description={
            toggleDisabled
              ? t("config.sections.touchpadMouseDescriptionNoToggle")
              : t("config.sections.touchpadMouseDescription", { button: toggleButtonName })
          }
        >
          <SelectControl {...control("touchpadMouse")} options={[
            [0, t("config.touchpadMouseOptions.off")],
            [1, t("config.touchpadMouseOptions.shared")],
            [2, t("config.touchpadMouseOptions.exclusive")],
          ]} />
          <SelectControl {...control("touchpadMouseToggleButton", mouseDisabled)} options={toggleOptions} />
          <NumberControl {...control("touchpadMouseSpeed", mouseDisabled)}
            min={TOUCHPAD_MOUSE_SPEED_MIN} max={TOUCHPAD_MOUSE_SPEED_MAX} />
          <NumberControl {...control("touchpadMouseAccel", mouseDisabled)} min={0} max={TOUCHPAD_MOUSE_ACCEL_MAX} />
        </Section>
        <Section icon={Touchpad} title={t("config.sections.gestures")}>
          <NumberControl {...control("touchpadMouseScrollSpeed", mouseDisabled)}
            min={TOUCHPAD_MOUSE_SPEED_MIN} max={TOUCHPAD_MOUSE_SPEED_MAX} />
          <ToggleControl {...control("touchpadMouseScrollInvert", mouseDisabled)} />
          <ToggleControl {...control("touchpadMouseTap", mouseDisabled)} />
          <ul className="touchpad-gestures">
            {TOUCHPAD_GESTURES.map((gesture) => (
              <li key={gesture}>
                {gesture === "toggle"
                  ? toggleDisabled
                    ? t("config.touchpadMouseGestures.toggleDisabled")
                    : t("config.touchpadMouseGestures.toggle", { button: toggleButtonName })
                  : t(`config.touchpadMouseGestures.${gesture}`)}
              </li>
            ))}
          </ul>
        </Section>
      </div>
    );
  }

  if (group === "system") {
    const supportsDockEvents = bridge.client?.supportsDockEvents;
    const dockDescription = !isConnected
      ? t("config.dockEventsConnect")
      : bridge.config && !supportsDockEvents
        ? t("config.dockEventsUpgrade")
        : supportsDockEvents && bridge.supportsOnReconnect
          ? t("config.dockEventsWithReconnect")
          : t("config.dockEventsTiming");
    return (
      <div className="config-sections config-sections-three">
        <Section icon={Usb} title={t("config.sections.compatibility")}>
          <ControllerModeControl {...control("controllerMode")} />
          <PollingRateControl {...control("pollingRateMode")} />
          <ToggleControl {...control("enableUsbSn")} />
          <ToggleControl {...control("enableKeyboard")} />
        </Section>
        <Section icon={Zap} title={t("config.sections.power")}>
          <NumberControl {...control("inactiveTime")} min={0} max={60}
            label={`${t("config.inactiveTime")} (${t("config.inactiveTimeUnit")})`} />
          <ToggleControl {...control("disconnectOnDock")} />
          <ToggleControl {...control("sleepOnDock")} />
          <ToggleControl
            {...control("dockEvents", !isConnected || !supportsDockEvents)}
            description={dockDescription}
          />
          <ToggleControl {...control("enableWake")} />
        </Section>
        <Section
          icon={Cpu}
          title={t("config.sections.integration")}
          description={t("config.sections.integrationDescription")}
        >
          <ToggleControl {...control("disablePicoLed")} />
          <SelectControl {...control("statusGpioPin")} options={[
            [STATUS_GPIO_DISABLED, t("config.statusGpioPinOptions.disabled")],
            ...PICO2_W_STATUS_GPIO_PINS.map((pin) => [pin, `GPIO ${pin}`] as const),
          ]} />
          <SelectControl {...control("statusGpioMode", !isConnected || draft.statusGpioPin === STATUS_GPIO_DISABLED)}
            options={[
              [0, t("config.statusGpioModeOptions.connected")],
              [1, t("config.statusGpioModeOptions.pulse")],
            ]} />
        </Section>
      </div>
    );
  }
}
