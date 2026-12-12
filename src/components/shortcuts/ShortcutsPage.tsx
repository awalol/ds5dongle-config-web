import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BluetoothOff,
  CircleHelp,
  Gamepad2,
  Keyboard,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Volume2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";
import Switch from "@mui/material/Switch";
import Select from "@mui/material/Select";
import type { UseDs5BridgeResult } from "@/hooks/useDs5Bridge";
import {
  SHORTCUT_ACTION_BT_DISCONNECT,
  SHORTCUT_ACTION_CONSUMER,
  SHORTCUT_ACTION_KEYBOARD,
  SHORTCUT_COUNT,
  SHORTCUT_FLAG_DOUBLE_TAP,
  SHORTCUT_FLAG_HOLD,
  SHORTCUT_FLAG_MODIFIER_HOLD,
  SHORTCUT_TRIGGER_DOUBLE_TAP,
  SHORTCUT_TRIGGER_TAP,
  SHORTCUT_TRIGGER_IDS,
  ShortcutSlot,
  canChordTriggers,
  createDisabledShortcut,
  isStickTrigger,
  shortcutTriggerTranslationKey,
  isShortcutDisabled,
  isShortcutSlotValid,
} from "@/protocol/buttons";
import {
  CONSUMER_OPTIONS,
  KEY_OPTIONS,
  MODIFIER_OPTIONS,
  consumerLabel,
  keyLabel,
} from "@/protocol/shortcutCatalog";

import {
  type TriggerGesture, getGesture, isChordGesture, isHoldGesture,
  setGesture, captureTrigger, validSecondTrigger,
} from "@/protocol/shortcutGestures";

interface ShortcutsPageProps {
  bridge: UseDs5BridgeResult;
}

/** A trigger is one button, or a chord of two. */
const MAX_TRIGGER_BUTTONS = 2;
/** Must match the firmware's SHORTCUT_LEARNING_WINDOW_MS. */
const LEARNING_WINDOW_MS = 5_000;

