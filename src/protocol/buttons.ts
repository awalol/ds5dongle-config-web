export const REPORT_BUTTON_REMAP = 0xfa;
export const REPORT_BUTTON_SHORTCUT = 0xfb;

export const BUTTON_NAMES = [
  "DPadNorth",
  "DPadNorthEast",
  "DPadEast",
  "DPadSouthEast",
  "DPadSouth",
  "DPadSouthWest",
  "DPadWest",
  "DPadNorthWest",
  "Square",
  "Cross",
  "Circle",
  "Triangle",
  "L1",
  "R1",
  "L2",
  "R2",
  "Create",
  "Options",
  "L3",
  "R3",
  "Home",
  "Pad",
  "Mute",
  "LeftFunction",
  "RightFunction",
  "LeftPaddle",
  "RightPaddle",
  "Disable",
] as const;

export const BUTTON_TRANSLATION_KEYS = [
  "dPadNorth",
  "dPadNorthEast",
  "dPadEast",
  "dPadSouthEast",
  "dPadSouth",
  "dPadSouthWest",
  "dPadWest",
  "dPadNorthWest",
  "square",
  "cross",
  "circle",
  "triangle",
  "l1",
  "r1",
  "l2",
  "r2",
  "create",
  "options",
  "l3",
  "r3",
  "home",
  "pad",
  "mute",
  "leftFunction",
  "rightFunction",
  "leftPaddle",
  "rightPaddle",
  "disable",
] as const;

export const BUTTON_REMAP_COUNT = BUTTON_NAMES.length;
export const BUTTON_SOURCE_COUNT = BUTTON_REMAP_COUNT - 1;
export const BUTTON_DISABLE_ID = BUTTON_REMAP_COUNT - 1;
export const TOUCHPAD_ZONES = ["topLeft", "bottomLeft", "topRight", "bottomRight"] as const;
export const TOUCHPAD_EVENTS = ["touch", "click"] as const;
export const REMAP_SLOT_COUNT = BUTTON_REMAP_COUNT + TOUCHPAD_ZONES.length * TOUCHPAD_EVENTS.length;
const TOUCHPAD_REMAP_MARKER = 0xa1;
const TOUCHPAD_REMAP_REPORT_SIZE = REMAP_SLOT_COUNT + 1;
export const STICK_REMAP_COUNT = 8;
export const STICK_REMAP_THRESHOLD_MIN = 10;
export const STICK_REMAP_THRESHOLD_MAX = 100;
export const STICK_REMAP_THRESHOLD_DEFAULT = 95;
const STICK_REMAP_MARKER = 0xa2;
export const STICK_REMAP_REPORT_SIZE =
  TOUCHPAD_REMAP_REPORT_SIZE + STICK_REMAP_COUNT + STICK_REMAP_COUNT + 1 + 1;
export const DUALSENSE_BUTTON_SOURCE_COUNT = 23;
export const DPAD_MAX_ID = 7;

/**
 * Shortcut-only virtual triggers: analog stick directions count as buttons once
 * pushed past a threshold (DS5Dongle/src/button_shortcut.h ShortcutStickTrigger).
 * They sit above the remap range (Disable = 27), so remaps never see them.
 */
export const STICK_TRIGGER_FIRST = 28;
export const STICK_TRIGGER_TRANSLATION_KEYS = [
  "leftStickUp",
  "leftStickDown",
  "leftStickLeft",
  "leftStickRight",
  "rightStickUp",
  "rightStickDown",
  "rightStickLeft",
  "rightStickRight",
] as const;
export const STICK_TRIGGER_LAST = STICK_TRIGGER_FIRST + STICK_TRIGGER_TRANSLATION_KEYS.length - 1;
/** Firmware press threshold: deflection from centre (128) on one axis, 0..127. */
export const STICK_TRIGGER_PRESS = 80;

export function isStickTrigger(trigger: number): boolean {
  return Number.isInteger(trigger) && trigger >= STICK_TRIGGER_FIRST && trigger <= STICK_TRIGGER_LAST;
}

