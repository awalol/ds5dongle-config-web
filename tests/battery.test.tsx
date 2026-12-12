import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { DeviceStrip } from "../src/components/DeviceStrip";
import { resources } from "../src/i18n/locales";
import {
  decodeBatteryState,
  observeBatteryState,
  STATE_REPORT_ID,
  type ControllerBatteryState,
} from "../src/protocol/controllerState";

function batteryReport(statusByte: number, length = 63): DataView {
  const bytes = new Uint8Array(length);
  if (length > 52) {
    bytes[52] = statusByte;
  }
  return new DataView(bytes.buffer);
}

function createFakeHidDevice() {
  const listeners = new Set<(event: HIDInputReportEvent) => void>();
  const device = {
    opened: true,
    addEventListener(type: string, listener: (event: HIDInputReportEvent) => void) {
      if (type === "inputreport") {
        listeners.add(listener);
      }
    },
    removeEventListener(type: string, listener: (event: HIDInputReportEvent) => void) {
      if (type === "inputreport") {
        listeners.delete(listener);
      }
    },
  } as unknown as HIDDevice;

  const emitReport = (reportId: number, statusByte: number) => {
    const event = {
      device,
      reportId,
      data: batteryReport(statusByte),
    } as HIDInputReportEvent;
    for (const listener of [...listeners]) {
      listener(event);
    }
  };

  return {
    device,
    emitReport,
    listenerCount: () => listeners.size,
  };
}

async function renderDeviceStrip(
  language: string,
  battery: ControllerBatteryState | null,
  connected = true,
) {
  const i18n = createInstance();
  await i18n.init({ resources, lng: language, fallbackLng: "en" });

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <DeviceStrip
        authorizedDevices={[]}
        connected={connected}
        statusText="Connected"
        needsReconnect={false}
        onReconnect={() => undefined}
        deviceLabel="DualSense · 054C:0CE6"
        firmwareVersion="0.8.1"
        battery={battery}
        signalStrengthRssi={-52}
        audioActivity={null}
        isBusy={false}
        supported={true}
        onConnect={() => undefined}
        onConnectAuthorized={() => undefined}
      />
    </I18nextProvider>,
  );

  return { html, t: i18n.t.bind(i18n) };
}

describe("DualSense input report battery decoding", () => {
  test("decodes discharging levels 0..10 using Sony's 10% bucket midpoints", () => {
    const expectedPercents = [5, 15, 25, 35, 45, 55, 65, 75, 85, 95, 100];
    expectedPercents.forEach((percent, rawLevel) => {
      expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(rawLevel))).toEqual({
        percent,
        rawLevel,
        status: "discharging",
      });
    });
  });

  test("decodes charging, full, and error power states", () => {
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x15))).toEqual({
      percent: 55,
      rawLevel: 5,
      status: "charging",
    });
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x1a))).toEqual({
      percent: 100,
      rawLevel: 10,
      status: "charging",
    });
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x20))).toEqual({
      percent: 100,
      rawLevel: 0,
      status: "full",
    });
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x28))).toEqual({
      percent: 100,
      rawLevel: 8,
      status: "full",
    });

    for (const statusByte of [0xa0, 0xb0, 0xf0]) {
      expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(statusByte))).toEqual({
        percent: null,
        rawLevel: 0,
        status: "error",
      });
    }
  });

  test("ignores wrong report ids, short payloads, and out-of-range values", () => {
    expect(decodeBatteryState(0x02, batteryReport(0x08))).toBeNull();
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x08, 52))).toBeNull();
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x0b))).toBeNull();
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x1f))).toBeNull();
    expect(decodeBatteryState(STATE_REPORT_ID, batteryReport(0x30))).toBeNull();
  });
});

