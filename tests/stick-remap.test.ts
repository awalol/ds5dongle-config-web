import { expect, test } from "bun:test";
import {
  BUTTON_DISABLE_ID,
  BUTTON_REMAP_COUNT,
  DEFAULT_BUTTON_REMAP,
  REPORT_BUTTON_REMAP,
  STICK_REMAP_COUNT,
  STICK_REMAP_REPORT_SIZE,
  STICK_REMAP_THRESHOLD_DEFAULT,
  STICK_REMAP_THRESHOLD_MAX,
  STICK_REMAP_THRESHOLD_MIN,
  createDefaultStickRemap,
  decodeButtonRemap,
  decodeRemapReport,
  encodeButtonRemap,
  encodeRemapReport,
  isStickRemapSlotDefault,
  stickRemapsEqual,
} from "../src/protocol/buttons";
import { Ds5BridgeHidClient } from "../src/protocol/ds5BridgeHid";

test("stick remap slots default to unassigned 95% single-press and round-trip through 0xFA", () => {
  const defaults = createDefaultStickRemap();
  expect(defaults).toHaveLength(STICK_REMAP_COUNT);
  expect(defaults.every(isStickRemapSlotDefault)).toBe(true);
  expect(defaults[0]).toEqual({
    target: BUTTON_DISABLE_ID,
    threshold: STICK_REMAP_THRESHOLD_DEFAULT,
    hold: false,
  });

  const stick = createDefaultStickRemap();
  stick[0] = { target: 18, threshold: 95, hold: false }; // Left Stick Up -> L3 pulse @ 95%
  stick[3] = { target: 10, threshold: 75, hold: true };  // Left Stick Right -> Circle hold @ 75%
  stick[4] = { target: 19, threshold: 100, hold: false }; // Right Stick Up -> R3 pulse @ 100%
  stick[7] = { target: 8, threshold: 10, hold: true };   // Right Stick Right -> Square hold @ 10%

  const bytes = encodeRemapReport(DEFAULT_BUTTON_REMAP, stick);
  expect(bytes.length).toBe(STICK_REMAP_REPORT_SIZE);
  expect(bytes[36]).toBe(0xa1);
  expect(bytes[37]).toBe(18);
  expect(bytes[40]).toBe(10);
  expect(bytes[45]).toBe(95);
  expect(bytes[48]).toBe(75);
  expect(bytes[49]).toBe(100);
  expect(bytes[52]).toBe(10);
  expect(bytes[53]).toBe((1 << 3) | (1 << 7));
  expect(bytes[54]).toBe(0xa2);

  const decoded = decodeRemapReport(bytes);
  expect(decoded.buttonRemap).toEqual([...DEFAULT_BUTTON_REMAP]);
  expect(decoded.stickRemap).toEqual(stick);
  expect(stickRemapsEqual(decoded.stickRemap, stick)).toBe(true);

  const prefixed = new Uint8Array(64);
  prefixed[0] = REPORT_BUTTON_REMAP;
  prefixed.set(bytes, 1);
  expect(decodeRemapReport(new DataView(prefixed.buffer))).toEqual(decoded);
  expect(decodeButtonRemap(prefixed)).toEqual([...DEFAULT_BUTTON_REMAP]);
});

test("legacy reports without the 0xA2 marker decode with stickRemap = null", () => {
  const touchpadOnly = encodeButtonRemap(DEFAULT_BUTTON_REMAP);
  const paddedTouchpad = new Uint8Array(63);
  paddedTouchpad.set(touchpadOnly);
  expect(decodeRemapReport(paddedTouchpad)).toEqual({
    buttonRemap: [...DEFAULT_BUTTON_REMAP],
    stickRemap: null,
  });

  const legacyButtons = DEFAULT_BUTTON_REMAP.slice(0, BUTTON_REMAP_COUNT);
  const paddedLegacy = new Uint8Array(63);
  paddedLegacy.set(encodeButtonRemap(legacyButtons));
  expect(decodeRemapReport(paddedLegacy)).toEqual({
    buttonRemap: [...legacyButtons],
    stickRemap: null,
  });
});

test("validation rejects out-of-range stick targets and percentage thresholds", () => {
  const stick = createDefaultStickRemap();
  stick[0].target = BUTTON_REMAP_COUNT;
  expect(() => encodeRemapReport(DEFAULT_BUTTON_REMAP, stick)).toThrow("invalidRemap");

  stick[0].target = 18;
  stick[0].threshold = STICK_REMAP_THRESHOLD_MIN - 1;
  expect(() => encodeRemapReport(DEFAULT_BUTTON_REMAP, stick)).toThrow("invalidRemap");

  stick[0].threshold = STICK_REMAP_THRESHOLD_MAX + 1;
  expect(() => encodeRemapReport(DEFAULT_BUTTON_REMAP, stick)).toThrow("invalidRemap");

  const valid = encodeRemapReport(DEFAULT_BUTTON_REMAP, createDefaultStickRemap());
  const badThreshold = new Uint8Array(valid);
  badThreshold[45] = 5;
  expect(() => decodeRemapReport(badThreshold)).toThrow("invalidRemap");

  const badTarget = new Uint8Array(valid);
  badTarget[37] = BUTTON_REMAP_COUNT;
  expect(() => decodeRemapReport(badTarget)).toThrow("invalidRemap");
});

test("WebHID client writes, verifies, and persists stick remap settings", async () => {
  const report = new Uint8Array(64);
  const writes: number[] = [];
  const client = new Ds5BridgeHidClient({
    opened: true,
    async sendFeatureReport(id: number, payload: Uint8Array) {
      writes.push(id);
      if (id === REPORT_BUTTON_REMAP) {
        expect(payload.length).toBe(63);
        report[0] = id;
        report.set(payload, 1);
      }
    },
    async receiveFeatureReport() {
      return new DataView(report.buffer);
    },
  } as unknown as HIDDevice);

  const stick = createDefaultStickRemap();
  stick[0] = { target: 18, threshold: 90, hold: false };
  const applied = await client.applyRemapSettings(DEFAULT_BUTTON_REMAP, stick);
  expect(applied.buttonRemap).toEqual([...DEFAULT_BUTTON_REMAP]);
  expect(applied.stickRemap).toEqual(stick);
  expect(writes).toEqual([0xfa, 0xf6]);
});
