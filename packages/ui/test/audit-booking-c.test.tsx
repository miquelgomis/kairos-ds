import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ListingEditorWizard, ListingEditorWizardStep, OrderTracker, ProcessTracker, reviewStages } from "../src/areas/booking.ts";

// Audit 0.4.17, theme 17 (Booking): rejected saves say so; an unknown current stage marks nothing as current.

describe("ListingEditorWizard: a rejected save or publish", () => {
  const steps = [{ id: "a", title: "First" }];

  it("says Save & exit failed and stays on the step, without an unhandled rejection", async () => {
    const onSaveExit = vi.fn(() => Promise.reject(new Error("offline")));
    render(
      <ListingEditorWizard layout="contained" steps={steps} onSaveExit={onSaveExit}>
        <ListingEditorWizardStep id="a">A</ListingEditorWizardStep>
      </ListingEditorWizard>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Save & exit" }));
    expect(onSaveExit).toHaveBeenCalled();
    expect(await screen.findByText("Couldn't save your draft. Try again.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "First" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save & exit" })).toBeEnabled();
  });

  it("says publishing failed", async () => {
    render(
      <ListingEditorWizard layout="contained" steps={steps} onFinish={() => Promise.reject(new Error("offline"))}>
        <ListingEditorWizardStep id="a">A</ListingEditorWizardStep>
      </ListingEditorWizard>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Couldn't publish. Try again.")).toBeInTheDocument();
  });
});

describe("ProcessTracker / OrderTracker: an unknown current stage", () => {
  it("OrderTracker marks no stage current and shows no first-stage headline", () => {
    const { container } = render(<OrderTracker current="zzz" />);
    expect(container.querySelector("[aria-current=step]")).toBeNull();
    expect(container.querySelector("[data-slot=order-tracker-status]")).toBeNull();
  });

  it("ProcessTracker does not present the first stage as the status", () => {
    const { container } = render(<ProcessTracker stages={reviewStages} current="zzz" />);
    expect(container.querySelector("[aria-current=step]")).toBeNull();
    expect(container.querySelector("[data-slot=process-tracker-status]")).toBeNull();
  });
});
