import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { ConfigPanel } from "../src/components/ConfigPanel";
import { getRoute, type ConfigGroup } from "../src/navigation";
import { PlayerLightBatteryHelp } from "../src/components/config/PlayerLightBatteryHelp";
import { resources } from "../src/i18n/locales";
import type { UseDs5BridgeResult } from "../src/hooks/useDs5Bridge";
import { DEFAULT_CONFIG, type ConfigBody } from "../src/protocol/config";

async function renderConfigPanel(
  language: string, group: ConfigGroup, overrides: Partial<ConfigBody> = {}, supportsDockEvents: boolean | null = false,
  supportsOnReconnect = false,
) {
  const i18n = createInstance();
  await i18n.init({
    resources,
    lng: language,
    fallbackLng: "en",
    interpolation: { escapeValue: false },
  });
  const bridge = {
    client: supportsDockEvents === null ? null : { supportsDockEvents },
    supportsOnReconnect,
    config: supportsDockEvents === null ? null : { ...DEFAULT_CONFIG, ...overrides },
    draft: { ...DEFAULT_CONFIG, ...overrides },
    issues: [],
    isConnected: supportsDockEvents !== null,
    setDraftField: () => undefined,
  } as unknown as UseDs5BridgeResult;

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <ConfigPanel bridge={bridge} group={group} />
    </I18nextProvider>,
  );

  return { html, t: i18n.t.bind(i18n) };
}

test("configuration links select the requested page and preserve the default route", () => {
  for (const hash of ["", "#config", "#config/controller", "#config/unknown"]) {
    expect(getRoute(hash)).toEqual({ page: "config", group: "controller" });
  }
  for (const group of ["audio", "touchpad", "system"]) {
    expect(getRoute(`#config/${group}`)).toEqual({ page: "config", group });
  }
});

for (const language of ["en", "zh"]) {
  test(`${language}: warns below 32 frames and offers single packet mode`, async () => {
    const { html, t } = await renderConfigPanel(language, "audio", { audioBufferLength: 31, packetMode: 0 });

    expect(html).toContain("config-inline-hint");
    expect(html).toContain(t("config.singlePacketHint"));
    expect(html).toContain(t("config.enableSinglePacket"));
  });
}

test("hides the hint at 32 frames and when single packet mode is already on", async () => {
  const atThreshold = await renderConfigPanel("en", "audio", { audioBufferLength: 32, packetMode: 0 });
  const alreadySingle = await renderConfigPanel("en", "audio", { audioBufferLength: 16, packetMode: 1 });

  expect(atThreshold.html).not.toContain("config-inline-hint");
  expect(alreadySingle.html).not.toContain("config-inline-hint");
});

test("offers 250, 500, 1000 Hz and real-time polling modes in USB & system", async () => {
  const { html } = await renderConfigPanel("en", "system");
  const controller = await renderConfigPanel("en", "controller");

  for (const label of ["250 Hz", "500 Hz", "1000 Hz", "Real-time"]) {
    expect(html).toContain(label);
    expect(controller.html).not.toContain(label);
  }
});

test("renders packet and dock toggles only on their respective pages", async () => {
  const { html, t } = await renderConfigPanel("en", "audio", { packetMode: 1 });
  const system = await renderConfigPanel("en", "system", { disconnectOnDock: true, sleepOnDock: true });
  expect(html).toContain(t("config.packetMode"));
  expect(html).not.toContain(t("config.disconnectOnDock"));
  expect(system.html).not.toContain(t("config.packetMode"));
  expect(system.html).toContain(t("config.disconnectOnDock"));
  expect(system.html).toContain(t("config.sleepOnDock"));
});

