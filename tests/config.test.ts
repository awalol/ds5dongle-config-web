import { describe, expect, test } from "bun:test";
import { Ds5BridgeHidClient } from "../src/protocol/ds5BridgeHid";
import {
  CONFIG_BODY_SIZE,
  CONFIG_BODY_VERSION,
  DEFAULT_CONFIG,
  SINGLE_PACKET_BUFFER_THRESHOLD,
  TOUCHPAD_MOUSE_TOGGLE_BUTTON_DEFAULT,
  TOUCHPAD_MOUSE_TOGGLE_BUTTON_DISALLOWED,
  TOUCHPAD_MOUSE_TOGGLE_BUTTON_OPTIONS,
  configsEqual,
  decodeConfigBody,
  decodeConfigReport,
  encodeConfigBody,
  isTouchpadMouseToggleButtonValid,
  normalizeConfig,
  shouldSuggestSinglePacket,
  validateConfig,
  type ConfigBody,
} from "../src/protocol/config";

const customized: ConfigBody = {
  ...DEFAULT_CONFIG,
  audioBufferLength: 20,
  pollingRateMode: 3,
  packetMode: 1,
  disconnectOnDock: true,
  sleepOnDock: true,
};

describe("config body wire layout", () => {
  test("WebHID discovers the feature and changes only the requested setting", async () => {
    const report = new Uint8Array(64);
    report[0] = 0xf7;
    report.set(encodeConfigBody(customized).slice(0, 41), 1);
    const commands: number[] = [];
    const client = new Ds5BridgeHidClient({
      opened: true,
      async receiveFeatureReport(id: number) {
        expect(id).toBe(0xf7);
        return new DataView(report.buffer);
      },
      async sendFeatureReport(id: number, data: Uint8Array) {
        expect(id).toBe(0xf6);
        expect(data.length).toBe(63);
        commands.push(data[0]);
        if (data[0] === 1) {
          expect(data.slice(1, 42)).toEqual(report.slice(1, 42));
          expect(data[43]).toBe(1);
          report.set(data.slice(1), 1);
        }
      },
    } as unknown as HIDDevice);
    expect(await client.readConfig()).toEqual(customized);
    expect(client.supportsDockEvents).toBe(false);
    report[43] = 1;
    expect(await client.readConfig()).toEqual(customized);
    expect(client.supportsDockEvents).toBe(true);
    for (const dockEvents of [true, false]) {
      const config = { ...customized, dockEvents };
      expect(await client.applyConfig(config)).toEqual(config);
    }
    expect(commands).toEqual([1, 1]); // No implicit flash write or reconnect.
  });

  test("keeps version 5 and extends the body to 43 bytes", () => {
    const bytes = encodeConfigBody(customized);

    expect(CONFIG_BODY_VERSION).toBe(5);
    expect(CONFIG_BODY_SIZE).toBe(43);
    expect(bytes.length).toBe(43);
    expect(bytes[0]).toBe(5);
    expect(bytes[22]).toBe(1); // packet_mode
    expect(bytes[23]).toBe(1); // disconnect_on_dock
    expect(bytes[24]).toBe(1); // sleep_on_dock
    expect([...bytes.slice(41)]).toEqual([0, 1]);
  });

  test("dock events are opt-in and require a marker even on padded v5 reports", () => {
    const enabled = { ...DEFAULT_CONFIG, dockEvents: true };
    expect(configsEqual(enabled, DEFAULT_CONFIG)).toBe(false);
    expect(normalizeConfig(enabled)).toEqual(enabled);
    const bytes = encodeConfigBody(enabled);
    expect([...bytes.slice(41)]).toEqual([1, 1]);
    for (const prefix of [[], [0xf7]]) {
      const report = new Uint8Array([...prefix, ...bytes]);
      expect(decodeConfigReport(report)).toMatchObject({ supportsDockEvents: true, config: enabled });
      const old = report.slice(0, prefix.length + 41);
      const padded = new Uint8Array(64);
      padded.set(old);
      padded[prefix.length + 41] = 1;
      for (const legacy of [old, padded, report.slice(0, -1)]) {
        expect(decodeConfigReport(legacy)).toMatchObject({ supportsDockEvents: false, config: DEFAULT_CONFIG });
      }
    }
  });

  test("preserves the original yellow for short and zero-padded legacy reports", () => {
    const bytes = encodeConfigBody(customized);
    expect([...bytes.slice(31, 37)]).toEqual([255, 215, 0, 0, 0, 1]);
    const legacy = bytes.slice(0, 31);
    const padded = new Uint8Array(63);
    padded.set(legacy);
    expect(decodeConfigBody(legacy)).toEqual(customized);
    expect(decodeConfigBody(padded)).toEqual(customized);
  });

  test("distinguishes black from missing RGB and round trips the switches independently", () => {
    for (const lightbarColor of [{ r: 0, g: 0, b: 0 }, { r: 17, g: 76, b: 255 }]) {
      for (const resetLightOnExit of [false, true]) {
        for (const lockLight of [false, true]) {
          const config = { ...customized, lightbarColor, resetLightOnExit, lockLight };
          const bytes = encodeConfigBody(config);
          expect([...bytes.slice(31, 37)]).toEqual([
            lightbarColor.r, lightbarColor.g, lightbarColor.b, Number(resetLightOnExit), Number(lockLight), 1,
          ]);
          expect(decodeConfigBody(new Uint8Array([0xf7, ...bytes]))).toEqual(config);
        }
      }
    }
  });

  test("tracks the player light switch independently and requires its presence marker", () => {
    const enabled = { ...customized, playerLightBattery: true };
    const bytes = encodeConfigBody(enabled);
    expect([...encodeConfigBody(customized).slice(37, 39)]).toEqual([0, 1]);
    expect([...bytes.slice(37, 39)]).toEqual([1, 1]);
    expect(configsEqual(customized, enabled)).toBe(false);
    expect(normalizeConfig(enabled)).toEqual(enabled);
    expect(decodeConfigBody(new Uint8Array([0xf7, ...bytes]))).toEqual(enabled);
    expect(decodeConfigBody(bytes.slice(0, 37))).toEqual(customized);
    expect(decodeConfigBody(bytes.slice(0, 38))).toEqual(customized);
    bytes[38] = 0;
    expect(decodeConfigBody(bytes)).toEqual(customized);
  });

  test("encodes and validates touchpad mouse toggle button with PS default and presence marker", () => {
    expect(DEFAULT_CONFIG.touchpadMouseToggleButton).toBe(TOUCHPAD_MOUSE_TOGGLE_BUTTON_DEFAULT);
    expect(TOUCHPAD_MOUSE_TOGGLE_BUTTON_DEFAULT).toBe(20);
    expect([...encodeConfigBody(customized).slice(39, 41)]).toEqual([20, 1]);

    for (const button of [0, 12, 20, 22, 26, 27]) {
      const updated = { ...customized, touchpadMouseToggleButton: button };
      const bytes = encodeConfigBody(updated);
      expect([...bytes.slice(39, 41)]).toEqual([button, 1]);
      expect(decodeConfigBody(bytes)).toEqual(updated);
      expect(decodeConfigBody(new Uint8Array([0xf7, ...bytes]))).toEqual(updated);
    }

    // Legacy 39-byte / 40-byte / missing-presence reports default back to PS (20).
    const muteBytes = encodeConfigBody({ ...customized, touchpadMouseToggleButton: 22 });
    expect(decodeConfigBody(muteBytes.slice(0, 39))).toEqual(customized);
    expect(decodeConfigBody(muteBytes.slice(0, 40))).toEqual(customized);
    const missingMarker = new Uint8Array(muteBytes);
    missingMarker[40] = 0;
    expect(decodeConfigBody(missingMarker)).toEqual(customized);

    // Touchpad click (21) and out-of-range values are rejected and normalized back to default.
    for (const invalid of [-1, TOUCHPAD_MOUSE_TOGGLE_BUTTON_DISALLOWED, 28, 255, 1.5]) {
      expect(isTouchpadMouseToggleButtonValid(invalid)).toBe(false);
      expect(
        validateConfig({ ...DEFAULT_CONFIG, touchpadMouseToggleButton: invalid }).map((issue) => issue.field),
      ).toEqual(["touchpadMouseToggleButton"]);
      expect(
        normalizeConfig({ ...DEFAULT_CONFIG, touchpadMouseToggleButton: invalid }).touchpadMouseToggleButton,
      ).toBe(TOUCHPAD_MOUSE_TOGGLE_BUTTON_DEFAULT);
    }

    expect(configsEqual(customized, { ...customized, touchpadMouseToggleButton: 22 })).toBe(false);
    expect(new Set(TOUCHPAD_MOUSE_TOGGLE_BUTTON_OPTIONS).size).toBe(TOUCHPAD_MOUSE_TOGGLE_BUTTON_OPTIONS.length);
    expect(TOUCHPAD_MOUSE_TOGGLE_BUTTON_OPTIONS).not.toContain(TOUCHPAD_MOUSE_TOGGLE_BUTTON_DISALLOWED);
  });

  test("validates RGB and includes all light bar settings in dirty checks", () => {
    const config = { ...customized, lightbarColor: { r: -1, g: 3.6, b: 256 } };
    expect(validateConfig(config)).toEqual([{ field: "lightbarColor" }]);
    const normalized = normalizeConfig(config);
    expect(normalized.lightbarColor).toEqual({ r: 0, g: 4, b: 255 });
    expect(configsEqual(customized, normalized)).toBe(false);
    expect(configsEqual(customized, { ...customized, lockLight: true })).toBe(false);
    expect(configsEqual(customized, { ...customized, resetLightOnExit: true })).toBe(false);
    expect(configsEqual(customized, normalizeConfig(customized))).toBe(true);
  });

  test("encodes the touchpad mouse fields at bytes 25-30", () => {
    const touchpad: ConfigBody = {
      ...customized,
      touchpadMouse: 2,
      touchpadMouseSpeed: 5,
      touchpadMouseScrollSpeed: 20,
      touchpadMouseScrollInvert: true,
      touchpadMouseTap: false,
      touchpadMouseAccel: 0,
    };
    const bytes = encodeConfigBody(touchpad);

    expect([...bytes.slice(25, 31)]).toEqual([2, 5, 20, 1, 1, 0]); // tap is stored as tap_disable
    expect(decodeConfigBody(bytes)).toEqual(touchpad);
  });

  test("decodes 25-byte bodies and zero padding with touchpad mouse defaults", () => {
    const touchpad: ConfigBody = { ...customized, touchpadMouse: 1, touchpadMouseSpeed: 7 };
    const legacy = encodeConfigBody(touchpad).slice(0, 25);
    const zeroPadded = new Uint8Array([...legacy, 0, 0, 0, 0, 0, 0]);

    expect(decodeConfigBody(legacy)).toEqual(customized);
    // Older firmware pads the feature report with zeros. Every touchpad field reads as its default,
    // except acceleration, where 0 is a real setting (off).
    expect(decodeConfigBody(zeroPadded)).toEqual({ ...customized, touchpadMouseAccel: 0 });
  });

  test("rejects touchpad mouse values the firmware cannot store", () => {
    expect(
      validateConfig({ ...DEFAULT_CONFIG, touchpadMouse: 3 as ConfigBody["touchpadMouse"] }).map((issue) => issue.field),
    ).toEqual(["touchpadMouse"]);
    expect(
      validateConfig({ ...DEFAULT_CONFIG, touchpadMouseSpeed: 0, touchpadMouseScrollSpeed: 21, touchpadMouseAccel: 11 }).map(
        (issue) => issue.field,
      ),
    ).toEqual(["touchpadMouseSpeed", "touchpadMouseScrollSpeed", "touchpadMouseAccel"]);
  });

  test("round-trips the new packet fields, with and without a report id prefix", () => {
    expect(decodeConfigBody(encodeConfigBody(customized))).toEqual(customized);
    expect(decodeConfigBody(new Uint8Array([0xf7, ...encodeConfigBody(customized)]))).toEqual(customized);
  });

  test("decodes legacy 24-byte config bodies with sleepOnDock defaulting to false", () => {
    const legacy = encodeConfigBody(customized).slice(0, 24);

    expect(decodeConfigBody(legacy)).toEqual({ ...customized, sleepOnDock: false });
    expect(decodeConfigBody(new Uint8Array([0xf7, ...legacy]))).toEqual({
      ...customized,
      sleepOnDock: false,
    });
  });

  test("accepts both the 1000 Hz and the real-time polling modes", () => {
    for (const pollingRateMode of [2, 3] as const) {
      const config: ConfigBody = { ...DEFAULT_CONFIG, pollingRateMode };

      expect(validateConfig(config)).toEqual([]);
      expect(decodeConfigBody(encodeConfigBody(config)).pollingRateMode).toBe(pollingRateMode);
    }
  });

  test("rejects polling and packet modes the firmware cannot store", () => {
    expect(
      validateConfig({ ...DEFAULT_CONFIG, pollingRateMode: 4 as ConfigBody["pollingRateMode"] }).map(
        (issue) => issue.field,
      ),
    ).toEqual(["pollingRateMode"]);
    expect(
      validateConfig({ ...DEFAULT_CONFIG, packetMode: 2 as ConfigBody["packetMode"] }).map((issue) => issue.field),
    ).toEqual(["packetMode"]);
  });

  test("normalizes stray values back into range", () => {
    const normalized = normalizeConfig({
      ...DEFAULT_CONFIG,
      pollingRateMode: 9 as ConfigBody["pollingRateMode"],
      packetMode: 7 as ConfigBody["packetMode"],
      disconnectOnDock: 1 as unknown as boolean,
    });

    expect(normalized.pollingRateMode).toBe(3);
    expect(normalized.packetMode).toBe(1);
    expect(normalized.disconnectOnDock).toBe(true);
  });

  test("compares the new fields when detecting unsaved edits", () => {
    expect(configsEqual(DEFAULT_CONFIG, { ...DEFAULT_CONFIG })).toBe(true);
    expect(configsEqual(DEFAULT_CONFIG, { ...DEFAULT_CONFIG, packetMode: 1 })).toBe(false);
    expect(configsEqual(DEFAULT_CONFIG, { ...DEFAULT_CONFIG, disconnectOnDock: true })).toBe(false);
    expect(configsEqual(DEFAULT_CONFIG, { ...DEFAULT_CONFIG, sleepOnDock: true })).toBe(false);
  });
});

