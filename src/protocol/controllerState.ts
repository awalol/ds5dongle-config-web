import { BUTTON_REMAP_COUNT, DPAD_MAX_ID, STICK_TRIGGER_FIRST, STICK_TRIGGER_PRESS } from "./buttons";

// Button state lives in bytes 7-9 and battery status in byte 52 of USBGetStateData (DS5Dongle/src/utils.h).
const BUTTON_BYTE_DPAD_FACE = 7;
const BUTTON_BYTE_SHOULDER = 8;
const BUTTON_BYTE_SYSTEM = 9;
const STATE_PAYLOAD_MIN_SIZE = BUTTON_BYTE_SYSTEM + 1;
const BATTERY_STATUS_BYTE = 52;
const BATTERY_LEVEL_MAX = 10;
const POWER_STATE_DISCHARGING = 0x00;
const POWER_STATE_CHARGING = 0x01;
const POWER_STATE_FULL = 0x02;
const POWER_STATE_ABNORMAL_VOLTAGE = 0x0a;
const POWER_STATE_ABNORMAL_TEMPERATURE = 0x0b;
const POWER_STATE_CHARGING_ERROR = 0x0f;
const DPAD_NONE = 8;

export const DEFAULT_BATTERY_REFRESH_INTERVAL_MS = 5_000;
export const DEFAULT_BATTERY_STALE_TIMEOUT_MS = 1_500;

export type BatteryChargingStatus = "discharging" | "charging" | "full" | "error";

export interface ControllerBatteryState {
  percent: number | null;
  rawLevel: number;
  status: BatteryChargingStatus;
}

/**
 * The dongle sends controller state on this input report
 * (`tud_hid_report(0x01, ...)` in DS5Dongle/src/main.cpp), with USBGetStateData
 * as the whole payload.
 */
export const STATE_REPORT_ID = 0x01;

// Bit index -> button id, in USBGetStateData bitfield order. Bit 9.3 is UNK1.
const FACE_BUTTON_IDS: readonly number[] = [8, 9, 10, 11];
const SHOULDER_BUTTON_IDS: readonly number[] = [12, 13, 14, 15, 16, 17, 18, 19];
const SYSTEM_BUTTON_IDS: readonly (number | null)[] = [20, 21, 22, null, 23, 24, 25, 26];

/**
 * Buttons currently held down, as source ids matching BUTTON_NAMES, or null when
 * the report does not carry controller state.
 */
export function decodePressedButtons(reportId: number, data: DataView): number[] | null {
  if (reportId !== STATE_REPORT_ID || data.byteLength < STATE_PAYLOAD_MIN_SIZE) {
    return null;
  }

  const dpadFace = data.getUint8(BUTTON_BYTE_DPAD_FACE);
  const pressed: number[] = [];

  // The d-pad reports one of eight directions rather than four bits, and
  // diagonals are their own ids, so a single value covers the whole pad.
  const direction = dpadFace & 0x0f;
  if (direction !== DPAD_NONE && direction <= DPAD_MAX_ID) {
    pressed.push(direction);
  }

  collectBits(pressed, dpadFace >> 4, FACE_BUTTON_IDS);
  collectBits(pressed, data.getUint8(BUTTON_BYTE_SHOULDER), SHOULDER_BUTTON_IDS);
  collectBits(pressed, data.getUint8(BUTTON_BYTE_SYSTEM), SYSTEM_BUTTON_IDS);
  collectStickDirections(pressed, data);

  return pressed;
}

/**
 * Maps a button id seen in an input report back to the physical control that
 * produced it. The dongle remaps the report before sending it upstream
 * (`button_remap_apply` in DS5Dongle/src/main.cpp) while shortcut triggers are
 * matched against the untouched state, so a stored remap has to be undone
 * before a captured button can be used as a trigger.
 */
export function resolvePhysicalButton(reported: number, remap: readonly number[]): number {
  // Stick directions are never remapped.
  if (reported >= BUTTON_REMAP_COUNT || remap.length < BUTTON_REMAP_COUNT || remap[reported] === reported) {
    return reported;
  }

  // The reported control is mapped elsewhere, so the press came from whichever
  // source targets it. Several sources can share a target; the first one wins.
  const source = remap.indexOf(reported);
  return source >= 0 && source < BUTTON_REMAP_COUNT ? source : reported;
}

function collectBits(pressed: number[], bits: number, buttonIds: readonly (number | null)[]) {
  buttonIds.forEach((button, bit) => {
    if (button !== null && (bits & (1 << bit)) !== 0) {
      pressed.push(button);
    }
  });
}

