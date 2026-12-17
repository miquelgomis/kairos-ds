import * as React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CoverImagePicker, type CoverImageValue } from "../src/components/cover-image-picker.tsx";

(URL as unknown as { createObjectURL: () => string }).createObjectURL = () => "blob:local";
(URL as unknown as { revokeObjectURL: () => void }).revokeObjectURL = () => {};

const png = () => new File([new Uint8Array([137, 80, 78, 71])], "c.png", { type: "image/png" });
const start: CoverImageValue = { src: "/old.png", alt: "Harbour", focalX: 0.5, focalY: 0.5 };

function setup() {
  const resolvers: ((src: string) => void)[] = [];
  const onUpload = vi.fn(() => new Promise<string>((r) => resolvers.push(r)));
  const onChange = vi.fn();
  const utils = render(<CoverImagePicker defaultValue={start} onUpload={onUpload} onValueChange={onChange} />);
  const input = utils.container.querySelector('input[type="file"]') as HTMLInputElement;
  const pick = () => fireEvent.change(input, { target: { files: [png()] } });
  return { resolvers, onChange, pick };
}

describe("CoverImagePicker uploads", () => {
  it("a Remove pressed while uploading wins", async () => {
    const { resolvers, onChange, pick } = setup();
    pick();
    await waitFor(() => expect(resolvers).toHaveLength(1));
    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await act(async () => resolvers[0]!("/new.png"));
    expect(onChange.mock.lastCall![0]).toBeNull();
  });

  it("of two replacements, the latest wins even if the first resolves last", async () => {
    const { resolvers, onChange, pick } = setup();
    pick();
    pick();
    await waitFor(() => expect(resolvers).toHaveLength(2));
    await act(async () => resolvers[1]!("/second.png"));
    await act(async () => resolvers[0]!("/first.png"));
    expect(onChange.mock.lastCall![0].src).toBe("/second.png");
  });

  it("disabled: arrows don't move the focal point", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<CoverImagePicker defaultValue={start} onValueChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Focal point" }));
    const marker = screen.getByRole("button", { name: /Focal point, 50% across/ });
    rerender(<CoverImagePicker defaultValue={start} onValueChange={onChange} disabled />);
    fireEvent.keyDown(marker, { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });
});