/** Every id a shortcut slot can use as a trigger: buttons, then stick directions. */
export const SHORTCUT_TRIGGER_IDS: readonly number[] = Object.freeze([
  ...Array.from({ length: BUTTON_SOURCE_COUNT }, (_, index) => index),
  ...STICK_TRIGGER_TRANSLATION_KEYS.map((_, index) => STICK_TRIGGER_FIRST + index),
]);

export function isShortcutTriggerId(trigger: number): boolean {
  return (Number.isInteger(trigger) && trigger >= 0 && trigger < BUTTON_SOURCE_COUNT) || isStickTrigger(trigger);
}

/** Translation key (under `buttons.`) for a shortcut trigger id. */
export function shortcutTriggerTranslationKey(trigger: number): string {
  if (isStickTrigger(trigger)) {
    return STICK_TRIGGER_TRANSLATION_KEYS[trigger - STICK_TRIGGER_FIRST];
  }
  return BUTTON_TRANSLATION_KEYS[trigger] ?? BUTTON_TRANSLATION_KEYS[0];
}

/**
 * Whether two triggers can be held together as a chord: different ids, not two
 * D-pad directions (the pad reports one at a time) and not opposite directions
 * of the same stick.
 */
export function canChordTriggers(first: number, second: number): boolean {
  if (!isShortcutTriggerId(first) || !isShortcutTriggerId(second) || first === second) {
    return false;
  }
  if (first <= DPAD_MAX_ID && second <= DPAD_MAX_ID) {
    return false;
  }
  if (isStickTrigger(first) && isStickTrigger(second)) {
    return ((first - STICK_TRIGGER_FIRST) ^ (second - STICK_TRIGGER_FIRST)) !== 1;
  }
  return true;
}

export const SHORTCUT_COUNT = 9;
export const SHORTCUT_SIZE = 7;
export const SHORTCUT_STORAGE_SIZE = SHORTCUT_COUNT * SHORTCUT_SIZE;
export const SHORTCUT_DISABLED = 0xff;
export const SHORTCUT_TRIGGER_TAP = 0xfd;
export const SHORTCUT_TRIGGER_DOUBLE_TAP = 0xfe;
export const SHORTCUT_FLAG_DOUBLE_TAP = 0x01;
export const SHORTCUT_FLAG_HOLD = 0x02;
export const SHORTCUT_FLAG_MODIFIER_HOLD = 0x04;
export const SHORTCUT_FLAG_MASK =
  SHORTCUT_FLAG_DOUBLE_TAP | SHORTCUT_FLAG_HOLD | SHORTCUT_FLAG_MODIFIER_HOLD;
export const SHORTCUT_KEY_USAGE_MAX = 0x73;
export const SHORTCUT_CONSUMER_USAGE_MAX = 0x02ff;

export const SHORTCUT_ACTION_KEYBOARD = 0;
export const SHORTCUT_ACTION_BT_DISCONNECT = 1;
export const SHORTCUT_ACTION_CONSUMER = 2;

export type ShortcutAction =
  | typeof SHORTCUT_ACTION_KEYBOARD
  | typeof SHORTCUT_ACTION_BT_DISCONNECT
  | typeof SHORTCUT_ACTION_CONSUMER;

export interface ShortcutSlot {
  triggerA: number;
  triggerB: number;
  action: ShortcutAction;
  payload: [number, number, number];
  flags: number;
}

export interface StickRemapSlot {
  target: number;
  threshold: number;
  hold: boolean;
}

export interface RemapReportData {
  buttonRemap: number[];
  stickRemap: StickRemapSlot[] | null;
}

export const DEFAULT_BUTTON_REMAP: readonly number[] = Object.freeze(
  Array.from({ length: REMAP_SLOT_COUNT }, (_, index) => Math.min(index, BUTTON_DISABLE_ID)),
);

export function createDefaultStickRemapSlot(): StickRemapSlot {
  return {
    target: BUTTON_DISABLE_ID,
    threshold: STICK_REMAP_THRESHOLD_DEFAULT,
    hold: false,
  };
}

export function createDefaultStickRemap(): StickRemapSlot[] {
  return Array.from({ length: STICK_REMAP_COUNT }, createDefaultStickRemapSlot);
}

export function isStickRemapSlotDefault(slot: StickRemapSlot): boolean {
  return (
    slot.target === BUTTON_DISABLE_ID &&
    slot.threshold === STICK_REMAP_THRESHOLD_DEFAULT &&
    !slot.hold
  );
}

