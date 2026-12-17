import * as React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Tooltip, TooltipContent, TooltipTrigger } from "../src/components/tooltip.tsx";
import { Tour } from "../src/components/tour.tsx";
import { Popconfirm } from "../src/components/popconfirm.tsx";

describe("Overlays audit", () => {
  afterEach(() => vi.restoreAllMocks());

  it("Tooltip works without a TooltipProvider, as the docs example uses it", () => {
    render(
      <Tooltip>
        <TooltipTrigger>Save</TooltipTrigger>
        <TooltipContent>Saves the draft</TooltipContent>
      </Tooltip>,
    );
    expect(screen.getByText("Save")).toBeInTheDocument();
  });

  it("Tour with blocked storage still renders", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(() =>
      render(<Tour defaultOpen storageKey="x" steps={[{ title: "Welcome", description: "Hi" }]} />),
    ).not.toThrow();
  });

  it("Popconfirm: a rejecting onConfirm stays open and says so", async () => {
    render(
      <Popconfirm title="Delete it?" onConfirm={() => Promise.reject(new Error("500"))} confirmLabel="Delete">
        <button type="button">Delete</button>
      </Popconfirm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(2));
    await userEvent.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("That didn't work"));
  });
});
