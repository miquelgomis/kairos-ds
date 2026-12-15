"use client";

import { NewsletterForm } from "@kairos-ds/ui";

/** The sign-up, client-side because it takes a handler. The demo resolves without sending anything. */
export function JournalNewsletter() {
  return (
    <NewsletterForm
      onSubscribe={() => new Promise((resolve) => setTimeout(resolve, 700))}
      consent="This is a demo: nothing is stored and no email is sent."
      successMessage="You're on the list. (Not really: this is a demo.)"
    />
  );
}
