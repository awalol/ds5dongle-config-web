import type { ReactNode } from "react";

interface Ds5ButtonIconProps {
  buttonId: number;
  size?: number;
}

const DPAD_ACTIVE_ARMS: Readonly<Record<number, readonly ("up" | "right" | "down" | "left")[]>> = {
  0: ["up"],
  1: ["up", "right"],
  2: ["right"],
  3: ["right", "down"],
  4: ["down"],
  5: ["down", "left"],
  6: ["left"],
  7: ["left", "up"],
};

// Cut-out PS logo button path adapted from src/assets/dualsense.svg (DualSense / PS5).
const PS_LOGO_PATH =
  "M525.1,538.049c-6.333,-1.817 -7.382,-5.56 -4.509,-7.734c2.071,-1.361 4.45,-2.545 6.969,-3.436l0.232,-0.072l18.72,-6.713l-0,7.71l-13.419,4.906c-2.351,0.905 -2.751,2.108 -0.798,2.754c0.974,0.248 2.089,0.392 3.239,0.392c1.641,-0 3.212,-0.291 4.666,-0.822l-0.094,0.029l6.462,-2.353l-0,6.915c-0.4,0.099 -0.854,0.147 -1.299,0.243c-2.068,0.363 -4.448,0.571 -6.875,0.571c-4.744,0 -9.3,-0.795 -13.547,-2.257l0.293,0.088l-0.04,-0.221Zm39.449,0.789l20.99,-7.584c2.383,-0.859 2.753,-2.084 0.819,-2.727c-0.968,-0.237 -2.078,-0.373 -3.222,-0.373c-1.66,-0 -3.255,0.288 -4.733,0.813l0.099,-0.029l-14.02,5l0,-7.958l0.801,-0.283c2.801,-0.931 6.093,-1.654 9.489,-2.03l0.221,-0.022c1.249,-0.133 2.695,-0.208 4.16,-0.208c5.007,0 9.809,0.883 14.254,2.505l-0.288,-0.093c6.16,2.003 6.8,4.906 5.252,6.907c-1.491,1.486 -3.294,2.662 -5.303,3.42l-0.104,0.035l-28.484,10.359l-0,-7.654l0.069,-0.078Zm-15.521,-54.146l-0,58.498l13.051,4.204l-0,-49.061c-0,-2.3 1.013,-3.836 2.646,-3.303c2.121,0.601 2.534,2.713 2.534,5.018l0,19.587c8.137,3.978 14.543,-0.008 14.543,-10.508c-0,-10.791 -3.754,-15.585 -14.796,-19.427c-4.762,-1.729 -10.778,-3.452 -16.933,-4.815l-1.037,-0.193l-0.008,0Z";

function DpadIcon({ buttonId, size }: { buttonId: number; size: number }) {
  const active = new Set(DPAD_ACTIVE_ARMS[buttonId] ?? []);
  const armClass = (arm: "up" | "right" | "down" | "left") =>
    active.has(arm) ? "ds5-dpad-arm active" : "ds5-dpad-arm";

  // DualSense split 4-petal D-pad with rounded outer caps and beveled inner tips.
  return (
    <svg
      className="ds5-button-icon ds5-icon-dpad"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-ds5-icon={buttonId}
    >
      <path
        className={armClass("up")}
        d="M10.7 2.2h2.6a1.9 1.9 0 0 1 1.9 1.9v3.2a1.8 1.8 0 0 1-.55 1.3l-2.1 2a.8.8 0 0 1-1.1 0l-2.1-2a1.8 1.8 0 0 1-.55-1.3V4.1a1.9 1.9 0 0 1 1.9-1.9Z"
      />
      <path
        className={armClass("right")}
        d="M21.8 10.7v2.6a1.9 1.9 0 0 1-1.9 1.9h-3.2a1.8 1.8 0 0 1-1.3-.55l-2-2.1a.8.8 0 0 1 0-1.1l2-2.1a1.8 1.8 0 0 1 1.3-.55h3.2a1.9 1.9 0 0 1 1.9 1.9Z"
      />
      <path
        className={armClass("down")}
        d="M10.7 21.8h2.6a1.9 1.9 0 0 0 1.9-1.9v-3.2a1.8 1.8 0 0 0-.55-1.3l-2.1-2a.8.8 0 0 0-1.1 0l-2.1 2a1.8 1.8 0 0 0-.55 1.3v3.2a1.9 1.9 0 0 0 1.9 1.9Z"
      />
      <path
        className={armClass("left")}
        d="M2.2 10.7v2.6a1.9 1.9 0 0 0 1.9 1.9h3.2a1.8 1.8 0 0 0 1.3-.55l2-2.1a.8.8 0 0 0 0-1.1l-2-2.1a1.8 1.8 0 0 0-1.3-.55H4.1a1.9 1.9 0 0 0-1.9 1.9Z"
      />
    </svg>
  );
}

