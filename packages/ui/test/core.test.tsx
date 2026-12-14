import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Kbd,
  Separator,
  Skeleton,
  Textarea,
  cn,
} from "../src/index.ts";
import { axeViolations } from "./axe.ts";

describe("cn", () => {
  it("keeps a Kairos type-scale class next to a colour class", () => {
    expect(cn("text-body-sm text-muted-foreground")).toBe("text-body-sm text-muted-foreground");
  });
  it("resolves conflicts inside Kairos groups", () => {
    expect(cn("text-body", "text-caption")).toBe("text-caption");
    expect(cn("motion-press", "motion-hover")).toBe("motion-hover");
    expect(cn("shadow-glow", "shadow-md")).toBe("shadow-md");
  });
});

describe("Button", () => {
  it("calls onClick and exposes its variant", async () => {
    const onClick = vi.fn();
    render(<Button variant="outline" onClick={onClick}>Deploy</Button>);
    const button = screen.getByRole("button", { name: "Deploy" });
    expect(button).toHaveAttribute("data-variant", "outline");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("stays focusable but ignores clicks while pending", async () => {
    const onClick = vi.fn();
    render(<Button pending onClick={onClick}>Saving</Button>);
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).not.toBeDisabled();
    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders its child with asChild", () => {
    render(<Button asChild><a href="/docs">Docs</a></Button>);
    const link = screen.getByRole("link", { name: "Docs" });
    expect(link).toHaveAttribute("data-slot", "button");
    expect(link.className).toContain("rounded-full");
  });
});

describe("Field", () => {
  it("wires label, description and error to the control", () => {
    render(
      <Field invalid>
        <FieldLabel>Repository</FieldLabel>
        <Input />
        <FieldDescription>Read access only.</FieldDescription>
        <FieldError>Use the owner/name format.</FieldError>
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Repository" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Read access only. Use the owner/name format.");
  });

  it("hides the error while valid", () => {
    render(
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Textarea />
        <FieldError>Required.</FieldError>
      </Field>,
    );
    expect(screen.queryByText("Required.")).toBeNull();
    const textarea = screen.getByRole("textbox", { name: "Name" });
    expect(textarea).not.toHaveAttribute("aria-invalid");
    expect(textarea).not.toHaveAttribute("aria-describedby");
  });

  it("keeps an explicit id", () => {
    render(
      <Field>
        <FieldLabel htmlFor="own">Own</FieldLabel>
        <Input id="own" />
      </Field>,
    );
    expect(screen.getByRole("textbox", { name: "Own" })).toHaveAttribute("id", "own");
  });
});

describe("static components", () => {
  it("have no axe violations", async () => {
    const { container } = render(
      <main>
        <Card>
          <CardHeader>
            <CardTitle><h2>Run 42</h2></CardTitle>
          </CardHeader>
          <CardContent>
            <Badge variant="ai">Generated</Badge>
            <Kbd>K</Kbd>
            <Separator />
            <Skeleton className="h-4" />
            <Field>
              <FieldLabel>Repository</FieldLabel>
              <Input />
            </Field>
            <Button>Deploy</Button>
          </CardContent>
        </Card>
      </main>,
    );
    expect(await axeViolations(container)).toEqual([]);
  });

  it("hides skeletons from assistive tech", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