export function ShortcutsPage({ bridge }: ShortcutsPageProps) {
  const { t } = useTranslation();
  const gestureHintId = useId();
  const validationId = useId();
  const fieldLabelId = useId();
  const modifierHoldSwitchId = useId();
  const { setShortcut, startShortcutLearning, subscribeControllerButtons } = bridge;
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [capturedButtons, setCapturedButtons] = useState<number[]>([]);
  const [captureNeedsPair, setCaptureNeedsPair] = useState(false);
  const captureRef = useRef<number[]>([]);
  const commitCaptureRef = useRef<(buttons: readonly number[]) => void>(() => {});
  const learningTimerRef = useRef<number | undefined>(undefined);
  const selectedSlot = bridge.shortcuts[selectedSlotIndex] ?? createDisabledShortcut();
  const isBusy = bridge.operation !== null;
  const enabledCount = bridge.shortcuts.filter((shortcut) => !isShortcutDisabled(shortcut)).length;
  const allDisabled = enabledCount === 0;
  const allSlotsValid = bridge.shortcuts.every(
    (shortcut) => isShortcutDisabled(shortcut) || isShortcutSlotValid(shortcut),
  );
  const gesture = isShortcutDisabled(selectedSlot) ? "tap" : getGesture(selectedSlot);
  const modifierHold = gesture === "modifierHold";
  const holdChord = gesture === "holdChord" || modifierHold;
  const displayedGesture = modifierHold ? "holdChord" : gesture;
  const missingModifiers = modifierHold && selectedSlot.payload[0] === 0;
  const missingKey = modifierHold && selectedSlot.payload[1] < 0x04;
  const keyboardInterfaceEnabled = bridge.draft.enableKeyboard || bridge.draft.enableWake;
  const selectedKey = selectedSlot.payload[1];
  const keyOptions = useMemo(
    () =>
      KEY_OPTIONS.some((option) => option.value === selectedKey)
        ? KEY_OPTIONS
        : [...KEY_OPTIONS, { value: selectedKey, label: keyLabel(selectedKey) }],
    [selectedKey],
  );
  const selectedConsumerUsage = selectedSlot.payload[0] | (selectedSlot.payload[1] << 8);
  const consumerOptions = useMemo(
    () =>
      CONSUMER_OPTIONS.some((option) => option.value === selectedConsumerUsage)
        ? CONSUMER_OPTIONS
        : [...CONSUMER_OPTIONS, { value: selectedConsumerUsage, label: consumerLabel(selectedConsumerUsage) }],
    [selectedConsumerUsage],
  );

  const buttonLabel = (button: number) => t(`buttons.${shortcutTriggerTranslationKey(button)}`);

  // Buttons and analog stick directions, grouped so the stick entries are easy to find.
  const triggerOptions = (triggers: readonly number[]) => {
    const groups = [
      { label: t("shortcuts.triggerGroupButtons"), items: triggers.filter((id) => !isStickTrigger(id)) },
      { label: t("shortcuts.triggerGroupSticks"), items: triggers.filter(isStickTrigger) },
    ];
    return groups
      .filter((group) => group.items.length > 0)
      .map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.items.map((button) => (
            <option key={button} value={button}>
              {buttonLabel(button)}
            </option>
          ))}
        </optgroup>
      ));
  };

  const triggerSummary = (shortcut: ShortcutSlot) => {
    if (isShortcutDisabled(shortcut)) {
      return t("shortcuts.empty");
    }
    const holdLabel = shortcut.flags & SHORTCUT_FLAG_HOLD ? ` · ${t("shortcuts.gestures.hold")}` : "";
    const first = buttonLabel(shortcut.triggerA);
    if (shortcut.flags & SHORTCUT_FLAG_MODIFIER_HOLD) {
      return t("shortcuts.modifierHoldSummary", { first, second: buttonLabel(shortcut.triggerB) });
    }
    if (shortcut.triggerB === SHORTCUT_TRIGGER_TAP) {
      return first + holdLabel;
    }
    if (shortcut.triggerB === SHORTCUT_TRIGGER_DOUBLE_TAP) {
      return `${first} ×2`;
    }
    return `${first} + ${buttonLabel(shortcut.triggerB)}${shortcut.flags & SHORTCUT_FLAG_DOUBLE_TAP ? " ×2" : ""}${holdLabel}`;
  };

  const actionSummary = (shortcut: ShortcutSlot) => {
    if (isShortcutDisabled(shortcut)) {
      return t("shortcuts.addHint");
    }
    if (shortcut.action === SHORTCUT_ACTION_BT_DISCONNECT) {
      return t("shortcuts.actions.disconnect");
    }
    if (shortcut.action === SHORTCUT_ACTION_CONSUMER) {
      return consumerLabel(shortcut.payload[0] | (shortcut.payload[1] << 8));
    }

    const modifiers = MODIFIER_OPTIONS.filter(({ value }) => shortcut.payload[0] & value).map(
      ({ label }) => label,
    );
    if (shortcut.payload[1]) {
      modifiers.push(keyLabel(shortcut.payload[1]));
    }
    return modifiers.join(" + ") || t("shortcuts.invalid");
  };

  const updateSelectedSlot = (next: ShortcutSlot) => {
    bridge.setShortcut(selectedSlotIndex, next);
  };

  const updateGesture = (nextGesture: TriggerGesture) => {
    setIsListening(false);
    setCaptureNeedsPair(false);
    updateSelectedSlot(setGesture(selectedSlot, nextGesture));
  };

  const updateTriggerA = (triggerA: number) => {
    const next = { ...selectedSlot, triggerA };
    if (isChordGesture(gesture)) {
      next.triggerB = validSecondTrigger(triggerA, selectedSlot.triggerB);
    }
    updateSelectedSlot(next);
  };

  const updateAction = (action: number) => {
    if (action === SHORTCUT_ACTION_CONSUMER) {
      const usage = CONSUMER_OPTIONS[1].value;
      updateSelectedSlot({
        ...selectedSlot,
        action,
        payload: [usage & 0xff, usage >> 8, 0],
      });
      return;
    }
    if (action === SHORTCUT_ACTION_BT_DISCONNECT) {
      updateSelectedSlot({ ...selectedSlot, action, payload: [0, 0, 0] });
      return;
    }
    updateSelectedSlot({
      ...selectedSlot,
      action: SHORTCUT_ACTION_KEYBOARD,
      payload: selectedSlot.action === SHORTCUT_ACTION_KEYBOARD ? selectedSlot.payload : [0x08, 0x0a, 0],
    });
  };

  // The slot the capture writes into changes between renders, so the effect
  // below reaches the current version through a ref instead of resubscribing
  // (and losing the buttons captured so far) on every keystroke.
  const commitCapture = useCallback(
    (buttons: readonly number[]) => {
      if (buttons.length === 0) return;
      const next = captureTrigger(selectedSlot, buttons);
      if (getGesture(selectedSlot) === "modifierHold" && next === selectedSlot) {
        setCaptureNeedsPair(true);
        return;
      }
      setCaptureNeedsPair(false);
      setShortcut(selectedSlotIndex, next);
    },
    [selectedSlot, selectedSlotIndex, setShortcut],
  );

  useEffect(() => {
    commitCaptureRef.current = commitCapture;
  }, [commitCapture]);

  useEffect(() => {
    if (!bridge.isConnected || isBusy) {
      setIsListening(false);
    }
  }, [bridge.isConnected, isBusy]);

  // The firmware pauses shortcut output for a fixed five-second window, so a
  // capture that outlives it would let the next press fire its own action.
  // The UI stops listening on the same schedule.
  useEffect(() => {
    if (!isListening) {
      return;
    }

    learningTimerRef.current = window.setTimeout(() => {
      if (modifierHold && captureRef.current.length === 1) setCaptureNeedsPair(true);
      setIsListening(false);
    }, LEARNING_WINDOW_MS);
    return () => {
      window.clearTimeout(learningTimerRef.current);
      learningTimerRef.current = undefined;
    };
  }, [isListening, modifierHold]);

  useEffect(() => {
    if (!isListening) {
      captureRef.current = [];
      setCapturedButtons((current) => (current.length === 0 ? current : []));
      return;
    }

    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsListening(false);
      }
    };
    window.addEventListener("keydown", cancelOnEscape);

    const unsubscribe = subscribeControllerButtons((pressed) => {
      const captured = captureRef.current;
      const added = pressed.filter((button) => canExtendCapture(captured, button));
      if (added.length > 0) {
        captured.push(...added.slice(0, MAX_TRIGGER_BUTTONS - captured.length));
        setCapturedButtons([...captured]);
      }

      // The chord is only complete once every button is back up, so holding a
      // second button still extends the capture.
      if (captured.length > 0 && pressed.length === 0) {
        commitCaptureRef.current(captured);
        setIsListening(false);
      }
    });

    return () => {
      window.removeEventListener("keydown", cancelOnEscape);
      unsubscribe();
    };
  }, [isListening, subscribeControllerButtons]);

  const addShortcut = () => {
    updateSelectedSlot({
      triggerA: 20,
      triggerB: SHORTCUT_TRIGGER_TAP,
      action: SHORTCUT_ACTION_KEYBOARD,
      payload: [0x08, 0x0a, 0],
      flags: 0,
    });
  };

  return (
    <Paper component="section" className="feature-page shortcuts-page">
      <div className="feature-page-header">
        <div className="feature-page-title">
          <span className="feature-page-icon" aria-hidden="true">
            <Keyboard size={20} />
          </span>
          <div>
            <h2>{t("shortcuts.title")}</h2>
            <p>{t("shortcuts.description")}</p>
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
            onClick={bridge.resetShortcuts}
            disabled={!bridge.isConnected || isBusy || allDisabled}
          >
            <RotateCcw size={16} />
            {t("shortcuts.clearAll")}
          </Button>
          <Button
            type="button"
            onClick={bridge.saveShortcuts}
            disabled={!bridge.isConnected || isBusy || !bridge.areShortcutsDirty || !allSlotsValid}
          >
            <Save size={16} />
            {t("common.save")}
          </Button>
        </div>
      </div>

      {!keyboardInterfaceEnabled && (
        <div className="feature-warning" role="status">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>{t("shortcuts.keyboardWarning")} <a href="#config/system">{t("config.groups.system")}</a></span>
        </div>
      )}

      <div className="feature-page-content">
        <div className="shortcut-workspace">
          <section className="shortcut-slots" aria-labelledby="shortcut-slots-title">
            <div className="shortcut-section-heading">
              <div>
                <h3 id="shortcut-slots-title">{t("shortcuts.slotsTitle")}</h3>
                <p>{t("shortcuts.slotsHint")}</p>
              </div>
              <span>{enabledCount} / {SHORTCUT_COUNT}</span>
            </div>
            <div className="shortcut-slot-list">
              {bridge.shortcuts.map((shortcut, index) => {
                const enabled = !isShortcutDisabled(shortcut);
                return (
                  <ButtonBase
                    key={index}
                    className={`shortcut-slot-item${enabled ? " configured" : ""}`}
                    aria-label={`${t("shortcuts.slotLabel", { slot: index + 1 })}: ${triggerSummary(shortcut)}, ${actionSummary(shortcut)}`}
                    aria-pressed={selectedSlotIndex === index}
                    onClick={() => {
                      setIsListening(false);
                      setCaptureNeedsPair(false);
                      setSelectedSlotIndex(index);
                    }}
                  >
                    <span className="shortcut-slot-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="shortcut-slot-copy">
                      <strong>{triggerSummary(shortcut)}</strong>
                      <small>{actionSummary(shortcut)}</small>
                    </span>
                    <span className={`shortcut-slot-state${enabled ? " enabled" : ""}`}>
                      {enabled ? t("shortcuts.on") : t("shortcuts.off")}
                    </span>
                  </ButtonBase>
                );
              })}
            </div>
          </section>

          <section className="shortcut-editor" aria-labelledby="shortcut-editor-title">
            <div className="shortcut-editor-heading">
              <div>
                <span className="shortcut-slot-eyebrow">{t("shortcuts.slotLabel", { slot: selectedSlotIndex + 1 })}</span>
                <h3 id="shortcut-editor-title">{triggerSummary(selectedSlot)}</h3>
              </div>
              {!isShortcutDisabled(selectedSlot) && (
                <Button
                  type="button"
                  variant="text"
                  color="error"
                  size="small"
                  onClick={() => bridge.clearShortcut(selectedSlotIndex)}
                  disabled={!bridge.isConnected || isBusy}
                >
                  <Trash2 size={15} />
                  {t("shortcuts.remove")}
                </Button>
              )}
            </div>

            {isShortcutDisabled(selectedSlot) ? (
              <div className="shortcut-empty-state">
                <span aria-hidden="true">
                  <Plus size={24} />
                </span>
                <h4>{t("shortcuts.emptyTitle")}</h4>
                <p>{t("shortcuts.emptyDescription")}</p>
                <Button type="button" onClick={addShortcut} disabled={!bridge.isConnected || isBusy}>
                  <Plus size={16} />
                  {t("shortcuts.add")}
                </Button>
              </div>
            ) : (
              <div className="shortcut-form">
                <div className="shortcut-form-card">
                  <fieldset disabled={!bridge.isConnected || isBusy}>
                    <legend>{t("shortcuts.triggerType")}</legend>
                    <div className="choice-grid gesture-choice-grid">
                      {(["tap", "doubleTap", "chord", "doubleChord", "hold", "holdChord"] as const).map((option) => (
                        <ButtonBase
                          key={option}
                          className="md3-choice-chip"
                          disabled={isHoldGesture(option) && selectedSlot.action !== SHORTCUT_ACTION_KEYBOARD}
                          aria-describedby={displayedGesture === option ? gestureHintId : undefined}
                          aria-pressed={displayedGesture === option}
                          onClick={() => updateGesture(option === "holdChord" && modifierHold ? "modifierHold" : option)}
                        >
                          {t(`shortcuts.gestures.${option}`)}
                        </ButtonBase>
                      ))}
                    </div>
                    <div className="shortcut-gesture-help">
                      <p id={gestureHintId} className="shortcut-gesture-hint">
                        {t(`shortcuts.gestureHints.${gesture}`)}
                      </p>
                      <details className="shortcut-help-details">
                        <summary>
                          <CircleHelp size={15} aria-hidden="true" />
                          {t("shortcuts.usageHelp")}
                        </summary>
                        <ul>
                          <li>{t("shortcuts.holdGamepadHelp")}</li>
                        </ul>
                      </details>
                    </div>
                    <div className={`shortcut-listen${isListening ? " listening" : ""}`}>
                      <Button
                        type="button"
                        variant={isListening ? "contained" : "outlined"}
                        size="small"
                        aria-pressed={isListening}
                        onClick={() => {
                          if (isListening) {
                            setIsListening(false);
                            return;
                          }
                          setCaptureNeedsPair(false);
                          setIsListening(true);
                          // Each capture pass opens a fresh firmware window.
                          void startShortcutLearning();
                        }}
                      >
                        <Gamepad2 size={15} />
                        {t(isListening ? "shortcuts.listenCancel" : "shortcuts.listen")}
                      </Button>
                      <span className="shortcut-listen-status" role="status">
                        {!isListening
                          ? t(captureNeedsPair ? "shortcuts.modifierHoldCaptureNeedsPair"
                            : modifierHold ? "shortcuts.modifierHoldListenHint" : "shortcuts.listenHint")
                          : capturedButtons.length === 0
                            ? t(modifierHold ? "shortcuts.modifierHoldListenHint" : "shortcuts.listenWaiting")
                            : modifierHold
                              ? t(capturedButtons.length === 1 ? "shortcuts.modifierHoldCaptureWaiting"
                                : "shortcuts.modifierHoldCaptured", {
                                  first: buttonLabel(capturedButtons[0]),
                                  second: capturedButtons.length > 1 ? buttonLabel(capturedButtons[1]) : "",
                                })
                              : t("shortcuts.listenCaptured", {
                                  buttons: capturedButtons.map(buttonLabel).join(" + "),
                                })}
                      </span>
                    </div>
                    {holdChord && (
                      <div className="shortcut-modifier-hold">
                        <label htmlFor={modifierHoldSwitchId}>
                          {t("shortcuts.modifierHoldToggle")}
                        </label>
                        <Switch
                          id={modifierHoldSwitchId}
                          checked={modifierHold}
                          disabled={!bridge.isConnected || isBusy}
                          onChange={(event) => updateGesture(event.target.checked ? "modifierHold" : "holdChord")}
                          slotProps={{ input: { role: "switch", "aria-checked": modifierHold, "aria-describedby": gestureHintId } }}
                        />
                      </div>
                    )}
                  </fieldset>

                  <div className="shortcut-field-grid">
                    <label>
                      <span id={`${fieldLabelId}-a`}>{t(modifierHold ? "shortcuts.modifierHoldTriggerA" : "shortcuts.triggerA")}</span>
                      <span className="select-shell">
                        <Select native fullWidth size="small"
                          inputProps={{ "aria-labelledby": `${fieldLabelId}-a` }}
                          value={selectedSlot.triggerA}
                          disabled={!bridge.isConnected || isBusy}
                          onChange={(event) => updateTriggerA(Number(event.target.value))}
                        >
                          {triggerOptions(SHORTCUT_TRIGGER_IDS)}
                        </Select>
                      </span>
                    </label>

                    {isChordGesture(gesture) && (
                      <label>
                        <span id={`${fieldLabelId}-b`}>{t(modifierHold ? "shortcuts.modifierHoldTriggerB" : "shortcuts.triggerB")}</span>
                        <span className="select-shell">
                          <Select native fullWidth size="small"
                            inputProps={{ "aria-labelledby": `${fieldLabelId}-b` }}
                            value={selectedSlot.triggerB}
                            disabled={!bridge.isConnected || isBusy}
                            onChange={(event) =>
                              updateSelectedSlot({ ...selectedSlot, triggerB: Number(event.target.value) })
                            }
                          >
                            {triggerOptions(
                              SHORTCUT_TRIGGER_IDS.filter((button) => canChordTriggers(selectedSlot.triggerA, button)),
                            )}
                          </Select>
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                <div className="shortcut-form-card">
                  <fieldset disabled={!bridge.isConnected || isBusy}>
                    <legend>{t("shortcuts.outputType")}</legend>
                    <div className="choice-grid action-choice-grid">
                      <ButtonBase
                        className="md3-choice-chip action-card"
                        aria-pressed={selectedSlot.action === SHORTCUT_ACTION_KEYBOARD}
                        onClick={() => updateAction(SHORTCUT_ACTION_KEYBOARD)}
                      >
                        <Keyboard size={17} aria-hidden="true" />
                        {t("shortcuts.actions.keyboard")}
                      </ButtonBase>
                      <ButtonBase
                        className="md3-choice-chip action-card"
                        disabled={isHoldGesture(gesture)}
                        aria-pressed={selectedSlot.action === SHORTCUT_ACTION_CONSUMER}
                        onClick={() => updateAction(SHORTCUT_ACTION_CONSUMER)}
                      >
                        <Volume2 size={17} aria-hidden="true" />
                        {t("shortcuts.actions.consumer")}
                      </ButtonBase>
                      <ButtonBase
                        className="md3-choice-chip action-card"
                        disabled={isHoldGesture(gesture)}
                        aria-pressed={selectedSlot.action === SHORTCUT_ACTION_BT_DISCONNECT}
                        onClick={() => updateAction(SHORTCUT_ACTION_BT_DISCONNECT)}
                      >
                        <BluetoothOff size={17} aria-hidden="true" />
                        {t("shortcuts.actions.disconnect")}
                      </ButtonBase>
                    </div>
                  </fieldset>

                  {selectedSlot.action === SHORTCUT_ACTION_KEYBOARD && (
                    <div className="shortcut-output-editor">
                      <div role="group" aria-label={t("shortcuts.modifiers")}
                        aria-invalid={missingModifiers || undefined}
                        aria-describedby={missingModifiers ? validationId : undefined}>
                        <span className="field-label">{t("shortcuts.modifiers")}</span>
                        <div className="modifier-grid">
                          {MODIFIER_OPTIONS.map(({ value, label }) => {
                            const active = Boolean(selectedSlot.payload[0] & value);
                            return (
                              <ButtonBase
                                key={value}
                                className="md3-modifier-chip"
                                aria-pressed={active}
                                disabled={!bridge.isConnected || isBusy}
                                onClick={() =>
                                  updateSelectedSlot({
                                    ...selectedSlot,
                                    payload: [selectedSlot.payload[0] ^ value, selectedSlot.payload[1], 0],
                                  })
                                }
                              >
                                {label}
                              </ButtonBase>
                            );
                          })}
                        </div>
                      </div>
                      <label>
                        <span id={`${fieldLabelId}-key`}>{t("shortcuts.key")}</span>
                        <span className="select-shell">
                          <Select native fullWidth size="small"
                            inputProps={{ "aria-labelledby": `${fieldLabelId}-key`, "aria-describedby": missingKey ? validationId : undefined }}
                            value={selectedSlot.payload[1]}
                            error={missingKey}
                            disabled={!bridge.isConnected || isBusy}
                            onChange={(event) =>
                              updateSelectedSlot({
                                ...selectedSlot,
                                payload: [selectedSlot.payload[0], Number(event.target.value), 0],
                              })
                            }
                          >
                            {keyOptions.map(({ value, label }) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </Select>
                        </span>
                      </label>
                    </div>
                  )}

                  {selectedSlot.action === SHORTCUT_ACTION_CONSUMER && (
                    <label className="shortcut-consumer-field">
                      <span>{t("shortcuts.consumerKey")}</span>
                      <span className="select-shell">
                        <Select native fullWidth size="small"
                          value={selectedConsumerUsage}
                          disabled={!bridge.isConnected || isBusy}
                          onChange={(event) => {
                            const usage = Number(event.target.value);
                            updateSelectedSlot({
                              ...selectedSlot,
                              payload: [usage & 0xff, usage >> 8, 0],
                            });
                          }}
                        >
                          {consumerOptions.map(({ value, label }) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </Select>
                      </span>
                    </label>
                  )}
                </div>

                {!isShortcutSlotValid(selectedSlot) && (
                  <p id={validationId} className="shortcut-validation" role="alert">
                    <AlertTriangle size={16} aria-hidden="true" />
                    {t(missingModifiers && missingKey ? "shortcuts.modifierHoldMissingBoth"
                      : missingModifiers ? "shortcuts.modifierHoldMissingModifiers"
                        : missingKey ? "shortcuts.modifierHoldMissingKey"
                          : "shortcuts.invalidDescription")}
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </Paper>
  );
}

/**
 * The firmware rejects a repeated button and a chord of two d-pad directions
 * (`isShortcutSlotValid`), so neither can ever enter a capture.
 */
function canExtendCapture(captured: readonly number[], button: number): boolean {
  return (
    captured.length < MAX_TRIGGER_BUTTONS &&
    !captured.includes(button) &&
    (captured.length === 0 || canChordTriggers(captured[0], button))
  );
}
