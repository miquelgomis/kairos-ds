import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Terminal, parseAnsi, stripAnsi } from "../src/components/terminal.tsx";

// Audit 13 (Execution) #3 and #4: OSC escapes and carriage returns were printed raw; maxLines={0} folded nothing.

const ESC = String.fromCharCode(27);
const BEL = String.fromCharCode(7);
const link = `${ESC}]8;;https://example.com${BEL}docs${ESC}]8;;${BEL}`;
const linkSt = `${ESC}]8;;https://example.com${ESC}\\docs${ESC}]8;;${ESC}\\`;

describe("Terminal OSC and carriage returns", () => {
  it("stripAnsi removes OSC 8 hyperlinks ended by BEL or ST", () => {
    expect(stripAnsi(`see ${link}`)).toBe("see docs");
    expect(stripAnsi(`see ${linkSt}`)).toBe("see docs");
  });

  it("parseAnsi shows only the link text", () => {
    expect(parseAnsi(`see ${link}`).map((s) => s.text).join("")).toBe("see docs");
  });

  it("renders no control characters or raw URL for an OSC 8 link", () => {
    const { container } = render(<Terminal command="ls" output={`see ${link}\n`} exitCode={0} />);
    const line = container.querySelector('[data-slot="terminal-line"]')!;
    expect(line.textContent).toBe("see docs");
  });

  it("keeps the last segment of a line rewritten with carriage returns", () => {
    const { container } = render(<Terminal command="build" output={"progress 10%\rprogress 100%\r\ndone\r\n"} exitCode={0} />);
    const lines = [...container.querySelectorAll('[data-slot="terminal-line"]')].map((l) => l.textContent);
    expect(lines).toEqual(["progress 100%", "done"]);
  });

  it("maxLines={0} still folds to at least one line", () => {
    const { container } = render(<Terminal command="seq" output={"1\n2\n3\n"} exitCode={0} maxLines={0} />);
    expect(container.querySelectorAll('[data-slot="terminal-line"]').length).toBe(1);
    expect(container.querySelector('[data-slot="terminal-toggle"]')!.textContent).toBe("Show 2 earlier lines");
  });
});
