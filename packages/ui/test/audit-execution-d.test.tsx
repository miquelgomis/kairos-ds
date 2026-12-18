import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UsageMeter } from "../src/components/usage-meter.tsx";
import { Elapsed } from "../src/components/elapsed.tsx";
import { RunTimeline } from "../src/components/run-timeline.tsx";
import { TaskQueue, TaskQueueItem } from "../src/components/task-queue.tsx";
import { Artifact, ArtifactHeader, ArtifactTitle, ArtifactVersions } from "../src/components/artifact.tsx";

// Audit 13 (Execution) #4: reasonable invalid numbers showed NaN on screen and in ARIA.

const noNaN = (el: Element) => {
  expect(el.textContent).not.toMatch(/NaN/);
  for (const node of [el, ...el.querySelectorAll("*")]) {
    for (const attr of node.getAttributeNames()) expect(node.getAttribute(attr)).not.toMatch(/NaN/);
  }
};

describe("invalid numbers never reach the screen or ARIA as NaN", () => {
  it("UsageMeter with value NaN", () => {
    const { container } = render(<UsageMeter label="Context" value={NaN} max={0} />);
    noNaN(container);
    expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("0");
  });

  it("Elapsed with invalid dates", () => {
    const { container } = render(<Elapsed since={new Date("nope")} until={new Date("nope")} />);
    noNaN(container);
    expect(container.querySelector("time")!.hasAttribute("dateTime")).toBe(false);
  });

  it("RunTimeline with NaN duration and an event at NaN", () => {
    const { container } = render(
      <RunTimeline
        duration={NaN}
        events={[
          { id: "1", kind: "message", label: "Planned", at: 0 },
          { id: "2", kind: "tool", label: "read_file", at: NaN, duration: NaN },
        ]}
      />,
    );
    noNaN(container);
  });

  it("TaskQueueItem with NaN progress", () => {
    const { container } = render(
      <TaskQueue>
        <TaskQueueItem status="running" title="Index" progress={NaN} />
      </TaskQueue>,
    );
    noNaN(container);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("ArtifactVersions clamps the value to 1…count", () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <Artifact>
        <ArtifactHeader>
          <ArtifactTitle>doc.md</ArtifactTitle>
          <ArtifactVersions count={3} value={99} onValueChange={onValueChange} />
        </ArtifactHeader>
      </Artifact>,
    );
    expect(container.querySelector('[data-slot="artifact-versions"]')!.textContent).toBe("v3 of 3");
    const prev = screen.getByRole("button", { name: "Previous version" });
    prev.click();
    expect(onValueChange).toHaveBeenCalledWith(2);
    expect((screen.getByRole("button", { name: "Next version" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
