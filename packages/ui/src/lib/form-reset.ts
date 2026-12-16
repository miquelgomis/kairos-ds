import * as React from "react";

/**
 * Runs `onReset` when the form around an element is reset, so a control that
 * keeps its value in React state (and posts it from a hidden input) goes back
 * to its default as native fields do. Returns a callback ref for any element
 * inside the form, or an input whose `form` attribute names one.
 */
export function useFormReset(onReset: () => void): (el: HTMLElement | null) => void {
  const latest = React.useRef(onReset);
  React.useLayoutEffect(() => {
    latest.current = onReset;
  });
  const [el, setEl] = React.useState<HTMLElement | null>(null);
  React.useEffect(() => {
    const form = (el as HTMLInputElement | null)?.form ?? el?.closest("form");
    if (!form) return;
    const handler = () => latest.current();
    form.addEventListener("reset", handler);
    return () => form.removeEventListener("reset", handler);
  }, [el]);
  return setEl;
}
