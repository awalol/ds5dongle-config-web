import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, Crosshair, Gamepad2, Joystick, RefreshCw, RotateCcw, Save, Touchpad } from "lucide-react";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import Slider from "@mui/material/Slider";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { Ds5ButtonOption } from "@/components/Ds5ButtonIcon";
import { DualSenseArtwork } from "@/components/remap/DualSenseArtwork";
import type { UseDs5BridgeResult } from "@/hooks/useDs5Bridge";
import type { ControllerModel } from "@/protocol/ds5BridgeHid";
import {
  BUTTON_DISABLE_ID,
  BUTTON_REMAP_COUNT,
  BUTTON_SOURCE_COUNT,
  BUTTON_TRANSLATION_KEYS,
  DEFAULT_BUTTON_REMAP,
  DUALSENSE_BUTTON_SOURCE_COUNT,
  REMAP_SLOT_COUNT,
  STICK_REMAP_THRESHOLD_DEFAULT,
  STICK_REMAP_THRESHOLD_MAX,
  STICK_REMAP_THRESHOLD_MIN,
  STICK_TRIGGER_TRANSLATION_KEYS,
  TOUCHPAD_EVENTS,
  TOUCHPAD_ZONES,
  isStickRemapSlotDefault,
} from "@/protocol/buttons";

interface RemapPageProps {
  bridge: UseDs5BridgeResult;
  initialSource?: number;
}

type DpadDirection =
  | "up"
  | "up-right"
  | "right"
  | "down-right"
  | "down"
  | "down-left"
  | "left"
  | "up-left";

interface ControllerHotspot {
  source: number;
  x: number;
  y: number;
  compact?: boolean;
  shape?: "wide" | "ps" | "touchpad" | "mute" | "paddle" | "dpad";
  direction?: DpadDirection;
  span?: number;
  arm?: number;
}

const DPAD_DIRECTIONS: readonly DpadDirection[] = [
  "up",
  "up-right",
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left",
];

// Sources 0-7 are the eight d-pad directions. Every wedge covers the same square
// centred on the pad and clips itself to the arm or corner it owns, so the pad is
// tiled without gaps or overlap and a click can never land on a neighbour.
// `span` is the square's width in % of the artwork, `arm` the arm strip edge in %
// of that square.
function dpadHotspots(x: number, y: number, span: number, arm: number): ControllerHotspot[] {
  return DPAD_DIRECTIONS.map((direction, source) => ({
    source,
    x,
    y,
    span,
    arm,
    direction,
    shape: "dpad" as const,
  }));
}

const LEFT_STICK_SOURCE = 18;
const RIGHT_STICK_SOURCE = 19;
const TOUCHPAD_SOURCE = 21;
const STICK_REMAP_SOURCE_START = REMAP_SLOT_COUNT;
const STICK_DIRECTION_KEYS = ["stickUp", "stickDown", "stickLeft", "stickRight"] as const;
const STICK_DIRECTION_AREAS = ["up", "down", "left", "right"] as const;
const STICK_THRESHOLD_MARKS = [
  { value: 25 },
  { value: 50 },
  { value: 75 },
  { value: 100 },
];

const DUALSENSE_HOTSPOTS: readonly ControllerHotspot[] = [
  ...dpadHotspots(16, 40.1, 20.8, 35),
  { source: 8, x: 77.4, y: 40.1 },
  { source: 9, x: 83.6, y: 48 },
  { source: 10, x: 89.9, y: 40.1 },
  { source: 11, x: 83.6, y: 32.3 },
  { source: 12, x: 17.7, y: 17.6, shape: "wide" },
  { source: 13, x: 82.4, y: 17.6, shape: "wide" },
  { source: 14, x: 17.7, y: 7.2, shape: "wide" },
  { source: 15, x: 82.4, y: 7.2, shape: "wide" },
  { source: 16, x: 24.2, y: 25.5, compact: true },
  { source: 17, x: 75.8, y: 25.5, compact: true },
  { source: 18, x: 31.5, y: 59.2, shape: "wide" },
  { source: 19, x: 68.3, y: 59.2, shape: "wide" },
  { source: 20, x: 50, y: 58, shape: "ps" },
  { source: TOUCHPAD_SOURCE, x: 50, y: 30, shape: "touchpad" },
  { source: 22, x: 50, y: 66.2, shape: "mute" },
];

