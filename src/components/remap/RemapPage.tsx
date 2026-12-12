import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, Crosshair, Gamepad2, RefreshCw, RotateCcw, Save, Touchpad } from "lucide-react";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Select from "@mui/material/Select";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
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
  TOUCHPAD_EVENTS,
  TOUCHPAD_ZONES,
} from "@/protocol/buttons";

interface RemapPageProps {
  bridge: UseDs5BridgeResult;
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

const TOUCHPAD_SOURCE = 21;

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

export function RemapPage({ bridge }: RemapPageProps) {
  const { t } = useTranslation();
  const [selectedSource, setSelectedSource] = useState(8);
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [isPickingTarget, setIsPickingTarget] = useState(false);
  const [controllerModel, setControllerModel] = useState<ControllerModel>("dualsense");
  const isDualSenseEdge = controllerModel === "dualsense-edge";
  const controllerHotspots = isDualSenseEdge ? DUALSENSE_EDGE_HOTSPOTS : DUALSENSE_HOTSPOTS;
  const visibleSourceCount = isDualSenseEdge ? BUTTON_SOURCE_COUNT : DUALSENSE_BUTTON_SOURCE_COUNT;
  const supportsZones = bridge.buttonRemap.length === REMAP_SLOT_COUNT;
  const isZone = selectedSource >= BUTTON_REMAP_COUNT;
  const selectedHotspot = isZone ? TOUCHPAD_SOURCE : selectedSource;
  const isTouchpadSelected = selectedHotspot === TOUCHPAD_SOURCE;
  const zoneIndex = isZone ? (selectedSource - BUTTON_REMAP_COUNT) % TOUCHPAD_ZONES.length : 0;
  const eventIndex = isZone ? Math.floor((selectedSource - BUTTON_REMAP_COUNT) / TOUCHPAD_ZONES.length) : 0;
  const defaultTarget = DEFAULT_BUTTON_REMAP[selectedSource];
  const selectedTarget = bridge.buttonRemap[selectedSource] ?? defaultTarget;
  const isBusy = bridge.operation !== null;
  const canEdit = bridge.isConnected && !isBusy;
  const targetButtons = useMemo(
    () => [...Array.from({ length: visibleSourceCount }, (_, target) => target), BUTTON_DISABLE_ID],
    [visibleSourceCount],
  );
  const changedMappings = useMemo(
    () =>
      bridge.buttonRemap
        .map((target, source) => ({ source, target }))
        .filter(({ source, target }) =>
          (source < visibleSourceCount || source >= BUTTON_REMAP_COUNT) && target !== DEFAULT_BUTTON_REMAP[source],
        ),
    [bridge.buttonRemap, visibleSourceCount],
  );

  useEffect(() => {
    if (bridge.isConnected && bridge.controllerModel) {
      setControllerModel(bridge.controllerModel);
    }
  }, [bridge.controllerModel, bridge.isConnected]);

  useEffect(() => {
    setHighlightedSource(null);
    setIsPickingTarget(false);
    setSelectedSource((current) =>
      current < visibleSourceCount || (supportsZones && current >= BUTTON_REMAP_COUNT) ? current : 8,
    );
  }, [visibleSourceCount, supportsZones]);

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
    const slot = button - BUTTON_REMAP_COUNT;
    const event = TOUCHPAD_EVENTS[Math.floor(slot / TOUCHPAD_ZONES.length)];
    const zone = TOUCHPAD_ZONES[slot % TOUCHPAD_ZONES.length];
    return `${t(`remap.${event}`)} · ${t(`remap.${zone}`)}`;
  };
  const targetLabel = (target: number) =>
    isZone && target === BUTTON_DISABLE_ID ? t("remap.unassigned") : buttonLabel(target);

  const selectSource = (source: number) => {
    setIsPickingTarget(false);
    setSelectedSource(source);
  };

  // While picking, a hotspot chooses the mapped output for the source being
  // edited rather than switching which source is being edited.
  const handleHotspotClick = (source: number) => {
    if (!isPickingTarget) {
      setSelectedSource(source);
      return;
    }
    bridge.setButtonRemap(selectedSource, source);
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
            disabled={!canEdit || changedMappings.length === 0}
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
                const changed = bridge.buttonRemap[source] !== source ||
                  (source === TOUCHPAD_SOURCE && changedMappings.some((mapping) => mapping.source >= BUTTON_REMAP_COUNT));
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
            <div
              className={`mapping-flow${selectedTarget !== defaultTarget ? " modified" : ""}`}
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
                    onChange={(event) =>
                      bridge.setButtonRemap(selectedSource, Number(event.target.value))
                    }
                  >
                    {targetButtons.map((target) => (
                      <MenuItem key={target} value={target}>
                        {targetLabel(target)}{target === defaultTarget ? ` · ${t("remap.default")}` : ""}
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

              <Button
                type="button"
                variant="outlined"
                fullWidth
                disabled={!canEdit || selectedTarget === defaultTarget}
                onClick={() => bridge.setButtonRemap(selectedSource, defaultTarget)}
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
                  {changedMappings.map(({ source, target }) => (
                    <ButtonBase
                      key={source}
                      className="mapping-list-item"
                      aria-current={selectedSource === source ? "true" : undefined}
                      onClick={() => selectSource(source)}
                    >
                      <span className="mapping-list-source">{buttonLabel(source)}</span>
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
