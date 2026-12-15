"use client";

import * as React from "react";

const DndInstructionsContext = React.createContext<string | undefined>(undefined);

/**
 * The keyboard instructions every draggable inside points at with aria-describedby,
 * rendered by us on the server and the client. dnd-kit renders its own copy only
 * after mount, so its aria-describedby would point at nothing in the server HTML.
 */
export function DndInstructions({ id, instructions, children }: { id: string; instructions: string; children?: React.ReactNode }) {
  return (
    <DndInstructionsContext value={id}>
      {children}
      <div id={id} hidden data-slot="dnd-instructions">
        {instructions}
      </div>
    </DndInstructionsContext>
  );
}

/** dnd-kit's draggable attributes, described by the nearest DndInstructions. */
export function useDndAttributes<T extends { "aria-describedby"?: string }>(attributes: T): T {
  const id = React.useContext(DndInstructionsContext);
  return id ? { ...attributes, "aria-describedby": id } : attributes;
}
