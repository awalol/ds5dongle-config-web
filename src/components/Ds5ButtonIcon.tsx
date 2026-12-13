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

const PS_LOGO_PATH =
  "M525.1,538.049c-6.333,-1.817 -7.382,-5.56 -4.509,-7.734c2.071,-1.361 4.45,-2.545 6.969,-3.436l0.232,-0.072l18.72,-6.713l-0,7.71l-13.419,4.906c-2.351,0.905 -2.751,2.108 -0.798,2.754c0.974,0.248 2.089,0.392 3.239,0.392c1.641,-0 3.212,-0.291 4.666,-0.822l-0.094,0.029l6.462,-2.353l-0,6.915c-0.4,0.099 -0.854,0.147 -1.299,0.243c-2.068,0.363 -4.448,0.571 -6.875,0.571c-4.744,0 -9.3,-0.795 -13.547,-2.257l0.293,0.088l-0.04,-0.221Zm39.449,0.789l20.99,-7.584c2.383,-0.859 2.753,-2.084 0.819,-2.727c-0.968,-0.237 -2.078,-0.373 -3.222,-0.373c-1.66,-0 -3.255,0.288 -4.733,0.813l0.099,-0.029l-14.02,5l0,-7.958l0.801,-0.283c2.801,-0.931 6.093,-1.654 9.489,-2.03l0.221,-0.022c1.249,-0.133 2.695,-0.208 4.16,-0.208c5.007,0 9.809,0.883 14.254,2.505l-0.288,-0.093c6.16,2.003 6.8,4.906 5.252,6.907c-1.491,1.486 -3.294,2.662 -5.303,3.42l-0.104,0.035l-28.484,10.359l-0,-7.654l0.069,-0.078Zm-15.521,-54.146l-0,58.498l13.051,4.204l-0,-49.061c-0,-2.3 1.013,-3.836 2.646,-3.303c2.121,0.601 2.534,2.713 2.534,5.018l0,19.587c8.137,3.978 14.543,-0.008 14.543,-10.508c-0,-10.791 -3.754,-15.585 -14.796,-19.427c-4.762,-1.729 -10.778,-3.452 -16.933,-4.815l-1.037,-0.193l-0.008,0Z";

function DpadIcon({ buttonId, size }: { buttonId: number; size: number }) {
  const active = new Set(DPAD_ACTIVE_ARMS[buttonId] ?? []);
  const armClass = (arm: "up" | "right" | "down" | "left") =>
    active.has(arm) ? "ds5-dpad-arm active" : "ds5-dpad-arm";

  return (
    <svg
      className="ds5-button-icon ds5-icon-dpad"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-ds5-icon={buttonId}
    >
      <path className={armClass("up")} d="M9.5 3h5v5.1L12 10.6 9.5 8.1Z" />
      <path className={armClass("right")} d="M21 9.5v5h-5.1L13.4 12l2.5-2.5Z" />
      <path className={armClass("down")} d="M9.5 21h5v-5.1L12 13.4 9.5 15.9Z" />
      <path className={armClass("left")} d="M3 9.5v5h5.1L10.6 12 8.1 9.5Z" />
    </svg>
  );
}