export function createDisabledShortcut(): ShortcutSlot {
  return {
    triggerA: SHORTCUT_DISABLED,
    triggerB: SHORTCUT_DISABLED,
    action: SHORTCUT_ACTION_KEYBOARD,
    payload: [0, 0, 0],
    flags: 0,
  };
}

export function createDefaultShortcutSlots(): ShortcutSlot[] {
  return Array.from({ length: SHORTCUT_COUNT }, createDisabledShortcut);
}

export function decodeRemapReport(source: ArrayBuffer | DataView | Uint8Array): RemapReportData {
  const bytes = reportPayload(source, REPORT_BUTTON_REMAP, BUTTON_REMAP_COUNT);
  const count = bytes[REMAP_SLOT_COUNT] === TOUCHPAD_REMAP_MARKER ? REMAP_SLOT_COUNT : BUTTON_REMAP_COUNT;
  const buttonRemap = Array.from(bytes.slice(0, count));
  const invalidIndex = buttonRemap.findIndex((button) => button < 0 || button >= BUTTON_REMAP_COUNT);

  if (invalidIndex >= 0) {
    throw new ButtonProtocolError("invalidRemap", {
      index: invalidIndex,
      value: buttonRemap[invalidIndex],
    });
  }

  let stickRemap: StickRemapSlot[] | null = null;
  if (
    count === REMAP_SLOT_COUNT &&
    bytes.length >= STICK_REMAP_REPORT_SIZE &&
    bytes[STICK_REMAP_REPORT_SIZE - 1] === STICK_REMAP_MARKER
  ) {
    const stickOffset = TOUCHPAD_REMAP_REPORT_SIZE;
    const thresholdOffset = stickOffset + STICK_REMAP_COUNT;
    const holdMask = bytes[thresholdOffset + STICK_REMAP_COUNT];
    stickRemap = Array.from({ length: STICK_REMAP_COUNT }, (_, index) => {
      const target = bytes[stickOffset + index];
      if (target < 0 || target >= BUTTON_REMAP_COUNT) {
        throw new ButtonProtocolError("invalidRemap", {
          index: stickOffset + index,
          value: target,
        });
      }
      const threshold = bytes[thresholdOffset + index];
      if (threshold < STICK_REMAP_THRESHOLD_MIN || threshold > STICK_REMAP_THRESHOLD_MAX) {
        throw new ButtonProtocolError("invalidRemap", {
          index: thresholdOffset + index,
          value: threshold,
        });
      }
      return {
        target,
        threshold,
        hold: (holdMask & (1 << index)) !== 0,
      };
    });
  }

  return { buttonRemap, stickRemap };
}

export function decodeButtonRemap(source: ArrayBuffer | DataView | Uint8Array): number[] {
  return decodeRemapReport(source).buttonRemap;
}

export function encodeRemapReport(
  remap: readonly number[],
  stickRemap: readonly StickRemapSlot[] | null = null,
): Uint8Array<ArrayBuffer> {
  if (stickRemap === null) {
    return encodeButtonRemap(remap);
  }
  if (remap.length !== REMAP_SLOT_COUNT) {
    throw new ButtonProtocolError("invalidRemapLength", {
      count: remap.length,
      expected: REMAP_SLOT_COUNT,
    });
  }
  if (stickRemap.length !== STICK_REMAP_COUNT) {
    throw new ButtonProtocolError("invalidRemapLength", {
      count: stickRemap.length,
      expected: STICK_REMAP_COUNT,
    });
  }

  const bytes = new Uint8Array(new ArrayBuffer(STICK_REMAP_REPORT_SIZE));
  bytes.set(encodeButtonRemap(remap));
  const stickOffset = TOUCHPAD_REMAP_REPORT_SIZE;
  const thresholdOffset = stickOffset + STICK_REMAP_COUNT;
  let holdMask = 0;

  stickRemap.forEach((slot, index) => {
    if (!Number.isInteger(slot.target) || slot.target < 0 || slot.target >= BUTTON_REMAP_COUNT) {
      throw new ButtonProtocolError("invalidRemap", {
        index: stickOffset + index,
        value: slot.target,
      });
    }
    if (
      !Number.isInteger(slot.threshold) ||
      slot.threshold < STICK_REMAP_THRESHOLD_MIN ||
      slot.threshold > STICK_REMAP_THRESHOLD_MAX
    ) {
      throw new ButtonProtocolError("invalidRemap", {
        index: thresholdOffset + index,
        value: slot.threshold,
      });
    }
    bytes[stickOffset + index] = slot.target;
    bytes[thresholdOffset + index] = slot.threshold;
    if (slot.hold) {
      holdMask |= 1 << index;
    }
  });

  bytes[thresholdOffset + STICK_REMAP_COUNT] = holdMask;
  bytes[STICK_REMAP_REPORT_SIZE - 1] = STICK_REMAP_MARKER;
  return bytes;
}