const DUALSENSE_EDGE_HOTSPOTS: readonly ControllerHotspot[] = [
  ...dpadHotspots(21.9, 40.4, 16.6, 34.3),
  { source: 8, x: 71.5, y: 40.5 },
  { source: 9, x: 78.1, y: 48.9 },
  { source: 10, x: 84.8, y: 40.5 },
  { source: 11, x: 78.1, y: 32 },
  { source: 12, x: 21.8, y: 20.8, shape: "wide" },
  { source: 13, x: 78.3, y: 20.8, shape: "wide" },
  { source: 14, x: 22, y: 10.5, shape: "wide" },
  { source: 15, x: 78.1, y: 10.5, shape: "wide" },
  { source: 16, x: 28.6, y: 27.8, compact: true },
  { source: 17, x: 71, y: 27.8, compact: true },
  { source: 18, x: 35.6, y: 56.1, shape: "wide" },
  { source: 19, x: 64.4, y: 56.1, shape: "wide" },
  { source: 20, x: 50, y: 55.5, shape: "ps" },
  { source: TOUCHPAD_SOURCE, x: 50, y: 32.5, shape: "touchpad" },
  { source: 22, x: 50, y: 62.2, shape: "mute" },
  { source: 23, x: 35.6, y: 70.6, shape: "wide" },
  { source: 24, x: 64.4, y: 70.6, shape: "wide" },
  { source: 25, x: 32.5, y: 89, shape: "paddle" },
  { source: 26, x: 67.5, y: 89, shape: "paddle" },
];

