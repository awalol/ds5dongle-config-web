import { expect, test } from "bun:test";
import {
  BUTTON_REMAP_COUNT, DEFAULT_BUTTON_REMAP, REPORT_BUTTON_REMAP,
  decodeButtonRemap, encodeButtonRemap,
} from "../src/protocol/buttons";
import { resolvePhysicalButton } from "../src/protocol/controllerState";
import { Ds5BridgeHidClient } from "../src/protocol/ds5BridgeHid";

test("touch and click slots default to unassigned and round-trip in zone order", () => {
  expect(DEFAULT_BUTTON_REMAP.slice(28)).toEqual(Array(8).fill(27));
  const remap = [...DEFAULT_BUTTON_REMAP.slice(0, 28), 0, 1, 2, 3, 8, 9, 10, 26];
  const bytes = encodeButtonRemap(remap);
  expect([...bytes.slice(28)]).toEqual([0, 1, 2, 3, 8, 9, 10, 26, 0xa1]);
  expect(decodeButtonRemap(bytes)).toEqual(remap);
  const report = new Uint8Array(64);
  report[0] = REPORT_BUTTON_REMAP;
  report.set(bytes, 1);
  expect(decodeButtonRemap(new DataView(report.buffer))).toEqual(remap);
  report[36] = 28;
  expect(() => decodeButtonRemap(report)).toThrow("invalidRemap");
  expect(() => encodeButtonRemap([...remap.slice(0, -1), 28])).toThrow("invalidRemap");
});

test("legacy short and zero-padded reports have no editable zones", () => {
  const legacy = DEFAULT_BUTTON_REMAP.slice(0, BUTTON_REMAP_COUNT);
  const short = encodeButtonRemap(legacy);
  const padded = new Uint8Array(63);
  padded.set(short);
  expect(short.length).toBe(28);
  expect(decodeButtonRemap(short)).toEqual(legacy);
  expect(decodeButtonRemap(padded)).toEqual(legacy);
  expect(() => encodeButtonRemap([...legacy, 27])).toThrow("invalidRemapLength");
});

test("zone slots cannot be mistaken for stick directions when learning shortcuts", () => {
  const remap = [...DEFAULT_BUTTON_REMAP];
  remap[28] = 8;
  remap[8] = 9;
  remap[9] = 27;
  expect(resolvePhysicalButton(28, remap)).toBe(28);
  expect(resolvePhysicalButton(8, remap)).toBe(8);
  expect(resolvePhysicalButton(9, remap)).toBe(8);
});

test("WebHID verifies all eight slots before saving and can reset them", async () => {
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
    async receiveFeatureReport() { return new DataView(report.buffer); },
  } as unknown as HIDDevice);
  const remap = [...DEFAULT_BUTTON_REMAP];
  remap[28] = 0;
  remap[35] = 21;
  expect(await client.applyButtonRemap(remap)).toEqual(remap);
  expect(await client.applyButtonRemap(DEFAULT_BUTTON_REMAP)).toEqual(DEFAULT_BUTTON_REMAP);
  expect(writes).toEqual([0xfa, 0xf6, 0xfa, 0xf6]);
});
