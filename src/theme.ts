import { createTheme } from "@mui/material/styles";

function createBridgeTheme(mode: "light" | "dark") {
  const dark = mode === "dark";
  const primary = dark ? "#abc7ff" : "#245cb3";
  const onPrimary = dark ? "#002f65" : "#ffffff";
  const container = dark ? "#264673" : "#d9e7ff";
  const onContainer = dark ? "#d9e7ff" : "#102f56";
  const surface = dark ? "#101418" : "#f1f4f9";
  const paper = dark ? "#181c21" : "#ffffff";
  const low = dark ? "#20252c" : "#f5f7fb";
  const surfaceContainer = dark ? "#262c34" : "#edf1f8";
  const surfaceContainerHigh = dark ? "#2e353f" : "#e3e9f3";
  const text = dark ? "#e2e6ec" : "#191c20";
  const secondary = dark ? "#c2c7d2" : "#4b515c";
  const outline = dark ? "#8e95a2" : "#747a85";
  const divider = dark ? "#383e47" : "#dfe3eb";
  const error = dark ? "#ffb4ab" : "#ba1a1a";
  const errorContainer = dark ? "#5b1c1a" : "#ffdad6";
  const onErrorContainer = dark ? "#ffdad6" : "#410002";

  return createTheme({
    palette: {
      mode, primary: { main: primary, contrastText: onPrimary },
      background: { default: surface, paper },
      text: { primary: text, secondary },
      divider, error: { main: error },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: '"Roboto Variable", "PingFang SC", "Microsoft YaHei", sans-serif',
      button: { textTransform: "none", letterSpacing: 0, lineHeight: 1.35, fontWeight: 550 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          ":root": {
            "color-scheme": mode,
            "--background": surface, "--foreground": text, "--card": paper, "--card-foreground": text,
            "--primary": primary, "--primary-foreground": onPrimary, "--secondary": low,
            "--surface-container": surfaceContainer, "--surface-container-high": surfaceContainerHigh,
            "--muted-foreground": secondary, "--border": divider, "--ring": primary,
            "--destructive": error, "--error-container": errorContainer, "--on-error-container": onErrorContainer,
            "--radius": "24px", "--outline": outline,
            "--app-heading": text, "--app-label": secondary, "--app-panel-border": divider,
            "--app-interactive": primary, "--app-interactive-soft": container, "--on-container": onContainer,
            "--app-success": dark ? "#86dcad" : "#006c47",
            "--app-success-bg": dark ? "#143827" : "#d3f5e3",
            "--app-modified": dark ? "#fbbf24" : "#d97706",
            "--app-warning": dark ? "#ffdea6" : "#714500",
            "--app-warning-bg": dark ? "#493615" : "#fff0cf",
            "--app-warning-border": dark ? "#6e5428" : "#f4d89e",
            "--app-error": error,
          },
        },
      },
      MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: "none" } } },
      MuiButton: {
        defaultProps: { disableElevation: true, variant: "contained" },
        styleOverrides: {
          root: { borderRadius: 100, minHeight: 40, paddingInline: 18, gap: 8, "& svg": { flexShrink: 0 } },
          outlined: { borderColor: outline },
          text: { paddingInline: 12 },
          sizeSmall: { minHeight: 36, paddingInline: 14, fontSize: "0.84rem" },
        },
      },
      MuiToggleButtonGroup: { styleOverrides: { root: { borderRadius: 100 } } },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            padding: "7px 14px", borderRadius: 100, minHeight: 40, color: secondary, borderColor: outline,
            "&.Mui-selected, &.Mui-selected:hover": { backgroundColor: container, color: onContainer, borderColor: outline },
            "&.Mui-disabled": { color: secondary, borderColor: divider, opacity: 0.73 },
          },
          sizeSmall: { minHeight: 36, padding: "5px 12px", fontSize: "0.8125rem" },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: { width: 60, height: 48, padding: "8px 4px" },
          track: { opacity: 1, borderRadius: 20, backgroundColor: low, border: `2px solid ${outline}` },
          thumb: { width: 16, height: 16, boxShadow: "none", transition: "transform 150ms" },
          switchBase: {
            padding: 16, color: outline,
            "&.Mui-checked": {
              color: onPrimary, transform: "translateX(12px)",
              "& .MuiSwitch-thumb": { transform: "scale(1.5)" },
              "& + .MuiSwitch-track": { opacity: 1, borderColor: primary, backgroundColor: primary },
            },
            "&.Mui-disabled": { color: outline, opacity: 0.6 },
            "&.Mui-disabled.Mui-checked": { color: onPrimary },
            "&.Mui-disabled + .MuiSwitch-track": { opacity: 0.5 },
          },
        },
      },
      MuiSlider: {
        styleOverrides: {
          root: { height: 10, "&.Mui-disabled": { color: outline, opacity: 0.55 } },
          thumb: { width: 4, height: 32, borderRadius: 4, outline: `4px solid ${low}`, "&::before": { boxShadow: "none" } },
          rail: { opacity: 0.26 },
          track: { border: 0 },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            fontSize: 14,
            backgroundColor: paper,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: divider },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: outline },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: primary, borderWidth: 2 },
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 16,
            backgroundColor: surfaceContainer,
            border: `1px solid ${divider}`,
            marginTop: 6,
          },
          list: { padding: 6 },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            minHeight: 42,
            fontSize: "0.875rem",
            "&.Mui-selected": { backgroundColor: container, color: onContainer, fontWeight: 550 },
            "&.Mui-selected:hover": { backgroundColor: container },
          },
        },
      },
      MuiDialog: { styleOverrides: { paper: { borderRadius: 28, margin: 16, width: "min(440px, 100% - 32px)" } } },
    },
  });
}

export const themes = { light: createBridgeTheme("light"), dark: createBridgeTheme("dark") };
