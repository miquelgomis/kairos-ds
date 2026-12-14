/**
 * The few glyphs the components need, drawn on a 16px grid with a 1.5 stroke.
 * Inline so the package has no icon-library dependency; pass your own icons
 * where a component accepts them.
 */
import * as React from "react";

type IconProps = React.ComponentProps<"svg">;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const CheckIcon = (p: IconProps) => <Icon {...p}><path d="M3.5 8.5l3 3 6-7" /></Icon>;
export const ChevronDownIcon = (p: IconProps) => <Icon {...p}><path d="M4 6l4 4 4-4" /></Icon>;
export const ChevronRightIcon = (p: IconProps) => <Icon {...p}><path d="M6 4l4 4-4 4" /></Icon>;
export const CloseIcon = (p: IconProps) => <Icon {...p}><path d="M4 4l8 8M12 4l-8 8" /></Icon>;
export const MinusIcon = (p: IconProps) => <Icon {...p}><path d="M4 8h8" /></Icon>;
export const DotIcon = (p: IconProps) => <Icon {...p}><circle cx="8" cy="8" r="2.5" fill="currentColor" stroke="none" /></Icon>;
