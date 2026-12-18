import { defineMeta } from "../lib/meta.ts";

export default defineMeta({
  "name": "ListingEditorWizard",
  "slug": "listing-editor-wizard",
  "kind": "core",
  "group": "Booking",
  "summary": "The shell of a long creation flow: save and exit, one step at a time, a phased progress bar and Back / Next with step validation.",
  "use": [
    "Become-a-host flows, marketplace listing creation, onboarding, KYC"
  ],
  "avoid": [
    "Short forms with 2–3 steps: use Stepper or CheckoutSteps"
  ],
  "parts": [
    {
      "name": "ListingEditorWizard",
      "slot": "listing-editor-wizard",
      "description": "Root; fixed full screen or contained."
    },
    {
      "name": "—",
      "slot": "listing-editor-wizard-header",
      "description": "Brand and Save & exit."
    },
    {
      "name": "—",
      "slot": "listing-editor-wizard-body",
      "description": "Scrolling step area."
    },
    {
      "name": "—",
      "slot": "listing-editor-wizard-footer",
      "description": "Progress and navigation."
    },
    {
      "name": "—",
      "slot": "listing-editor-wizard-phase",
      "description": "One phase segment."
    },
    {
      "name": "ListingEditorWizardStep",
      "slot": "listing-editor-wizard-step",
      "description": "A step's content and heading."
    }
  ],
  "variants": [
    {
      "name": "layout",
      "values": [
        "fullscreen",
        "contained"
      ],
      "default": "fullscreen"
    }
  ],
  "props": [
    {
      "name": "steps",
      "type": "WizardStep[]",
      "description": "{ id, title, phase?, validate?: () => string | null }."
    },
    {
      "name": "step / defaultStep / onStepChange",
      "type": "string",
      "description": "Current step; pass the saved one to resume."
    },
    {
      "name": "onSaveExit",
      "type": "() => void | Promise",
      "description": "Persist and leave."
    },
    {
      "name": "onFinish",
      "type": "() => void | Promise",
      "description": "Publish."
    },
    {
      "name": "layout",
      "type": "\"fullscreen\" | \"contained\"",
      "default": "\"fullscreen\"",
      "description": "Fill the viewport or a parent."
    }
  ],
  "states": [
    "data-step"
  ],
  "tokens": [
    "background",
    "foreground",
    "muted-foreground",
    "destructive",
    "z-modal"
  ],
  "motion": [
    "fade-in",
    "layout"
  ],
  "accessibility": {
    "keyboard": [
      {
        "keys": "Tab",
        "action": "Header, step content, Back, Next"
      },
      {
        "keys": "Enter",
        "action": "Activate Next / Back"
      }
    ],
    "notes": [
      "The step heading takes focus on arrival and the step is announced (\"Step 2 of 5: …\").",
      "Validation errors are announced assertively and linked to Next.",
      "If onSaveExit or onFinish rejects, the wizard stays on the step and shows and announces labels.saveFailed / labels.finishFailed.",
      "The progress bar is a progressbar with a text value."
    ]
  },
  "registryDependencies": [
    "button"
  ],
  "dependencies": [],
  "example": "<ListingEditorWizard steps={steps} onSaveExit={save}>\n  <ListingEditorWizardStep id=\"type\">…</ListingEditorWizardStep>\n</ListingEditorWizard>"
});