export function RemapPage({ bridge, initialSource = 8 }: RemapPageProps) {
  const { t } = useTranslation();
  const [selectedSource, setSelectedSource] = useState(initialSource);
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [isPickingTarget, setIsPickingTarget] = useState(false);
  const [controllerModel, setControllerModel] = useState<ControllerModel>("dualsense");
  const isDualSenseEdge = controllerModel === "dualsense-edge";
  const controllerHotspots = isDualSenseEdge ? DUALSENSE_EDGE_HOTSPOTS : DUALSENSE_HOTSPOTS;
  const visibleSourceCount = isDualSenseEdge ? BUTTON_SOURCE_COUNT : DUALSENSE_BUTTON_SOURCE_COUNT;
  const supportsZones = bridge.buttonRemap.length === REMAP_SLOT_COUNT;
  const supportsStick = bridge.stickRemap !== null;
  const isZone = selectedSource >= BUTTON_REMAP_COUNT && selectedSource < STICK_REMAP_SOURCE_START;
  const isStick = selectedSource >= STICK_REMAP_SOURCE_START;
  const stickIndex = isStick ? selectedSource - STICK_REMAP_SOURCE_START : -1;
  const selectedHotspot = isZone
    ? TOUCHPAD_SOURCE
    : isStick
      ? stickIndex < 4
        ? LEFT_STICK_SOURCE
        : RIGHT_STICK_SOURCE
      : selectedSource;
  const isTouchpadSelected = selectedHotspot === TOUCHPAD_SOURCE;
  const isStickGroupSelected =
    selectedHotspot === LEFT_STICK_SOURCE || selectedHotspot === RIGHT_STICK_SOURCE;
  const activeStickSide = selectedHotspot === RIGHT_STICK_SOURCE ? 1 : 0;
  const zoneIndex = isZone ? (selectedSource - BUTTON_REMAP_COUNT) % TOUCHPAD_ZONES.length : 0;
  const eventIndex = isZone ? Math.floor((selectedSource - BUTTON_REMAP_COUNT) / TOUCHPAD_ZONES.length) : 0;
  const selectedStickSlot = isStick && bridge.stickRemap ? bridge.stickRemap[stickIndex] ?? null : null;
  const [thresholdDraft, setThresholdDraft] = useState(String(STICK_REMAP_THRESHOLD_DEFAULT));
  const defaultTarget = isStick ? BUTTON_DISABLE_ID : DEFAULT_BUTTON_REMAP[selectedSource];
  const selectedTarget = isStick
    ? (selectedStickSlot?.target ?? BUTTON_DISABLE_ID)
    : (bridge.buttonRemap[selectedSource] ?? defaultTarget);
  const isSelectedModified = isStick
    ? Boolean(selectedStickSlot && !isStickRemapSlotDefault(selectedStickSlot))
    : selectedTarget !== defaultTarget;
  const isBusy = bridge.operation !== null;
  const canEdit = bridge.isConnected && !isBusy;
  const targetButtons = useMemo(
    () => [...Array.from({ length: visibleSourceCount }, (_, target) => target), BUTTON_DISABLE_ID],
    [visibleSourceCount],
  );
  const changedMappings = useMemo(() => {
    const buttonChanges = bridge.buttonRemap
      .map((target, source) => ({ source, target, detail: null as string | null }))
      .filter(({ source, target }) =>
        (source < visibleSourceCount || source >= BUTTON_REMAP_COUNT) && target !== DEFAULT_BUTTON_REMAP[source],
      );
    const stickChanges = (bridge.stickRemap ?? [])
      .map((slot, index) => ({
        source: STICK_REMAP_SOURCE_START + index,
        target: slot.target,
        detail: slot.hold ? `${slot.threshold}% · ${t("remap.stickModeHold")}` : `${slot.threshold}%`,
      }))
      .filter(({ target }) => target !== BUTTON_DISABLE_ID);
    return [...buttonChanges, ...stickChanges];
  }, [bridge.buttonRemap, bridge.stickRemap, t, visibleSourceCount]);
  const hasAnyResettableChanges =
    changedMappings.length > 0 ||
    Boolean(bridge.stickRemap?.some((slot) => !isStickRemapSlotDefault(slot)));

  useEffect(() => {
    if (bridge.isConnected && bridge.controllerModel) {
      setControllerModel(bridge.controllerModel);
    }
  }, [bridge.controllerModel, bridge.isConnected]);

  useEffect(() => {
    setHighlightedSource(null);
    setIsPickingTarget(false);
    setSelectedSource((current) => {
      if (current < visibleSourceCount) return current;
      if (supportsZones && current >= BUTTON_REMAP_COUNT && current < STICK_REMAP_SOURCE_START) return current;
      if (supportsStick && current >= STICK_REMAP_SOURCE_START) return current;
      return 8;
    });
  }, [visibleSourceCount, supportsZones, supportsStick]);

  useEffect(() => {
    if (selectedStickSlot) {
      setThresholdDraft(String(selectedStickSlot.threshold));
    }
  }, [selectedStickSlot?.threshold, stickIndex]);

  // Picking writes straight to the device, so a disconnect or a pending
  // operation leaves the mode instead of swallowing clicks on the artwork.
  useEffect(() => {
    if (!canEdit) {
      setIsPickingTarget(false);
    }
  }, [canEdit]);

  useEffect(() => {
    if (!isPickingTarget) {
      return;
    }
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsPickingTarget(false);
      }
    };
    window.addEventListener("keydown", cancelOnEscape);
    return () => window.removeEventListener("keydown", cancelOnEscape);
  }, [isPickingTarget]);

  const buttonLabel = (button: number) => {
    if (button < BUTTON_REMAP_COUNT) return t(`buttons.${BUTTON_TRANSLATION_KEYS[button]}`);
    if (button >= STICK_REMAP_SOURCE_START) {
      const key = STICK_TRIGGER_TRANSLATION_KEYS[button - STICK_REMAP_SOURCE_START];
      return t(`buttons.${key}`);
    }
    const slot = button - BUTTON_REMAP_COUNT;
    const event = TOUCHPAD_EVENTS[Math.floor(slot / TOUCHPAD_ZONES.length)];
    const zone = TOUCHPAD_ZONES[slot % TOUCHPAD_ZONES.length];
    return `${t(`remap.${event}`)} · ${t(`remap.${zone}`)}`;
  };
  const targetLabel = (target: number) =>
    (isZone || isStick) && target === BUTTON_DISABLE_ID ? t("remap.unassigned") : buttonLabel(target);

  const selectSource = (source: number) => {
    setIsPickingTarget(false);
    setSelectedSource(source);
  };

  const applyTarget = (target: number) => {
    if (isStick) {
      bridge.setStickRemap(stickIndex, { target });
      return;
    }
    bridge.setButtonRemap(selectedSource, target);
  };

  const restoreSelected = () => {
    if (isStick) {
      bridge.setStickRemap(stickIndex, {
        target: BUTTON_DISABLE_ID,
        threshold: STICK_REMAP_THRESHOLD_DEFAULT,
        hold: false,
      });
      return;
    }
    bridge.setButtonRemap(selectedSource, defaultTarget);
  };

  // While picking, a hotspot chooses the mapped output for the source being
  // edited rather than switching which source is being edited.
  const handleHotspotClick = (source: number) => {
    if (!isPickingTarget) {
      setSelectedSource(source);
      return;
    }
    applyTarget(source);
    setIsPickingTarget(false);
  };

  return (
    <Paper component="section" className="feature-page remap-page">
      <div className="feature-page-header">
        <div className="feature-page-title">
          <span className="feature-page-icon" aria-hidden="true">
            <Gamepad2 size={20} />
          </span>
          <div>
            <h2>{t("remap.title")}</h2>
            <p>{t("remap.description")}</p>
          </div>
        </div>
        <div className="feature-page-actions">
          <Button
            type="button"
            variant="outlined"
            onClick={bridge.readButtonSettings}
            disabled={!bridge.client || isBusy}
          >
            <RefreshCw size={16} />
            {t("common.read")}
          </Button>
          <Button
            type="button"
            variant="text"
            onClick={bridge.resetButtonRemap}
            disabled={!canEdit || !hasAnyResettableChanges}
          >
            <RotateCcw size={16} />
            {t("remap.resetAll")}
          </Button>
          <Button
            type="button"
            onClick={bridge.saveButtonRemap}
            disabled={!bridge.isConnected || isBusy || !bridge.isButtonRemapDirty}
          >
            <Save size={16} />
            {t("common.save")}
          </Button>
        </div>
      </div>

      <div className="feature-page-content">
        <div className="remap-workspace">
          <section className="controller-card" aria-labelledby="controller-visual-title">
            <div className="controller-card-heading">
              <div>
                <h3 id="controller-visual-title">
                  {t(isDualSenseEdge ? "remap.controllerTitleEdge" : "remap.controllerTitle")}
                </h3>
                <p>
                  {isPickingTarget
                    ? t("remap.pickTargetPrompt", { button: buttonLabel(selectedSource) })
                    : t("remap.controllerHint")}
                </p>
              </div>
              <div className="controller-card-tools">
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  className="controller-model-tabs"
                  aria-label={t("remap.controllerModel")}
                  value={controllerModel}
                  onChange={(_, value) => value && setControllerModel(value)}
                >
                  <ToggleButton value="dualsense">DualSense</ToggleButton>
                  <ToggleButton value="dualsense-edge">DualSense Edge</ToggleButton>
                </ToggleButtonGroup>
                <span className={`mapping-count${changedMappings.length > 0 ? " has-changes" : ""}`}>
                  {t("remap.changedCount", { count: changedMappings.length })}
                </span>
              </div>
            </div>

            <div
              className={`controller-visual${isDualSenseEdge ? " dualsense-edge" : ""}${isPickingTarget ? " picking" : ""}`}
            >
              <DualSenseArtwork
                model={controllerModel}
                selectedSource={selectedHotspot}
                highlightedSource={highlightedSource}
                targetSource={isPickingTarget ? selectedTarget : null}
              />
              {controllerHotspots.map(({ source, x, y, compact, shape, direction, span, arm }) => {
                const changed =
                  bridge.buttonRemap[source] !== source ||
                  (source === TOUCHPAD_SOURCE &&
                    changedMappings.some(
                      (mapping) =>
                        mapping.source >= BUTTON_REMAP_COUNT &&
                        mapping.source < STICK_REMAP_SOURCE_START,
                    )) ||
                  (source === LEFT_STICK_SOURCE &&
                    Boolean(bridge.stickRemap?.slice(0, 4).some((slot) => slot.target !== BUTTON_DISABLE_ID))) ||
                  (source === RIGHT_STICK_SOURCE &&
                    Boolean(bridge.stickRemap?.slice(4, 8).some((slot) => slot.target !== BUTTON_DISABLE_ID)));
                const isEdgeTouchpad = isDualSenseEdge && source === TOUCHPAD_SOURCE;
                const hasHitArea = isEdgeTouchpad || shape === "dpad";
                return (
                  <button
                    key={source}
                    type="button"
                    className={`controller-hotspot${compact ? " compact" : ""}${shape ? ` ${shape}` : ""}${direction ? ` dpad-${direction}` : ""}${isEdgeTouchpad ? " edge-touchpad" : ""}${changed ? " modified" : ""}`}
                    style={
                      {
                        left: `${x}%`,
                        top: `${y}%`,
                        ...(span === undefined
                          ? null
                          : { "--dpad-span": `${span}%`, "--dpad-arm": `${arm}%` }),
                      } as CSSProperties
                    }
                    data-source={source}
                    aria-label={t(
                      isPickingTarget ? "remap.pickTargetButton" : "remap.selectButton",
                      { button: buttonLabel(source) },
                    )}
                    aria-pressed={
                      isPickingTarget ? selectedTarget === source : selectedHotspot === source
                    }
                    title={buttonLabel(source)}
                    onClick={() => handleHotspotClick(source)}
                    onPointerEnter={() => setHighlightedSource(source)}
                    onPointerLeave={() => setHighlightedSource(null)}
                    onFocus={() => setHighlightedSource(source)}
                    onBlur={() => setHighlightedSource(null)}
                  >
                    {hasHitArea ? (
                      <span className="controller-hotspot-hit-area" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="controller-artwork-credit">
              {t("remap.modelCredit")}{" "}
              <a
                href="https://github.com/daidr/dualsense-tester"
                target="_blank"
                rel="noopener noreferrer"
              >
                dualsense-tester
              </a>
            </p>
          </section>

          <aside
            className="remap-editor"
            aria-label={`${t("remap.sourceButton")}: ${buttonLabel(selectedSource)}`}
          >
            {isTouchpadSelected && supportsZones ? (
              <section className="touchpad-remap" aria-label={t("remap.zones")}>
                <div className="touchpad-remap-heading">
                  <h3><Touchpad size={17} aria-hidden="true" />{t("remap.zones")}</h3>
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    className="controller-model-tabs"
                    aria-label={t("remap.zones")}
                    value={TOUCHPAD_EVENTS[eventIndex]}
                    onChange={(_, value) => {
                      if (value === null) return;
                      const index = TOUCHPAD_EVENTS.findIndex((event) => event === value);
                      selectSource(BUTTON_REMAP_COUNT + index * TOUCHPAD_ZONES.length + zoneIndex);
                    }}
                  >
                    {TOUCHPAD_EVENTS.map((event) => (
                      <ToggleButton key={event} value={event}>{t(`remap.${event}`)}</ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </div>
                <div className="choice-grid touchpad-zone-grid">
                  {TOUCHPAD_ZONES.map((zone, index) => {
                    const source = BUTTON_REMAP_COUNT + eventIndex * TOUCHPAD_ZONES.length + index;
                    const target = bridge.buttonRemap[source];
                    const assigned = target !== BUTTON_DISABLE_ID;
                    const label = assigned ? buttonLabel(target) : t("remap.unassigned");
                    return (
                      <ButtonBase
                        key={source}
                        className={`touchpad-zone-card${assigned ? " assigned" : ""}`}
                        aria-label={`${buttonLabel(source)}: ${label}`}
                        aria-pressed={selectedSource === source}
                        onClick={() => selectSource(source)}
                      >
                        <span className="touchpad-zone-name">{t(`remap.${zone}`)}</span>
                        <strong className="touchpad-zone-target">{assigned ? label : "–"}</strong>
                      </ButtonBase>
                    );
                  })}
                </div>
              </section>
            ) : null}
            {isTouchpadSelected && !supportsZones ? (
              <p className="empty-copy">{t("remap.zonesUnavailable")}</p>
            ) : null}
            {isStickGroupSelected && supportsStick && bridge.stickRemap ? (
              <section className="stick-remap" aria-label={t("remap.stickDirections")}>
                <div className="touchpad-remap-heading">
                  <h3>
                    <Joystick size={17} aria-hidden="true" />
                    {t("remap.stickDirections")}
                  </h3>
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    className="controller-model-tabs"
                    aria-label={t("remap.stickDirections")}
                    value={activeStickSide}
                    onChange={(_, value) => {
                      if (value === null) return;
                      const nextSide = Number(value);
                      if (isStick) {
                        selectSource(STICK_REMAP_SOURCE_START + nextSide * 4 + (stickIndex % 4));
                      } else {
                        selectSource(nextSide === 0 ? LEFT_STICK_SOURCE : RIGHT_STICK_SOURCE);
                      }
                    }}
                  >
                    <ToggleButton value={0}>{t("remap.leftStick")}</ToggleButton>
                    <ToggleButton value={1}>{t("remap.rightStick")}</ToggleButton>
                  </ToggleButtonGroup>
                </div>
                <div className="stick-direction-grid">
                  {STICK_DIRECTION_KEYS.map((dirKey, dirIndex) => {
                    const index = activeStickSide * 4 + dirIndex;
                    const source = STICK_REMAP_SOURCE_START + index;
                    const slot = bridge.stickRemap![index];
                    const assigned = slot.target !== BUTTON_DISABLE_ID;
                    const label = assigned ? buttonLabel(slot.target) : t("remap.unassigned");
                    return (
                      <ButtonBase
                        key={source}
                        className={`touchpad-zone-card stick-direction-card stick-area-${STICK_DIRECTION_AREAS[dirIndex]}${assigned ? " assigned" : ""}`}
                        aria-label={`${buttonLabel(source)}: ${label}${assigned ? ` (${slot.threshold}%)` : ""}`}
                        aria-pressed={selectedSource === source}
                        onClick={() => selectSource(source)}
                      >
                        <span className="touchpad-zone-name">{t(`remap.${dirKey}`)}</span>
                        <strong className="touchpad-zone-target">
                          {assigned ? `${label} · ${slot.threshold}%` : "–"}
                        </strong>
                      </ButtonBase>
                    );
                  })}
                  {(() => {
                    const pressSource = activeStickSide === 0 ? LEFT_STICK_SOURCE : RIGHT_STICK_SOURCE;
                    const pressTarget = bridge.buttonRemap[pressSource] ?? pressSource;
                    const pressModified = pressTarget !== pressSource;
                    return (
                      <ButtonBase
                        className={`touchpad-zone-card stick-direction-card stick-area-press${pressModified ? " assigned" : ""}`}
                        aria-label={`${buttonLabel(pressSource)}: ${buttonLabel(pressTarget)}`}
                        aria-pressed={selectedSource === pressSource}
                        onClick={() => selectSource(pressSource)}
                      >
                        <span className="touchpad-zone-name">{t("remap.stickPress")}</span>
                        <strong className="touchpad-zone-target">{buttonLabel(pressTarget)}</strong>
                      </ButtonBase>
                    );
                  })()}
                </div>
              </section>
            ) : null}
            {isStickGroupSelected && !supportsStick ? (
              <p className="empty-copy">{t("remap.stickUnavailable")}</p>
            ) : null}
            <div
              className={`mapping-flow${isSelectedModified ? " modified" : ""}`}
              aria-label={t("remap.mappingPreview")}
            >
              <div className="mapping-flow-node">
                <span className="mapping-flow-caption">{t("remap.sourceButton")}</span>
                <strong>{buttonLabel(selectedSource)}</strong>
              </div>
              <span className="mapping-flow-arrow" aria-hidden="true">
                <ArrowRight size={16} />
              </span>
              <div className="mapping-flow-node target">
                <span className="mapping-flow-caption">{t("remap.targetButton")}</span>
                <strong>{targetLabel(selectedTarget)}</strong>
              </div>
            </div>

            <div className="remap-editor-card">
              <label className="field-label" htmlFor="remap-target">
                {t("remap.targetButton")}
              </label>
              <div className="remap-target-field">
                <div className="select-shell">
                  <Select
                    fullWidth
                    size="small"
                    inputProps={{ id: "remap-target", "aria-label": t("remap.targetButton") }}
                    value={selectedTarget}
                    disabled={!canEdit}
                    onChange={(event) => applyTarget(Number(event.target.value))}
                  >
                    {targetButtons.map((target) => (
                      <MenuItem key={target} value={target}>
                        <Ds5ButtonOption
                          buttonId={target}
                          label={targetLabel(target)}
                          suffix={target === defaultTarget ? ` · ${t("remap.default")}` : undefined}
                        />
                      </MenuItem>
                    ))}
                  </Select>
                </div>
                <Button
                  type="button"
                  variant={isPickingTarget ? "contained" : "outlined"}
                  aria-pressed={isPickingTarget}
                  disabled={!canEdit}
                  onClick={() => setIsPickingTarget((current) => !current)}
                >
                  <Crosshair size={16} />
                  {t(isPickingTarget ? "remap.pickTargetCancel" : "remap.pickTarget")}
                </Button>
              </div>
              {isPickingTarget ? (
                <p className="remap-pick-hint" role="status">
                  {t("remap.pickTargetHint", { button: buttonLabel(selectedSource) })}
                </p>
              ) : null}

              {isStick && selectedStickSlot ? (
                <>
                  <div className="stick-threshold-field">
                    <div className="stick-threshold-header">
                      <label className="field-label" htmlFor="stick-threshold-input">
                        {t("remap.stickThreshold")}
                      </label>
                      <span className="stick-threshold-value">{selectedStickSlot.threshold}%</span>
                    </div>
                    <div className="stick-threshold-controls">
                      <Slider
                        size="small"
                        min={STICK_REMAP_THRESHOLD_MIN}
                        max={STICK_REMAP_THRESHOLD_MAX}
                        step={1}
                        marks={STICK_THRESHOLD_MARKS}
                        value={selectedStickSlot.threshold}
                        disabled={!canEdit}
                        valueLabelDisplay="auto"
                        valueLabelFormat={(value) => `${value}%`}
                        aria-label={t("remap.stickThreshold")}
                        onChange={(_, value) => {
                          const nextValue = Array.isArray(value) ? value[0] : value;
                          bridge.setStickRemap(stickIndex, { threshold: nextValue });
                        }}
                      />
                      <TextField
                        id="stick-threshold-input"
                        type="number"
                        size="small"
                        className="stick-threshold-number"
                        value={thresholdDraft}
                        disabled={!canEdit}
                        slotProps={{
                          htmlInput: {
                            min: STICK_REMAP_THRESHOLD_MIN,
                            max: STICK_REMAP_THRESHOLD_MAX,
                            step: 1,
                            "aria-label": t("remap.stickThreshold"),
                          },
                          input: {
                            endAdornment: <InputAdornment position="end">%</InputAdornment>,
                          },
                        }}
                        onChange={(event) => {
                          const raw = event.target.value;
                          setThresholdDraft(raw);
                          const parsed = Number(raw);
                          if (
                            raw.trim() !== "" &&
                            Number.isFinite(parsed) &&
                            parsed >= STICK_REMAP_THRESHOLD_MIN &&
                            parsed <= STICK_REMAP_THRESHOLD_MAX
                          ) {
                            bridge.setStickRemap(stickIndex, { threshold: Math.round(parsed) });
                          }
                        }}
                        onBlur={() => {
                          const parsed = Number(thresholdDraft);
                          if (thresholdDraft.trim() !== "" && Number.isFinite(parsed)) {
                            const clamped = Math.min(
                              STICK_REMAP_THRESHOLD_MAX,
                              Math.max(STICK_REMAP_THRESHOLD_MIN, Math.round(parsed)),
                            );
                            bridge.setStickRemap(stickIndex, { threshold: clamped });
                            setThresholdDraft(String(clamped));
                          } else {
                            setThresholdDraft(String(selectedStickSlot.threshold));
                          }
                        }}
                      />
                    </div>
                    <p className="stick-setting-hint">{t("remap.stickThresholdHint")}</p>
                  </div>

                  <div className="stick-mode-field">
                    <span className="field-label">{t("remap.stickTriggerMode")}</span>
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      fullWidth
                      className="controller-model-tabs"
                      aria-label={t("remap.stickTriggerMode")}
                      value={selectedStickSlot.hold ? "hold" : "pulse"}
                      disabled={!canEdit}
                      onChange={(_, value) => {
                        if (value === null) return;
                        bridge.setStickRemap(stickIndex, { hold: value === "hold" });
                      }}
                    >
                      <ToggleButton value="pulse">{t("remap.stickModePulse")}</ToggleButton>
                      <ToggleButton value="hold">{t("remap.stickModeHold")}</ToggleButton>
                    </ToggleButtonGroup>
                    <p className="stick-setting-hint">
                      {t(selectedStickSlot.hold ? "remap.stickModeHoldHint" : "remap.stickModePulseHint")}
                    </p>
                  </div>
                </>
              ) : null}

              <Button
                type="button"
                variant="outlined"
                fullWidth
                disabled={!canEdit || !isSelectedModified}
                onClick={restoreSelected}
              >
                <RotateCcw size={16} />
                {t("remap.restoreButton")}
              </Button>
            </div>

            <div className="mapping-list-section">
              <div className="mapping-list-heading">
                <h3>{t("remap.modifiedTitle")}</h3>
                <span className="mapping-list-badge">{changedMappings.length}</span>
              </div>
              {changedMappings.length === 0 ? (
                <p className="empty-copy">{t("remap.noChanges")}</p>
              ) : (
                <div className="mapping-list">
                  {changedMappings.map(({ source, target, detail }) => (
                    <ButtonBase
                      key={source}
                      className="mapping-list-item"
                      aria-current={selectedSource === source ? "true" : undefined}
                      onClick={() => selectSource(source)}
                    >
                      <span className="mapping-list-source">
                        {buttonLabel(source)}
                        {detail ? <small className="mapping-list-detail">{detail}</small> : null}
                      </span>
                      <ArrowRight size={14} aria-hidden="true" />
                      <strong className="mapping-list-target">{buttonLabel(target)}</strong>
                    </ButtonBase>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </Paper>
  );
}
