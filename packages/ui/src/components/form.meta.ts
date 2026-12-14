import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  name: "Form",
  slug: "form",
  kind: "core",
  group: "Forms",
  summary: "A thin native form: focuses the first invalid field after submit and announces the count. No state, no schema, no library.",
  use: ["Any form built from Field and Kairos controls", "Long forms that need an error summary (FormErrorSummary)", "Grouping fields under a heading (FormSection)"],
  avoid: ["A single inline control that saves on change: no form needed"],
  parts: [
    { name: "Form", slot: "form", description: "The <form>; data-state submitting while an async onSubmit runs." },
    { name: "FormSection", slot: "form-section", description: "A fieldset with legend and description." },
    { name: "FormActions", slot: "form-actions", description: "The action row; primary action last. Stacks full width on phones (primary on top)." },
    { name: "FormErrorSummary", slot: "form-error-summary", description: "GOV.UK-style error summary: role=alert, labelled by its heading, each error a link that focuses its field (opening its step first via onNavigate). With autoFocus it takes focus on each submit." },
  ],
  variants: [],
  props: [
    { name: "onSubmit", type: "(event) => unknown | Promise<unknown>", description: "Your handler. If it returns a promise, the form is aria-busy until it settles." },
    { name: "focusFirstInvalid", type: "boolean", default: "true", description: "After submit, focus the first [aria-invalid=true] control and announce the count." },
    { name: "noValidate", type: "boolean", default: "true", description: "Native bubbles off; Field shows errors instead." },
    { name: "errors (summary)", type: "{ target?: string; message: string; step?: string | number }[]", description: "target is the control's name or id (names like items[0].email work); step is passed to onNavigate." },
    { name: "autoFocus (summary)", type: "boolean", default: "false", description: "Focus the summary when a new errors list arrives. Form then skips focusing the first invalid field." },
    { name: "onNavigate (summary)", type: "(error) => void | boolean | Promise<void | boolean>", description: "Runs before a link focuses its field: open the step or tab that holds it. Return false to handle focus yourself." },
    { name: "headingLevel (summary)", type: "2 | 3 | 4", default: "2", description: "Level of the summary title." },
  ],
  states: ["data-state (idle | submitting)", "aria-busy", "data-autofocus (summary)"],
  tokens: ["destructive", "foreground", "muted-foreground", "ring", "font-display", "text-heading-4", "radius-2xl"],
  motion: [],
  accessibility: {
    role: "form",
    keyboard: [
      { keys: "Enter (in a text field)", action: "Submit" },
      { keys: "Enter (on a summary link)", action: "Focus that field (opening its step first with onNavigate)" },
      { keys: "Tab (after submit with autoFocus)", action: "From the focused summary into its first link" },
    ],
    notes: [
      "Errors live in Field: <Field invalid={!!error}> + <FieldError>. The control gets aria-invalid and aria-describedby automatically.",
      "react-hook-form: <Form onSubmit={form.handleSubmit(save)}>; per field, <Controller name=\"budget\" control={form.control} render={({ field, fieldState }) => (<Field invalid={fieldState.invalid}><FieldLabel>Budget</FieldLabel><NumberField value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} name={field.name} /><FieldError>{fieldState.error?.message}</FieldError></Field>)} />. Native inputs can use {...form.register(\"name\")} directly.",
      "zod: useForm({ resolver: zodResolver(schema) }) with @hookform/resolvers; messages from the schema flow into FieldError. Write messages that say what to do next.",
      "Without a library: keep errors in state, validate in onSubmit, call event.preventDefault(); Form focuses the first invalid field after React commits.",
      "Server errors: render FormErrorSummary at the top with the returned messages; it is role=alert and labelled by its heading, so it is read at once.",
      "Multi-step forms: give each error a step and pass onNavigate={(e) => setStep(Number(e.step))}; the field is focused as soon as its step renders.",
    ],
  },
  registryDependencies: ["utils", "icons", "announce"],
  dependencies: [],
  example: `<Form onSubmit={(e) => { e.preventDefault(); setError(name ? undefined : "Name the agent so you can find it later."); }}>\n  <Field invalid={!!error}>\n    <FieldLabel>Agent name</FieldLabel>\n    <Input name="name" value={name} onChange={(e) => setName(e.target.value)} />\n    <FieldError>{error}</FieldError>\n  </Field>\n  <FormActions><Button type="submit">Create agent</Button></FormActions>\n</Form>`,
});