function TextBadgeIcon({
  buttonId,
  size,
  label,
  variant,
}: {
  buttonId: number;
  size: number;
  label: string;
  variant: "bumper" | "trigger" | "stick" | "fn" | "paddle-left" | "paddle-right";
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
      {variant === "bumper" && (
        <rect x="2.25" y="5.5" width="19.5" height="13" rx="6.5" className="ds5-shell" />
      )}
      {variant === "trigger" && (
        <path
          d="M5.5 4.25h13a2.75 2.75 0 0 1 2.7 3.25l-1.15 8.5A4.25 4.25 0 0 1 15.85 19.75h-7.7a4.25 4.25 0 0 1-4.2-3.75L2.8 7.5a2.75 2.75 0 0 1 2.7-3.25Z"
          className="ds5-shell"
        />
      )}
      {variant === "stick" && (
        <>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <circle cx="12" cy="12" r="7" className="ds5-shell-inner" />
        </>
      )}
      {variant === "fn" && (
        <rect x="2.25" y="5.25" width="19.5" height="13.5" rx="4.5" className="ds5-shell" />
      )}
      {variant === "paddle-left" && (
        <path
          d="M6.5 3.25h9.25a3.5 3.5 0 0 1 3.5 3.5v10.5a3.5 3.5 0 0 1-3.5 3.5H8.5a4.5 4.5 0 0 1-4.3-3.2L2.9 7.8a3.6 3.6 0 0 1 3.6-4.55Z"
          className="ds5-shell"
        />
      )}
      {variant === "paddle-right" && (
        <path
          d="M17.5 3.25H8.25a3.5 3.5 0 0 0-3.5 3.5v10.5a3.5 3.5 0 0 0 3.5 3.5h7.25a4.5 4.5 0 0 0 4.3-3.2l1.3-9.75a3.6 3.6 0 0 0-3.6-4.55Z"
          className="ds5-shell"
        />
      )}
      <text
        x="12"
        y="12.5"
        textAnchor="middle"
        dominantBaseline="central"
        className="ds5-badge-text"
        fontSize={label.length >= 3 ? "7.4" : "8.6"}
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
    case 8: // Square
      return (
        <svg className="ds5-button-icon ds5-icon-square" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <rect x="7.8" y="7.8" width="8.4" height="8.4" rx="1" className="ds5-symbol" />
        </svg>
      );
    case 9: // Cross
      return (
        <svg className="ds5-button-icon ds5-icon-cross" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <path d="M8.1 8.1l7.8 7.8M15.9 8.1l-7.8 7.8" className="ds5-symbol" />
        </svg>
      );
    case 10: // Circle
      return (
        <svg className="ds5-button-icon ds5-icon-circle" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <circle cx="12" cy="12" r="4.6" className="ds5-symbol" />
        </svg>
      );
    case 11: // Triangle
      return (
        <svg className="ds5-button-icon ds5-icon-triangle" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <circle cx="12" cy="12" r="9.5" className="ds5-shell" />
          <polygon points="12,7 16.8,15.3 7.2,15.3" className="ds5-symbol" />
        </svg>
      );
    case 12:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="L1" variant="bumper" />;
    case 13:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="R1" variant="bumper" />;
    case 14:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="L2" variant="trigger" />;
    case 15:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="R2" variant="trigger" />;
    case 16: // Create
      return (
        <svg className="ds5-button-icon ds5-icon-create" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <path d="M8.5 7.4L6.8 4.4M12 6.6V3.2M15.5 7.4l1.7-3" className="ds5-symbol" />
          <rect x="9.1" y="9.8" width="5.8" height="10.8" rx="2.9" className="ds5-shell" />
        </svg>
      );
    case 17: // Options
      return (
        <svg className="ds5-button-icon ds5-icon-options" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <path d="M8.2 4.1h7.6M8.2 6.8h7.6M8.2 9.5h7.6" className="ds5-symbol" />
          <rect x="9.1" y="12.1" width="5.8" height="8.7" rx="2.9" className="ds5-shell" />
        </svg>
      );
    case 18:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="L3" variant="stick" />;
    case 19:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="R3" variant="stick" />;
    case 20: // PS / Home
      return (
        <svg className="ds5-button-icon ds5-icon-ps" width={size} height={size} viewBox="514 480 92 72" aria-hidden="true" data-ds5-icon={buttonId}>
          <path d={PS_LOGO_PATH} className="ds5-ps-fill" />
        </svg>
      );
    case 21: // Touch pad
      return (
        <svg className="ds5-button-icon ds5-icon-touchpad" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <path
            d="M4.2 5.5h15.6a1.8 1.8 0 0 1 1.75 2.15l-1.35 7.6A3.6 3.6 0 0 1 16.65 18.2H7.35A3.6 3.6 0 0 1 3.8 15.25L2.45 7.65A1.8 1.8 0 0 1 4.2 5.5Z"
            className="ds5-shell"
          />
          <circle cx="9.2" cy="10.2" r="0.85" className="ds5-dot" />
          <circle cx="12" cy="10.2" r="0.85" className="ds5-dot" />
          <circle cx="14.8" cy="10.2" r="0.85" className="ds5-dot" />
          <circle cx="10.6" cy="13.2" r="0.85" className="ds5-dot" />
          <circle cx="13.4" cy="13.2" r="0.85" className="ds5-dot" />
        </svg>
      );
    case 22: // Mute
      return (
        <svg className="ds5-button-icon ds5-icon-mute" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" data-ds5-icon={buttonId}>
          <rect x="9.7" y="3.4" width="4.6" height="7.4" rx="2.3" className="ds5-symbol" />
          <path d="M7.3 9.2a4.7 4.7 0 0 0 9.4 0M12 13.9v2.2M6.2 4.5l11.6 11.6" className="ds5-symbol" />
          <rect x="5.5" y="17.8" width="13" height="3.2" rx="1.6" className="ds5-shell" />
        </svg>
      );
    case 23:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="LFn" variant="fn" />;
    case 24:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="RFn" variant="fn" />;
    case 25:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="LB" variant="paddle-left" />;
    case 26:
      return <TextBadgeIcon buttonId={buttonId} size={size} label="RB" variant="paddle-right" />;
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
