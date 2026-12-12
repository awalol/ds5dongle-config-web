import { AlertTriangle, Cable, Gauge, Gamepad2, MousePointer2, Palette, SlidersHorizontal, Volume2, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UseDs5BridgeResult } from "../hooks/useDs5Bridge";
import {
  fieldIssue,
  shouldSuggestSinglePacket,
  STATUS_GPIO_DISABLED,
  TOUCHPAD_MOUSE_ACCEL_MAX,
  TOUCHPAD_MOUSE_SPEED_MAX,
  TOUCHPAD_MOUSE_SPEED_MIN,
} from "../protocol/config";
import { AudioDeviceSelectControl } from "./config/AudioDeviceSelectControl";
import { ControllerModeControl } from "./config/ControllerModeControl";
import { FloatControl } from "./config/FloatControl";
import { IntegerControl } from "./config/IntegerControl";
import { LightbarColorControl } from "./config/LightbarColorControl";
import { LockVolumeControl } from "./config/LockVolumeControl";
import { PlayerLightBatteryHelp } from "./config/PlayerLightBatteryHelp";
import { PollingRateControl } from "./config/PollingRateControl";
import { StatusGpioModeControl } from "./config/StatusGpioModeControl";
import { StatusGpioPinControl } from "./config/StatusGpioPinControl";
import { ToggleControl } from "./config/ToggleControl";
import { TouchpadMouseModeControl } from "./config/TouchpadMouseModeControl";

const TOUCHPAD_GESTURES = ["move", "scroll", "leftClick", "rightClick", "drag", "toggle"] as const;

interface ConfigPanelProps {
  bridge: UseDs5BridgeResult;
}