// Stick axes live in bytes 0-3 (LX, LY, RX, RY): 0 = left/up, 255 = right/down.
// A direction counts as pressed past the firmware's press threshold, in
// ShortcutStickTrigger order (Up, Down, Left, Right per stick).
function collectStickDirections(pressed: number[], data: DataView) {
  for (let stick = 0; stick < 2; stick++) {
    const x = data.getUint8(stick * 2) - 128;
    const y = data.getUint8(stick * 2 + 1) - 128;
    [-y, y, -x, x].forEach((deflection, direction) => {
      if (deflection >= STICK_TRIGGER_PRESS) {
        pressed.push(STICK_TRIGGER_FIRST + stick * 4 + direction);
      }
    });
  }
}

/**
 * Decodes DualSense battery capacity and charging status from USB input report
 * 0x01 (`USBGetStateData` byte 52: low nibble = 10% step 0..10, high nibble =
 * power state), matching Linux `hid-playstation.c`.
 */
export function decodeBatteryState(reportId: number, data: DataView): ControllerBatteryState | null {
  if (reportId !== STATE_REPORT_ID || data.byteLength <= BATTERY_STATUS_BYTE) {
    return null;
  }

  const raw = data.getUint8(BATTERY_STATUS_BYTE);
  const rawLevel = raw & 0x0f;
  const powerState = (raw >> 4) & 0x0f;

  switch (powerState) {
    case POWER_STATE_DISCHARGING:
    case POWER_STATE_CHARGING:
      if (rawLevel > BATTERY_LEVEL_MAX) {
        return null;
      }
      return {
        percent: Math.min(rawLevel * 10 + 5, 100),
        rawLevel,
        status: powerState === POWER_STATE_CHARGING ? "charging" : "discharging",
      };
    case POWER_STATE_FULL:
      return {
        percent: 100,
        rawLevel,
        status: "full",
      };
    case POWER_STATE_ABNORMAL_VOLTAGE:
    case POWER_STATE_ABNORMAL_TEMPERATURE:
    case POWER_STATE_CHARGING_ERROR:
      return {
        percent: null,
        rawLevel,
        status: "error",
      };
    default:
      return null;
  }
}

export function batteryStatesEqual(
  a: ControllerBatteryState | null,
  b: ControllerBatteryState | null,
): boolean {
  if (a === b) {
    return true;
  }
  if (!a || !b) {
    return false;
  }
  return a.percent === b.percent && a.rawLevel === b.rawLevel && a.status === b.status;
}

/**
 * Periodically samples one state input report so battery stays up to date
 * without keeping an `inputreport` listener attached at 250-1000 Hz.
 */
export function observeBatteryState(
  device: HIDDevice,
  onChange: (battery: ControllerBatteryState | null) => void,
  options: { intervalMs?: number; staleTimeoutMs?: number } = {},
): () => void {
  const intervalMs = options.intervalMs ?? DEFAULT_BATTERY_REFRESH_INTERVAL_MS;
  const staleTimeoutMs = options.staleTimeoutMs ?? DEFAULT_BATTERY_STALE_TIMEOUT_MS;
  let sampleTimerId: ReturnType<typeof setTimeout> | null = null;
  let staleTimerId: ReturnType<typeof setTimeout> | null = null;
  let listening = false;
  let disposed = false;
  let lastEmitted: ControllerBatteryState | null = null;

  const emit = (next: ControllerBatteryState | null) => {
    if (batteryStatesEqual(lastEmitted, next)) {
      return;
    }
    lastEmitted = next;
    onChange(next);
  };

  const stopListening = () => {
    if (listening) {
      device.removeEventListener("inputreport", onInputReport);
      listening = false;
    }
  };

  const clearStaleTimer = () => {
    if (staleTimerId !== null) {
      clearTimeout(staleTimerId);
      staleTimerId = null;
    }
  };

  const clearSampleTimer = () => {
    if (sampleTimerId !== null) {
      clearTimeout(sampleTimerId);
      sampleTimerId = null;
    }
  };

  const onInputReport = (event: HIDInputReportEvent) => {
    if (disposed) {
      return;
    }

    const nextBattery = decodeBatteryState(event.reportId, event.data);
    if (!nextBattery) {
      return;
    }

    stopListening();
    clearStaleTimer();
    emit(nextBattery);
    clearSampleTimer();
    sampleTimerId = setTimeout(startSample, intervalMs);
  };

  const startSample = () => {
    sampleTimerId = null;
    if (disposed || listening || !device.opened) {
      return;
    }

    listening = true;
    device.addEventListener("inputreport", onInputReport);
    clearStaleTimer();
    staleTimerId = setTimeout(() => {
      staleTimerId = null;
      if (!disposed) {
        emit(null);
      }
    }, staleTimeoutMs);
  };

  startSample();

  return () => {
    disposed = true;
    stopListening();
    clearStaleTimer();
    clearSampleTimer();
  };
}