export function encodeButtonRemap(remap: readonly number[]): Uint8Array<ArrayBuffer> {
  if (remap.length !== BUTTON_REMAP_COUNT && remap.length !== REMAP_SLOT_COUNT) {
    throw new ButtonProtocolError("invalidRemapLength", {
      count: remap.length,
      expected: REMAP_SLOT_COUNT,
    });
  }

  const extended = remap.length === REMAP_SLOT_COUNT;
  const bytes = new Uint8Array(new ArrayBuffer(extended ? REMAP_SLOT_COUNT + 1 : BUTTON_REMAP_COUNT));
  if (extended) bytes[REMAP_SLOT_COUNT] = TOUCHPAD_REMAP_MARKER;
  remap.forEach((button, index) => {
    if (!Number.isInteger(button) || button < 0 || button >= BUTTON_REMAP_COUNT) {
      throw new ButtonProtocolError("invalidRemap", { index, value: button });
    }
    bytes[index] = button;
  });
  return bytes;
}

export function decodeShortcutSlots(source: ArrayBuffer | DataView | Uint8Array): ShortcutSlot[] {
  const bytes = reportPayload(source, REPORT_BUTTON_SHORTCUT, SHORTCUT_STORAGE_SIZE);
  const slots = Array.from({ length: SHORTCUT_COUNT }, (_, index) => {
    const offset = index * SHORTCUT_SIZE;
    return {
      triggerA: bytes[offset],
      triggerB: bytes[offset + 1],
      action: bytes[offset + 2] as ShortcutAction,
      payload: [bytes[offset + 3], bytes[offset + 4], bytes[offset + 5]] as [number, number, number],
      flags: bytes[offset + 6],
    };
  });

  const invalidIndex = slots.findIndex((slot) => !isShortcutSlotValid(slot) && !isShortcutDisabled(slot));
  if (invalidIndex >= 0) {
    throw new ButtonProtocolError("invalidShortcut", { slot: invalidIndex + 1 });
  }

  return slots.map((slot) => (isShortcutDisabled(slot) ? createDisabledShortcut() : slot));
}

export function encodeShortcutSlots(slots: readonly ShortcutSlot[]): Uint8Array<ArrayBuffer> {
  if (slots.length !== SHORTCUT_COUNT) {
    throw new ButtonProtocolError("invalidShortcutLength", {
      count: slots.length,
      expected: SHORTCUT_COUNT,
    });
  }

  const bytes = new Uint8Array(new ArrayBuffer(SHORTCUT_STORAGE_SIZE));
  slots.forEach((slot, index) => {
    const normalized = isShortcutDisabled(slot) ? createDisabledShortcut() : slot;
    if (!isShortcutDisabled(normalized) && !isShortcutSlotValid(normalized)) {
      throw new ButtonProtocolError("invalidShortcut", { slot: index + 1 });
    }

    const offset = index * SHORTCUT_SIZE;
    bytes.set(
      [
        normalized.triggerA,
        normalized.triggerB,
        normalized.action,
        normalized.payload[0],
        normalized.payload[1],
        normalized.payload[2],
        normalized.flags,
      ],
      offset,
    );
  });
  return bytes;
}

export function isShortcutDisabled(slot: ShortcutSlot): boolean {
  return slot.triggerA === SHORTCUT_DISABLED;
}