export function ConfigPanel({ bridge }: ConfigPanelProps) {
  const { t } = useTranslation();
  const controlsDisabled = !bridge.isConnected;
  const touchpadMouseDisabled = controlsDisabled || bridge.draft.touchpadMouse === 0;

  return (
    <Card className="panel config-panel">
      <CardHeader className="p-0">
        <CardTitle className="panel-title">
          <SlidersHorizontal size={18} />
          <h2>{t("config.title")}</h2>
        </CardTitle>
      </CardHeader>

      <CardContent className="config-sections p-0">
        <div className="config-column">
          <section className="config-section config-section-featured">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <Volume2 size={17} />
              </span>
              <div>
                <h3>{t("config.sections.feedback")}</h3>
                <p>{t("config.sections.feedbackDescription")}</p>
              </div>
            </div>
            <div className="control-stack">
              <FloatControl
                label={t("config.hapticsGain")}
                value={bridge.draft.hapticsGain}
                min={1}
                max={2}
                step={0.05}
                helpContent={t("config.help.hapticsGain")}
                issue={fieldIssue(bridge.issues, "hapticsGain")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("hapticsGain", value)}
              />
              {/*
              <IntegerControl
                label={t("config.speakerVolume")}
                value={bridge.draft.speakerVolume}
                min={0}
                max={127}
                helpContent={t("config.help.speakerVolume")}
                issue={fieldIssue(bridge.issues, "speakerVolume")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("speakerVolume", value)}
              />
              <IntegerControl
                label={t("config.headsetVolume")}
                value={bridge.draft.headsetVolume}
                min={0}
                max={127}
                helpContent={t("config.help.headsetVolume")}
                issue={fieldIssue(bridge.issues, "headsetVolume")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("headsetVolume", value)}
              />
              */}
              <IntegerControl
                label={t("config.speakerGain")}
                value={bridge.draft.speakerGain}
                min={0}
                max={7}
                helpContent={t("config.help.speakerGain")}
                issue={fieldIssue(bridge.issues, "speakerGain")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("speakerGain", value)}
              />
              <IntegerControl
                label={t("config.triggerReduce")}
                value={bridge.draft.triggerReduce}
                min={0}
                max={10}
                helpContent={t("config.help.triggerReduce")}
                issue={fieldIssue(bridge.issues, "triggerReduce")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("triggerReduce", value)}
              />
              <IntegerControl
                label={t("config.audioBufferLength")}
                value={bridge.draft.audioBufferLength}
                min={16}
                max={128}
                helpContent={t("config.help.audioBufferLength")}
                issue={fieldIssue(bridge.issues, "audioBufferLength")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("audioBufferLength", value)}
              />
              {shouldSuggestSinglePacket(bridge.draft) && (
                <div className="config-inline-hint" role="status">
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>{t("config.singlePacketHint")}</span>
                  <button
                    type="button"
                    disabled={controlsDisabled}
                    onClick={() => bridge.setDraftField("packetMode", 1)}
                  >
                    {t("config.enableSinglePacket")}
                  </button>
                </div>
              )}
              <LockVolumeControl
                label={t("config.lockVolume")}
                value={bridge.draft.lockVolume}
                helpContent={t("config.help.lockVolume")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("lockVolume", value)}
              />
            </div>
          </section>

          <section className="config-section">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <Gauge size={17} />
              </span>
              <div>
                <h3>{t("config.sections.performance")}</h3>
                <p>{t("config.sections.performanceDescription")}</p>
              </div>
            </div>
            <div className="control-stack compact-stack">
              <PollingRateControl
                value={bridge.draft.pollingRateMode}
                helpContent={t("config.help.pollingRateMode")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("pollingRateMode", value)}
              />
              <ToggleControl
                label={t("config.packetMode")}
                value={bridge.draft.packetMode === 1}
                helpContent={t("config.help.packetMode")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("packetMode", value ? 1 : 0)}
              />
            </div>
          </section>

          <section className="config-section">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <Palette size={17} />
              </span>
              <div>
                <h3>{t("config.sections.lightbar")}</h3>
                <p>{t("config.sections.lightbarDescription")}</p>
              </div>
            </div>
            <div className="control-stack compact-stack">
              <LightbarColorControl
                value={bridge.draft.lightbarColor}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("lightbarColor", value)}
              />
              <ToggleControl
                label={t("config.resetLightOnExit")}
                value={bridge.draft.resetLightOnExit}
                helpContent={t("config.help.resetLightOnExit")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("resetLightOnExit", value)}
              />
              <ToggleControl
                label={t("config.lockLight")}
                value={bridge.draft.lockLight}
                helpContent={t("config.help.lockLight")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("lockLight", value)}
              />
              <ToggleControl
                label={t("config.playerLightBattery")}
                value={bridge.draft.playerLightBattery}
                helpContent={<PlayerLightBatteryHelp />}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("playerLightBattery", value)}
              />
            </div>
          </section>

          <section className="config-section">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <Cable size={17} />
              </span>
              <div>
                <h3>{t("config.sections.integration")}</h3>
                <p>{t("config.sections.integrationDescription")}</p>
              </div>
            </div>
            <div className="control-stack compact-stack">
              <StatusGpioPinControl
                label={t("config.statusGpioPin")}
                value={bridge.draft.statusGpioPin}
                helpContent={t("config.help.statusGpioPin")}
                issue={fieldIssue(bridge.issues, "statusGpioPin")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("statusGpioPin", value)}
              />
              <StatusGpioModeControl
                label={t("config.statusGpioMode")}
                value={bridge.draft.statusGpioMode}
                helpContent={t("config.help.statusGpioMode")}
                disabled={controlsDisabled || bridge.draft.statusGpioPin === STATUS_GPIO_DISABLED}
                onChange={(value) => bridge.setDraftField("statusGpioMode", value)}
              />
            </div>
          </section>
        </div>

        <div className="config-column">
          <section className="config-section">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <Zap size={17} />
              </span>
              <div>
                <h3>{t("config.sections.power")}</h3>
                <p>{t("config.sections.powerDescription")}</p>
              </div>
            </div>
            <div className="control-stack compact-stack">
              <IntegerControl
                label={`${t("config.inactiveTime")} (${t("config.inactiveTimeUnit")})`}
                value={bridge.draft.inactiveTime}
                min={0}
                max={60}
                helpContent={t("config.help.inactiveTime")}
                issue={fieldIssue(bridge.issues, "inactiveTime")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("inactiveTime", value)}
              />
              <ToggleControl
                label={t("config.disconnectOnDock")}
                value={bridge.draft.disconnectOnDock}
                helpContent={t("config.help.disconnectOnDock")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("disconnectOnDock", value)}
              />
              <ToggleControl
                label={t("config.sleepOnDock")}
                value={bridge.draft.sleepOnDock}
                helpContent={t("config.help.sleepOnDock")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("sleepOnDock", value)}
              />
              <ToggleControl
                label={t("config.disablePicoLed")}
                value={bridge.draft.disablePicoLed}
                helpContent={t("config.help.disablePicoLed")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("disablePicoLed", value)}
              />
              <ToggleControl
                label={t("config.enableWake")}
                value={bridge.draft.enableWake}
                helpContent={t("config.help.enableWake")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("enableWake", value)}
              />
              <AudioDeviceSelectControl
                label={t("config.micSelect")}
                value={bridge.draft.micSelect}
                helpContent={t("config.help.micSelect")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("micSelect", value)}
              />
              <AudioDeviceSelectControl
                label={t("config.speakerSelect")}
                value={bridge.draft.speakerSelect}
                helpContent={t("config.help.speakerSelect")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("speakerSelect", value)}
              />
            </div>
          </section>

          <section className="config-section">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <Gamepad2 size={17} />
              </span>
              <div>
                <h3>{t("config.sections.compatibility")}</h3>
                <p>{t("config.sections.compatibilityDescription")}</p>
              </div>
            </div>
            <div className="control-stack compact-stack">
              <ControllerModeControl
                value={bridge.draft.controllerMode}
                helpContent={t("config.help.controllerMode")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("controllerMode", value)}
              />
              <ToggleControl
                label={t("config.enableUsbSn")}
                value={bridge.draft.enableUsbSn}
                helpContent={t("config.help.enableUsbSn")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("enableUsbSn", value)}
              />
              <ToggleControl
                label={t("config.enableKeyboard")}
                value={bridge.draft.enableKeyboard}
                helpContent={t("config.help.enableKeyboard")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("enableKeyboard", value)}
              />
            </div>
          </section>

          <section className="config-section">
            <div className="config-section-heading">
              <span className="config-section-icon">
                <MousePointer2 size={17} />
              </span>
              <div>
                <h3>{t("config.sections.touchpadMouse")}</h3>
                <p>{t("config.sections.touchpadMouseDescription")}</p>
              </div>
            </div>
            <div className="control-stack compact-stack">
              <TouchpadMouseModeControl
                label={t("config.touchpadMouse")}
                value={bridge.draft.touchpadMouse}
                helpContent={t("config.help.touchpadMouse")}
                disabled={controlsDisabled}
                onChange={(value) => bridge.setDraftField("touchpadMouse", value)}
              />
              <IntegerControl
                label={t("config.touchpadMouseSpeed")}
                value={bridge.draft.touchpadMouseSpeed}
                min={TOUCHPAD_MOUSE_SPEED_MIN}
                max={TOUCHPAD_MOUSE_SPEED_MAX}
                helpContent={t("config.help.touchpadMouseSpeed")}
                issue={fieldIssue(bridge.issues, "touchpadMouseSpeed")}
                disabled={touchpadMouseDisabled}
                onChange={(value) => bridge.setDraftField("touchpadMouseSpeed", value)}
              />
              <IntegerControl
                label={t("config.touchpadMouseAccel")}
                value={bridge.draft.touchpadMouseAccel}
                min={0}
                max={TOUCHPAD_MOUSE_ACCEL_MAX}
                helpContent={t("config.help.touchpadMouseAccel")}
                issue={fieldIssue(bridge.issues, "touchpadMouseAccel")}
                disabled={touchpadMouseDisabled}
                onChange={(value) => bridge.setDraftField("touchpadMouseAccel", value)}
              />
              <IntegerControl
                label={t("config.touchpadMouseScrollSpeed")}
                value={bridge.draft.touchpadMouseScrollSpeed}
                min={TOUCHPAD_MOUSE_SPEED_MIN}
                max={TOUCHPAD_MOUSE_SPEED_MAX}
                helpContent={t("config.help.touchpadMouseScrollSpeed")}
                issue={fieldIssue(bridge.issues, "touchpadMouseScrollSpeed")}
                disabled={touchpadMouseDisabled}
                onChange={(value) => bridge.setDraftField("touchpadMouseScrollSpeed", value)}
              />
              <ToggleControl
                label={t("config.touchpadMouseScrollInvert")}
                value={bridge.draft.touchpadMouseScrollInvert}
                helpContent={t("config.help.touchpadMouseScrollInvert")}
                disabled={touchpadMouseDisabled}
                onChange={(value) => bridge.setDraftField("touchpadMouseScrollInvert", value)}
              />
              <ToggleControl
                label={t("config.touchpadMouseTap")}
                value={bridge.draft.touchpadMouseTap}
                helpContent={t("config.help.touchpadMouseTap")}
                disabled={touchpadMouseDisabled}
                onChange={(value) => bridge.setDraftField("touchpadMouseTap", value)}
              />
              <ul className="touchpad-gestures" aria-label={t("config.touchpadMouse")}>
                {TOUCHPAD_GESTURES.map((gesture) => (
                  <li key={gesture}>{t(`config.touchpadMouseGestures.${gesture}`)}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
