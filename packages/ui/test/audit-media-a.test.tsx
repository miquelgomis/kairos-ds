import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  StoryViewer,
  StoryViewerContent,
  StoryViewerFooter,
  StoryViewerItem,
  StoryViewerProgress,
} from "../src/components/story-viewer.tsx";

// Audit 09 (Media): StoryViewer keyboard, stale index, onComplete and durations.

afterEach(() => vi.useRealTimers());

const activeStory = () => document.querySelector("[data-slot=story-viewer-item][data-state=active]");

function Stories(props: Partial<React.ComponentProps<typeof StoryViewer>> & { stories?: string[] }) {
  const { stories = ["First", "Second"], ...rest } = props;
  return (
    <StoryViewer label="Stories" {...rest}>
      <StoryViewerProgress />
      <StoryViewerContent>
        {stories.map((s) => (
          <StoryViewerItem key={s}>{s}</StoryViewerItem>
        ))}
      </StoryViewerContent>
      <StoryViewerFooter>
        <input aria-label="Reply" />
        <a href="/profile">Profile</a>
      </StoryViewerFooter>
    </StoryViewer>
  );
}

describe("StoryViewer keyboard leaves the footer's reply field alone (ALTA 1)", () => {
  it("Space, k and arrows typed in the reply field are not shortcuts", () => {
    const onPlayingChange = vi.fn();
    const onIndexChange = vi.fn();
    render(<Stories defaultPlaying={false} onPlayingChange={onPlayingChange} onIndexChange={onIndexChange} />);
    const reply = screen.getByRole("textbox", { name: "Reply" });
    for (const key of [" ", "k", "ArrowRight", "ArrowLeft"]) {
      const allowed = fireEvent.keyDown(reply, { key });
      expect(allowed).toBe(true);
    }
    expect(onPlayingChange).not.toHaveBeenCalled();
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("Space on a footer link is left to the link", () => {
    const onPlayingChange = vi.fn();
    render(<Stories defaultPlaying={false} onPlayingChange={onPlayingChange} />);
    expect(fireEvent.keyDown(screen.getByRole("link", { name: "Profile" }), { key: " " })).toBe(true);
    expect(onPlayingChange).not.toHaveBeenCalled();
  });

  it("Space on a tap zone still pauses and plays", () => {
    const onPlayingChange = vi.fn();
    render(<Stories defaultPlaying={false} onPlayingChange={onPlayingChange} />);
    expect(fireEvent.keyDown(screen.getByRole("button", { name: "Next story" }), { key: " " })).toBe(false);
    expect(onPlayingChange).toHaveBeenCalledWith(true);
  });
});

describe("StoryViewer index out of range (MEDIA 1)", () => {
  it("a controlled index past the end shows the last story, not none", () => {
    render(<Stories index={5} defaultPlaying={false} />);
    expect(activeStory()).toHaveTextContent("Second");
    expect(document.querySelector("[data-slot=story-viewer-segment][data-state=active]")).not.toBeNull();
  });

  it("Next on the last story completes once until the index changes", () => {
    const onComplete = vi.fn();
    render(<Stories defaultIndex={1} defaultPlaying={false} onComplete={onComplete} />);
    const next = screen.getByRole("button", { name: "Next story" });
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    expect(onComplete).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Previous story" }));
    fireEvent.click(next);
    fireEvent.click(next);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });
});

describe("StoryViewer durations that are not a time (MEDIA 2)", () => {
  it("duration 0 does not race through the stories every frame", async () => {
    vi.useFakeTimers();
    render(<Stories stories={["A", "B", "C", "D"]} duration={0} />);
    await act(async () => vi.advanceTimersByTime(200));
    expect(activeStory()).toHaveTextContent("A");
  });
});
