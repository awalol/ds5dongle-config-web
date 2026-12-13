import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { RemapPage } from "../src/components/remap/RemapPage";
import { resources } from "../src/i18n/locales";
import type { UseDs5BridgeResult } from "../src/hooks/useDs5Bridge";
import {
  DEFAULT_BUTTON_REMAP,
  REMAP_SLOT_COUNT,
  createDefaultStickRemap,
  type StickRemapSlot,
} from "../src/protocol/buttons";

async function renderRemapPage(
  language: string,
  initialSource: number,
  stickRemap: StickRemapSlot[] | null = createDefaultStickRemap(),
) {
  const i18n = createInstance();
  await i18n.init({ resources, lng: language, fallbackLng: "en" });
  const bridge = {
    client: {},
    controllerModel: "dualsense",
    buttonRemap: [...DEFAULT_BUTTON_REMAP],
    stickRemap,
    operation: null,
    isConnected: true,
    isButtonRemapDirty: false,
    readButtonSettings: async () => undefined,
    setButtonRemap: () => undefined,
    setStickRemap: () => undefined,
    resetButtonRemap: () => undefined,
    saveButtonRemap: async () => undefined,
  } as unknown as UseDs5BridgeResult;

  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18n}>
      <RemapPage bridge={bridge} initialSource={initialSource} />
    </I18nextProvider>,
  );

  return { html, t: i18n.t.bind(i18n) };
}

for (const language of ["en", "zh", "fr", "ru"]) {
  test(`${language}: renders stick direction grid, percentage threshold, and trigger mode controls`, async () => {
    const stick = createDefaultStickRemap();
    stick[0] = { target: 18, threshold: 92, hold: false }; // Left stick Up -> L3 @ 92%
    const { html, t } = await renderRemapPage(language, REMAP_SLOT_COUNT, stick);

    expect(html).toContain(t("remap.stickDirections"));
    expect(html).toContain(t("remap.stickThreshold"));
    expect(html).toContain(t("remap.stickTriggerMode"));
    expect(html).toContain(t("remap.stickModePulse"));
    expect(html).toContain(t("remap.stickModeHold"));
    expect(html).toContain("92%");
    expect(html).toContain(t("buttons.leftStickUp"));
    expect(html).toContain(t("buttons.l3"));
  });
}

test("shows unavailable notice on legacy firmware when a stick is selected", async () => {
  const { html, t } = await renderRemapPage("zh", 18, null);
  expect(html).toContain(t("remap.stickUnavailable"));
  expect(html).not.toContain("stick-threshold-input");
});