function ShoulderOrTriggerIcon({
  buttonId,
  size,
  label,
  variant,
}: {
  buttonId: number;
  size: number;
  label: string;
  variant: "l1" | "r1" | "l2" | "r2" | "stick" | "fn" | "paddle-left" | "paddle-right";
}) {
  return (
    <svg
      className={`ds5-button-icon ds5-icon-${variant}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-ds5-icon={buttonId}
    >
      {variant === "l1" && (
        <path
          d="M2.6 15.8c0-6.2 4.1-9.6 11.2-9.6h5.5a2.1 2.1 0 0 1 2.1 2.1v7.1a2.2 2.2 0 0 1-2.2 2.2H4.4a1.8 1.8 0 0 1-1.8-1.8Z"
          className="ds5-shell"
        />
      )}
      {variant === "r1" && (
        <path
          d="M21.4 15.8c0-6.2-4.1-9.6-11.2-9.6H4.7a2.1 2.1 0 0 0-2.1 2.1v7.1a2.2 2.2 0 0 0 2.2 2.2h14.8a1.8 1.8 0 0 0 1.8-1.8Z"
          className="ds5-shell"
        />
      )}
      {variant === "l2" && (
        <path
          d="M4.6 19.8h13.3a2.3 2.3 0 0 0 2.3-2.3V6.1a2.3 2.3 0 0 0-2.3-2.3h-4.6C7.2 3.8 3.8 7.7 3.8 14.3v4.1a1.4 1.4 0 0 0 .8 1.4Z"
          className="ds5-shell"
        />
      )}
      {variant === "r2" && (
        <path
          d="M19.4 19.8H6.1a2.3 2.3 0 0 1-2.3-2.3V6.1a2.3 2.3 0 0 1 2.3-2.3h4.6c6.1 0 9.5 3.9 9.5 10.5v4.1a1.4 1.4 0 0 1-.8 1.4Z"
          className="ds5-shell"
        />
      )}
      {variant === "stick" && (
        <>
          <circle cx="12" cy="11.2" r="8.6" className="ds5-shell" />
          <circle cx="12" cy="11.2" r="6.3" className="ds5-shell-inner" />
          <path d="M9.6 21.3L12 22.8l2.4-1.5" className="ds5-symbol-thin" />
        </>
      )}
      {variant === "fn" && (
        <path
          d="M3.2 6.8a1.5 1.5 0 0 1 1.6-1.5c4.7.4 9.7.4 14.4 0a1.5 1.5 0 0 1 1.6 1.5l-1.5 8.5a4 4 0 0 1-3.3 3.2c-2.6.4-5.4.4-8 0a4 4 0 0 1-3.3-3.2L3.2 6.8Z"
          className="ds5-shell"
        />
      )}
      {variant === "paddle-left" && (
        <path
          d="M6.8 3.2h9a3.4 3.4 0 0 1 3.4 3.4v10.8a3.4 3.4 0 0 1-3.4 3.4H8.6a4.3 4.3 0 0 1-4.1-3L3.1 7.6a3.5 3.5 0 0 1 3.7-4.4Z"
          className="ds5-shell"
        />
      )}
      {variant === "paddle-right" && (
        <path
          d="M17.2 3.2h-9a3.4 3.4 0 0 0-3.4 3.4v10.8a3.4 3.4 0 0 0 3.4 3.4h7.2a4.3 4.3 0 0 0 4.1-3l1.4-10.2a3.5 3.5 0 0 0-3.7-4.4Z"
          className="ds5-shell"
        />
      )}
      <text
        x={variant === "l1" ? "12.6" : variant === "r1" ? "11.4" : variant === "l2" ? "12.4" : variant === "r2" ? "11.6" : "12"}
        y={variant === "stick" ? "11.5" : variant === "l1" || variant === "r1" ? "12.8" : variant === "l2" || variant === "r2" ? "13.1" : "12.3"}
        textAnchor="middle"
        dominantBaseline="central"
        className="ds5-badge-text"
        fontSize={label.length >= 3 ? "6.8" : "8.2"}
      >
        {label}
      </text>
    </svg>
  );
}

export function Ds5ButtonIcon({ buttonId, size = 20 }: Ds5ButtonIconProps) {
  if (buttonId >= 0 && buttonId <= 7) {
    return <DpadIcon buttonId={buttonId} size={size} />;
  }

  switch (buttonId) {
    // DualSense monochrome crystal-cap face buttons (no DS4 4-color fill).
    case 8: // Square
      return (
        <svg className="ds5-button-icon ds5-icon-face" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <rect x="7.8" y="7.8" width="8.4" height="8.4" rx="0.6" className="ds5-symbol" />
        </svg>
      );
    case 9: // Cross
      return (
        <svg className="ds5-button-icon ds5-icon-face" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <path d="M8.1 8.1l7.8 7.8M15.9 8.1l-7.8 7.8" className="ds5-symbol" />
        </svg>
      );
    case 10: // Circle
      return (
        <svg className="ds5-button-icon ds5-icon-face" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <circle cx="12" cy="12" r="4.6" className="ds5-symbol" />
        </svg>
      );
    case 11: // Triangle
      return (
        <svg className="ds5-button-icon ds5-icon-face" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <polygon points="12,7 16.9,15.4 7.1,15.4" className="ds5-symbol" />
        </svg>
      );
    case 12:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="L1" variant="l1" />;
    case 13:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="R1" variant="r1" />;
    case 14:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="L2" variant="l2" />;
    case 15:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="R2" variant="r2" />;
    case 16: // DualSense Create: 3 diverging rays above a slim angled capsule
      return (
        <svg className="ds5-button-icon ds5-icon-create" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <path d="M8.6 7.5L6.8 4.3M12 6.5V3M15.4 7.5l1.8-3.2" className="ds5-symbol" />
          <rect
            x="9.5"
            y="9.7"
            width="5"
            height="11.2"
            rx="2.5"
            transform="rotate(-11 12 15.3)"
            className="ds5-shell"
          />
        </svg>
      );
    case 17: // DualSense Options: 3 horizontal lines above a slim angled capsule
      return (
        <svg className="ds5-button-icon ds5-icon-options" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <path d="M8.2 3.8h7.6M8.2 6.4h7.6M8.2 9h7.6" className="ds5-symbol-thin" />
          <rect
            x="9.5"
            y="11.3"
            width="5"
            height="9.8"
            rx="2.5"
            transform="rotate(11 12 16.2)"
            className="ds5-shell"
          />
        </svg>
      );
    case 18:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="L3" variant="stick" />;
    case 19:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="R3" variant="stick" />;
    case 20: // DualSense cut-out PS button (no circular DS4 housing)
      return (
        <svg className="ds5-button-icon ds5-icon-ps" width={size} height={size} viewBox="514 480 92 72" aria-hidden="true" data-ds5-icon={buttonId}>
          <path d={PS_LOGO_PATH} className="ds5-ps-fill" />
        </svg>
      );
    case 21: // DualSense smooth trapezoid touchpad with angled side lightbars (no DS4 dots)
      return (
        <svg className="ds5-button-icon ds5-icon-touchpad" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <path
            d="M4.2 5.4h15.6a1.7 1.7 0 0 1 1.68 2.02l-1.52 7.86a3.5 3.5 0 0 1-3.44 2.82H7.48a3.5 3.5 0 0 1-3.44-2.82L2.52 7.42A1.7 1.7 0 0 1 4.2 5.4Z"
            className="ds5-shell"
          />
          <path d="M5.1 7.6l1.15 6.4M18.9 7.6l-1.15 6.4" className="ds5-lightbar" />
        </svg>
      );
    case 22: // DualSense Mute: horizontal LED pill button on top, muted mic symbol below
      return (
        <svg className="ds5-button-icon ds5-icon-mute" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <rect x="4.8" y="3.2" width="14.4" height="3.4" rx="1.7" className="ds5-shell" />
          <rect x="10.1" y="9" width="3.8" height="6.2" rx="1.9" className="ds5-symbol-thin" />
          <path d="M7.9 13.7a4.1 4.1 0 0 0 8.2 0M12 17.8v2.4M9.6 20.2h4.8M6.6 9.8l10.8 9" className="ds5-symbol-thin" />
        </svg>
      );
    case 23:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="LFn" variant="fn" />;
    case 24:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="RFn" variant="fn" />;
    case 25:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="LB" variant="paddle-left" />;
    case 26:
      return <ShoulderOrTriggerIcon buttonId={buttonId} size={size} label="RB" variant="paddle-right" />;
    default: // Disable (27)
      return (
        <svg className="ds5-button-icon ds5-icon-disable" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="8.5" className="ds5-symbol" />
          <path d="M6.2 6.2l11.6 11.6" className="ds5-symbol" />
        </svg>
      );
  }
}

export function Ds5ButtonOption({
  buttonId,
  label,
  suffix,
}: {
  buttonId: number;
  label: ReactNode;
  suffix?: ReactNode;
}) {
  return (
    <span className="ds5-button-option">
      <Ds5ButtonIcon buttonId={buttonId} />
      <span className="ds5-button-option-label">
        {label}
        {suffix}
      </span>
    </span>
  );
}