test("System shows Dock Events before connection and explains why older firmware cannot enable it", async () => {
  for (const language of Object.keys(resources)) {
    const { html, t } = await renderConfigPanel(language, "system", { dockEvents: true }, true);
    const label = t("config.dockEvents");
    const dockSwitch = (page: string) =>
      page.match(/<input\b[^>]*>/g)?.find((input) => input.includes(`aria-label="${label}"`));
    expect(dockSwitch(html)).toContain('aria-checked="true"');
    expect(dockSwitch(html)).not.toContain("disabled");
    expect(html).toContain(t("config.dockEventsTiming"));
    expect(html).not.toContain("OnReconnect");
    const current = await renderConfigPanel(language, "system", { dockEvents: true }, true, true);
    expect(current.html).toContain(t("config.dockEventsWithReconnect"));
    expect(current.html).toContain("OnReconnect");
    expect(dockSwitch(current.html)).toContain('aria-checked="true"');
    expect((await renderConfigPanel(language, "system", {}, false, true)).html).not.toContain("OnReconnect");
    expect(t("config.help.dockEvents")).toContain("USB");
    const legacy = await renderConfigPanel(language, "system");
    expect(dockSwitch(legacy.html)).toContain("disabled");
    expect(legacy.html).toContain(t("config.dockEventsUpgrade"));
    const offline = await renderConfigPanel(language, "system", {}, null);
    expect(dockSwitch(offline.html)).toContain("disabled");
    expect(offline.html).toContain(t("config.dockEventsConnect"));
    expect((await renderConfigPanel(language, "controller", {}, true)).html).not.toContain(label);
  }
});

test("shows a light bar swatch, RGB fields and player light controls", async () => {
  const { html, t } = await renderConfigPanel("zh", "controller");
  expect(html).toContain("#FFD700");
  expect(html).toContain("游戏退出以后重设灯光");
  expect(t("config.help.resetLightOnExit")).toBe("在收到ResetLight以后重写灯光");
  expect(html).toContain("锁定灯光");
  expect(html).toContain("用玩家指示灯显示电量");
  for (const channel of ["R", "G", "B"]) {
    expect(html).toContain(`>${channel}<input`);
  }
});

test("shows the five battery ranges with the firmware's symmetric player lights", async () => {
  const i18n = createInstance();
  await i18n.init({ resources, lng: "zh" });
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <PlayerLightBatteryHelp />
    </I18nextProvider>,
  );
  const rows = [...html.matchAll(/<dt>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)];
  expect(rows.map(([, range, icons]) => {
    const pattern = [...icons.matchAll(/<svg[^>]*>/g)].map(([svg]) => svg.includes("fill-current") ? "●" : "○");
    return [range, pattern.join("")];
  })).toEqual([
    ["0–20%", "○○●○○"],
    ["21–40%", "○●○●○"],
    ["41–60%", "○●●●○"],
    ["61–80%", "●●○●●"],
    ["81–100%", "●●●●●"],
  ]);
});

for (const language of ["en", "zh", "fr", "ru"]) {
  test(`${language}: renders touchpad mouse toggle button selector with DS5 icon and dynamic gesture text`, async () => {
    const defaultView = await renderConfigPanel(language, "touchpad", {
      touchpadMouse: 1,
      touchpadMouseToggleButton: 20,
    });
    expect(defaultView.html).toContain(defaultView.t("config.touchpadMouseToggleButton"));
    expect(defaultView.html).toContain('data-ds5-icon="20"');
    expect(defaultView.html).toContain(
      defaultView.t("config.touchpadMouseGestures.toggle", { button: defaultView.t("buttons.home") }),
    );

    const muteView = await renderConfigPanel(language, "touchpad", {
      touchpadMouse: 1,
      touchpadMouseToggleButton: 22,
    });
    expect(muteView.html).toContain('data-ds5-icon="22"');
    expect(muteView.html).toContain(
      muteView.t("config.touchpadMouseGestures.toggle", { button: muteView.t("buttons.mute") }),
    );

    const disabledView = await renderConfigPanel(language, "touchpad", {
      touchpadMouse: 1,
      touchpadMouseToggleButton: 27,
    });
    expect(disabledView.html).toContain('data-ds5-icon="27"');
    expect(disabledView.html).toContain(disabledView.t("config.touchpadMouseGestures.toggleDisabled"));
  });
}
