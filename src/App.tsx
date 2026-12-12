import { lazy, Suspense, useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import Paper from "@mui/material/Paper";
import LinearProgress from "@mui/material/LinearProgress";
import { themes } from "./theme";
import { ActionsPanel } from "./components/ActionsPanel";
import { AppFooter } from "./components/AppFooter";
import { AppHeader } from "./components/AppHeader";
import { AppNavigation } from "./components/AppNavigation";
import { ConfigPanel } from "./components/ConfigPanel";
import { DeviceStrip } from "./components/DeviceStrip";
import { NoticeList } from "./components/NoticeList";
import { useDs5Bridge } from "./hooks/useDs5Bridge";
import { useTheme } from "./hooks/useTheme";
import { getRoute } from "./navigation";

const RemapPage = lazy(() => import("./components/remap/RemapPage").then(({ RemapPage }) => ({ default: RemapPage })));
const ShortcutsPage = lazy(() => import("./components/shortcuts/ShortcutsPage").then(({ ShortcutsPage }) => ({ default: ShortcutsPage })));

export default function App() {
  const { t } = useTranslation();
  const bridge = useDs5Bridge();
  const theme = useTheme();
  const isBusy = bridge.operation !== null;
  const [route, setRoute] = useState(() => window.location.hash);
  const { page: activePage, group } = getRoute(route);

  useEffect(() => {
    if (!bridge.error) {
      return;
    }

    toast.error(bridge.error, { id: "bridge-error" });
    bridge.clearError();
  }, [bridge.error, bridge.clearError]);

  useEffect(() => {
    const handleNavigation = () => {
      setRoute(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handleNavigation);
    return () => window.removeEventListener("hashchange", handleNavigation);
  }, []);

  return (
    <ThemeProvider theme={themes[theme.resolvedTheme]}>
      <CssBaseline />
      <Toaster
        position="top-right"
        toastOptions={{
          className: "app-toast",
          duration: 4200,
          style: {
            background: "var(--card)",
            color: "var(--card-foreground)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            boxShadow: "0 16px 42px rgba(16, 24, 40, 0.12)",
          },
          error: {
            iconTheme: {
              primary: "var(--destructive)",
              secondary: "var(--card)",
            },
          },
        }}
      />
      <div className="app-shell">
        <AppHeader theme={theme.theme} onThemeChange={theme.setTheme} />
        <AppNavigation page={activePage} group={group} />
        <main className="app-layout">
          <NoticeList supported={bridge.supported} />
          <DeviceStrip
            authorizedDevices={bridge.authorizedDevices}
            connected={bridge.isConnected}
            statusText={bridge.statusText}
            deviceLabel={bridge.deviceLabel}
            firmwareVersion={bridge.firmwareVersion}
            battery={bridge.battery}
            signalStrengthRssi={bridge.signalStrengthRssi}
            audioActivity={bridge.audioActivity}
            isBusy={isBusy}
            supported={bridge.supported}
            onConnect={bridge.connect}
            onConnectAuthorized={bridge.connectAuthorized}
            onReconnect={bridge.reconnectUsb}
            needsReconnect={bridge.needsUsbReconnect}
          />
          {activePage === "config" && (
            <Paper component="section" className="feature-page">
              <ActionsPanel bridge={bridge} isBusy={isBusy} group={group} />
              <ConfigPanel bridge={bridge} group={group} />
            </Paper>
          )}
          <Suspense fallback={<LinearProgress aria-label={t(`nav.${activePage}`)} />}>
            {activePage === "remap" && <RemapPage bridge={bridge} />}
            {activePage === "shortcuts" && <ShortcutsPage bridge={bridge} />}
          </Suspense>
          <AppFooter />
        </main>
      </div>
    </ThemeProvider>
  );
}