describe("observeBatteryState periodic sampling", () => {
  test("detaches after reading one report and re-samples after the interval", async () => {
    const fake = createFakeHidDevice();
    const seen: (ControllerBatteryState | null)[] = [];

    const stop = observeBatteryState(fake.device, (battery) => seen.push(battery), {
      intervalMs: 30,
      staleTimeoutMs: 25,
    });

    try {
      expect(fake.listenerCount()).toBe(1);

      // Non-state reports are ignored while waiting.
      fake.emitReport(0x02, 0x05);
      expect(fake.listenerCount()).toBe(1);
      expect(seen).toEqual([]);

      // First valid report updates immediately and detaches the listener.
      fake.emitReport(STATE_REPORT_ID, 0x08);
      expect(fake.listenerCount()).toBe(0);
      expect(seen).toEqual([{ percent: 85, rawLevel: 8, status: "discharging" }]);

      // Reports arriving during the cooldown do not trigger listeners.
      fake.emitReport(STATE_REPORT_ID, 0x16);
      expect(seen).toHaveLength(1);

      // After the interval, sampling resumes and captures the new charging state.
      await Bun.sleep(45);
      expect(fake.listenerCount()).toBe(1);
      fake.emitReport(STATE_REPORT_ID, 0x16);
      expect(fake.listenerCount()).toBe(0);
      expect(seen).toEqual([
        { percent: 85, rawLevel: 8, status: "discharging" },
        { percent: 65, rawLevel: 6, status: "charging" },
      ]);
    } finally {
      stop();
    }

    expect(fake.listenerCount()).toBe(0);
  });

  test("clears stale battery when controller reports stop and recovers when they resume", async () => {
    const fake = createFakeHidDevice();
    const seen: (ControllerBatteryState | null)[] = [];

    const stop = observeBatteryState(fake.device, (battery) => seen.push(battery), {
      intervalMs: 20,
      staleTimeoutMs: 20,
    });

    try {
      fake.emitReport(STATE_REPORT_ID, 0x07);
      expect(seen).toEqual([{ percent: 75, rawLevel: 7, status: "discharging" }]);

      // Wait past interval + stale timeout without sending any reports.
      await Bun.sleep(60);
      expect(seen).toEqual([{ percent: 75, rawLevel: 7, status: "discharging" }, null]);
      expect(fake.listenerCount()).toBe(1);

      // Controller comes back online and immediately updates battery.
      fake.emitReport(STATE_REPORT_ID, 0x20);
      expect(seen).toEqual([
        { percent: 75, rawLevel: 7, status: "discharging" },
        null,
        { percent: 100, rawLevel: 0, status: "full" },
      ]);
      expect(fake.listenerCount()).toBe(0);
    } finally {
      stop();
    }
  });
});

describe("DeviceStrip battery rendering", () => {
  for (const language of ["en", "zh", "fr", "ru"]) {
    test(`${language}: renders battery states with localized labels`, async () => {
      const unknown = await renderDeviceStrip(language, null);
      expect(unknown.html).toContain(unknown.t("device.battery"));
      expect(unknown.html).toContain(unknown.t("device.batteryUnknown"));
      expect(unknown.html).toContain('data-battery-state="unknown"');

      const low = await renderDeviceStrip(language, { percent: 15, rawLevel: 1, status: "discharging" });
      expect(low.html).toContain("15%");
      expect(low.html).toContain('data-battery-state="low"');

      const charging = await renderDeviceStrip(language, { percent: 65, rawLevel: 6, status: "charging" });
      expect(charging.html).toContain(`65% · ${charging.t("device.batteryCharging")}`);
      expect(charging.html).toContain('data-battery-state="charging"');

      const full = await renderDeviceStrip(language, { percent: 100, rawLevel: 10, status: "full" });
      expect(full.html).toContain(`100% · ${full.t("device.batteryFull")}`);
      expect(full.html).toContain('data-battery-state="full"');

      const error = await renderDeviceStrip(language, { percent: null, rawLevel: 0, status: "error" });
      expect(error.html).toContain(error.t("device.batteryError"));
      expect(error.html).toContain('data-battery-state="error"');
    });
  }

  test("hides battery metadata when disconnected", async () => {
    const disconnected = await renderDeviceStrip("zh", { percent: 85, rawLevel: 8, status: "discharging" }, false);
    expect(disconnected.html).not.toContain("device-battery-value");
    expect(disconnected.html).not.toContain("85%");
  });
});