describe("single packet suggestion", () => {
  test("uses 32 as the threshold", () => {
    expect(SINGLE_PACKET_BUFFER_THRESHOLD).toBe(32);
  });

  test("suggests single packet only for small buffers in double packet mode", () => {
    const suggest = (audioBufferLength: number, packetMode: 0 | 1) =>
      shouldSuggestSinglePacket({ audioBufferLength, packetMode });

    expect(suggest(16, 0)).toBe(true);
    expect(suggest(31, 0)).toBe(true);
    expect(suggest(32, 0)).toBe(false);
    expect(suggest(31, 1)).toBe(false);
    expect(suggest(48, 0)).toBe(false);
  });
});

async function readStatus(bytes: number[]) {
  const client = new Ds5BridgeHidClient({
    opened: true,
    async receiveFeatureReport(id: number) {
      expect(id).toBe(0xf9);
      return new DataView(Uint8Array.from(bytes).buffer);
    },
  } as unknown as HIDDevice);
  return client.readSignalStrength();
}

test("OnReconnect uses bit 1 in status byte 4, with or without the report ID", async () => {
  for (const prefix of [[], [0xf9]]) {
    for (const caps of [0, 1, 2, 3]) {
      const report = await readStatus([...prefix, -52, 0x80, 0, 0, caps]);
      expect(report.supportsOnReconnect).toBe(Boolean(caps & 2));
    }
    expect((await readStatus([...prefix, -52, 0x82])).supportsOnReconnect).toBe(false);
    expect((await readStatus([...prefix, -52, 0, 0, 0, 2])).supportsOnReconnect).toBe(false);
  }
});