export function isShortcutSlotValid(slot: ShortcutSlot): boolean {
  if (!isShortcutTriggerId(slot.triggerA)) {
    return false;
  }
  if (!Number.isInteger(slot.flags) || (slot.flags & ~SHORTCUT_FLAG_MASK) !== 0) {
    return false;
  }

  if ((slot.flags & SHORTCUT_FLAG_MODIFIER_HOLD) !== 0 && (
    slot.flags !== SHORTCUT_FLAG_MODIFIER_HOLD ||
    slot.action !== SHORTCUT_ACTION_KEYBOARD ||
    !isShortcutTriggerId(slot.triggerB) ||
    slot.payload[0] === 0 || slot.payload[1] < 0x04
  )) {
    return false;
  }

  if ((slot.flags & SHORTCUT_FLAG_HOLD) !== 0 && (
    slot.action !== SHORTCUT_ACTION_KEYBOARD ||
    (slot.flags & SHORTCUT_FLAG_DOUBLE_TAP) !== 0 ||
    slot.triggerB === SHORTCUT_TRIGGER_DOUBLE_TAP
  )) {
    return false;
  }

  if (slot.triggerB === SHORTCUT_TRIGGER_TAP || slot.triggerB === SHORTCUT_TRIGGER_DOUBLE_TAP) {
    if ((slot.flags & SHORTCUT_FLAG_DOUBLE_TAP) !== 0) {
      return false;
    }
  } else if (!canChordTriggers(slot.triggerA, slot.triggerB)) {
    return false;
  }

  if (slot.action === SHORTCUT_ACTION_KEYBOARD) {
    return (
      slot.payload[1] <= SHORTCUT_KEY_USAGE_MAX &&
      (slot.payload[0] !== 0 || slot.payload[1] !== 0)
    );
  }
  if (slot.action === SHORTCUT_ACTION_CONSUMER) {
    const usage = slot.payload[0] | (slot.payload[1] << 8);
    return usage > 0 && usage <= SHORTCUT_CONSUMER_USAGE_MAX;
  }
  return slot.action === SHORTCUT_ACTION_BT_DISCONNECT;
}

export function buttonRemapsEqual(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

export function stickRemapsEqual(
  left: readonly StickRemapSlot[] | null,
  right: readonly StickRemapSlot[] | null,
): boolean {
  if (left === right) {
    return true;
  }
  if (!left || !right || left.length !== right.length) {
    return false;
  }
  return left.every(
    (slot, index) =>
      slot.target === right[index].target &&
      slot.threshold === right[index].threshold &&
      slot.hold === right[index].hold,
  );
}

export function shortcutSlotsEqual(left: readonly ShortcutSlot[], right: readonly ShortcutSlot[]): boolean {
  return (
    left.length === right.length &&
    left.every((slot, index) => {
      const other = right[index];
      return (
        slot.triggerA === other.triggerA &&
        slot.triggerB === other.triggerB &&
        slot.action === other.action &&
        slot.flags === other.flags &&
        slot.payload.every((value, payloadIndex) => value === other.payload[payloadIndex])
      );
    })
  );
}

export class ButtonProtocolError extends Error {
  constructor(
    public readonly code:
      | "invalidBytes"
      | "invalidRemap"
      | "invalidRemapLength"
      | "invalidShortcut"
      | "invalidShortcutLength"
      | "remapVerificationFailed"
      | "shortcutVerificationFailed"
      | "modifierHoldVerificationFailed",
    public readonly values: Record<string, unknown>,
  ) {
    super(code);
    this.name = "ButtonProtocolError";
  }
}

function reportPayload(
  source: ArrayBuffer | DataView | Uint8Array,
  reportId: number,
  expectedSize: number,
): Uint8Array {
  const bytes = toUint8Array(source);
  const offset = bytes.length >= expectedSize + 1 && bytes[0] === reportId ? 1 : 0;

  if (bytes.length - offset < expectedSize) {
    throw new ButtonProtocolError("invalidBytes", {
      count: bytes.length - offset,
      expected: expectedSize,
      report: `0x${reportId.toString(16).toUpperCase()}`,
    });
  }

  return bytes.subarray(offset);
}

function toUint8Array(source: ArrayBuffer | DataView | Uint8Array): Uint8Array {
  if (source instanceof Uint8Array) {
    return source;
  }
  if (source instanceof DataView) {
    return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
  }
  return new Uint8Array(source);
}
