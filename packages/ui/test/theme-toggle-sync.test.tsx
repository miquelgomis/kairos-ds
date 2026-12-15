import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { setTheme, ThemeToggle, themeScript } from "../src/components/theme-toggle.tsx";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

const run = (script: string) => new Function(script)();

describe("theme persistence", () => {
  it("applies the stored theme on mount without themeScript", () => {
    localStorage.setItem("kairos-theme", "light");
    render(<ThemeToggle />);
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("leaves <html> alone when controlled", () => {
    localStorage.setItem("kairos-theme", "light");
    render(<ThemeToggle value="dark" />);
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("themeScript applies the fallback when storage throws or the JSON is corrupt", () => {
    localStorage.setItem("display", "{not json");
    run(themeScript("display", "light", "theme"));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("themeScript can't be broken out of by its arguments", () => {
    const script = themeScript("k</script><script>alert(1)//", "system");
    expect(script).not.toContain("</script>");
    run(script);
    expect(document.documentElement.dataset.theme).toBe("system");
  });

  it("setTheme rejects values that aren't themes", () => {
    expect(() => setTheme("bogus" as never)).toThrow(TypeError);
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("a toggle on another storage key ignores the change", () => {
    const { container } = render(
      <>
        <ThemeToggle storageKey="a" />
        <ThemeToggle storageKey="b" />
      </>,
    );
    act(() => setTheme("light", "a"));
    const values = [...container.querySelectorAll("[data-slot=theme-toggle]")].map((n) => n.querySelector("[aria-checked=true]")?.getAttribute("value") ?? n.getAttribute("data-theme-value"));
    expect(values[0]).not.toBe(values[1]);
  });

  it("clearing storage in another tab falls back", () => {
    localStorage.setItem("kairos-theme", "light");
    render(<ThemeToggle defaultValue="system" />);
    localStorage.clear();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(document.documentElement.dataset.theme).toBe("system");
  });
});
