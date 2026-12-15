import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { ChatWidget, ChatWidgetTrigger } from "../src/components/chat-widget.tsx";
import { Checkpoint } from "../src/components/checkpoint.tsx";
import { Citation } from "../src/components/citation.tsx";
import { Confidence } from "../src/components/confidence.tsx";
import { Conversation, ConversationContent, ConversationEmpty } from "../src/components/conversation.tsx";
import { DiffView } from "../src/components/diff-view.tsx";
import {
  ErrorRecovery,
  ErrorRecoveryHandover,
  ErrorRecoveryHeader,
  ErrorRecoveryRetry,
} from "../src/components/error-recovery.tsx";
import { Interrupt } from "../src/components/interrupt.tsx";
import { KeyboardShortcuts } from "../src/components/keyboard-shortcuts.tsx";
import { Markdown } from "../src/components/markdown.tsx";
import { MessageFailed } from "../src/components/message.tsx";
import { MessageBranch, MessageBranchContent, MessageBranchPicker } from "../src/components/message-branch.tsx";
import { OfflineIndicator } from "../src/components/offline-indicator.tsx";
import { Sources } from "../src/components/sources.tsx";
import { StatusResponseTime } from "../src/components/status-response-time.tsx";
import { TaskQueue, TaskQueueItem } from "../src/components/task-queue.tsx";
import { Terminal } from "../src/components/terminal.tsx";
import { Thinking } from "../src/components/thinking.tsx";
import { TimelineShowMore } from "../src/components/timeline.tsx";
import { ToolCall } from "../src/components/tool-call.tsx";
import { TypingIndicator } from "../src/components/typing-indicator.tsx";
import { VerdictBox } from "../src/components/verdict-box.tsx";
import { VoiceInput } from "../src/components/voice-input.tsx";

/* Worker c: components that printed English of their own now take it from labels. */

describe("labels reach every string (c)", () => {
  it("ErrorRecovery passes its labels to the parts", () => {
    render(
      <ErrorRecovery labels={{ status: { failed: "Detenido · te necesita" }, retry: "Reintentar", handover: "Sigo yo" }}>
        <ErrorRecoveryHeader />
        <ErrorRecoveryRetry />
        <ErrorRecoveryHandover />
      </ErrorRecovery>,
    );
    expect(screen.getByText("Detenido · te necesita")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sigo yo" })).toBeInTheDocument();
  });

  it("MessageBranch names the picker and its buttons from labels", () => {
    render(
      <MessageBranch
        labels={{ label: "Respuesta", group: () => "Respuestas", previous: () => "Anterior", next: () => "Siguiente", position: (l, i, n, f) => `${l} ${f(i)} de ${f(n)}` }}
      >
        <MessageBranchContent>
          <p>una</p>
          <p>dos</p>
        </MessageBranchContent>
        <MessageBranchPicker />
      </MessageBranch>,
    );
    expect(screen.getByRole("group", { name: "Respuestas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeInTheDocument();
    expect(screen.getByText("Respuesta 1 de 2")).toBeInTheDocument();
  });

  it("TaskQueue words its summary, items and controls from labels", () => {
    render(
      <TaskQueue labels={{ title: "Tareas", summary: { running: "en curso" }, cancel: (t) => `Cancelar ${t}` }}>
        <TaskQueueItem status="running" title="Indexar" onCancel={() => {}} />
      </TaskQueue>,
    );
    expect(screen.getByRole("heading", { name: "Tareas" })).toBeInTheDocument();
    expect(screen.getByText("1 en curso")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar Indexar" })).toBeInTheDocument();
    render(<TaskQueue labels={{ nothingQueued: "Nada en cola" }} />);
    expect(screen.getByText("Nada en cola")).toBeInTheDocument();
  });

  it("VerdictBox, Confidence and Thinking take their words from labels", () => {
    render(
      <VerdictBox
        score={8}
        verdict="Bueno."
        bestFor={["Buceo"]}
        labels={{ title: "Nuestro veredicto", outOf: (s) => `de ${s}`, bestFor: "Ideal para" }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Nuestro veredicto" })).toBeInTheDocument();
    expect(screen.getByText("de 10")).toBeInTheDocument();
    expect(screen.getByText("Ideal para")).toBeInTheDocument();
    render(<Confidence level="low" labels={{ level: { low: "Confianza baja" } }} />);
    expect(screen.getByText("Confianza baja")).toBeInTheDocument();
    render(<Thinking active={false} labels={{ thought: "Pensado" }} />);
    expect(screen.getByText("Pensado")).toBeInTheDocument();
  });

  it("KeyboardShortcuts words the dialog from labels", () => {
    render(
      <KeyboardShortcuts
        open
        hotkey={null}
        searchable
        groups={[{ title: "General", shortcuts: [{ keys: "g i", description: "Ir a la bandeja" }] }]}
        labels={{ title: "Atajos de teclado", filter: "Filtrar atajos", then: "luego" }}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Atajos de teclado" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Filtrar atajos" })).toBeInTheDocument();
    expect(screen.getByText("luego")).toBeInTheDocument();
  });

  it("Markdown words links, tasks and tables from labels", () => {
    render(
      <Markdown labels={{ newTab: " (se abre en otra pestaña)", done: "Hecho:", table: "Tabla" }}>
        {"[web](https://example.com)\n\n- [x] uno\n\n| a |\n| - |\n| 1 |"}
      </Markdown>,
    );
    expect(screen.getByRole("link", { name: /se abre en otra pestaña/ })).toBeInTheDocument();
    expect(screen.getByText("Hecho:")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Tabla" })).toBeInTheDocument();
  });

  it("ChatWidget names the launcher from labels", () => {
    render(
      <ChatWidget unread={2} labels={{ trigger: "Habla con nosotros", triggerUnread: (l, n, f) => `${l}, ${f(n)} sin leer` }}>
        <ChatWidgetTrigger />
      </ChatWidget>,
    );
    expect(screen.getByRole("button", { name: "Habla con nosotros, 2 sin leer" })).toBeInTheDocument();
  });

  it("ToolCall, TypingIndicator and MessageFailed take their words from labels", () => {
    render(<ToolCall name="read_file" status="success" input="{}" output="ok" defaultOpen labels={{ input: "Entrada", output: "Salida" }} />);
    expect(screen.getByText("Entrada")).toBeInTheDocument();
    expect(screen.getByText("Salida")).toBeInTheDocument();
    render(<TypingIndicator name="Kairos" labels={{ line: (n) => `${n} está escribiendo` }} />);
    expect(screen.getByText("Kairos está escribiendo")).toBeInTheDocument();
    render(<MessageFailed onRetry={() => {}} labels={{ notSent: "No enviado.", retry: "Reintentar" }} />);
    expect(screen.getByText("No enviado.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });

  it("Citation, Sources and TimelineShowMore take their words from labels", () => {
    render(<Citation index={1} href="https://example.com/a" title="Artículo" labels={{ link: (i, t) => `Fuente ${i}: ${t}` }} />);
    expect(screen.getByRole("link", { name: "Fuente 1: Artículo" })).toBeInTheDocument();
    render(<Sources sources={[{ href: "https://example.com", title: "Uno" }]} labels={{ trigger: (n, f) => `${f(n)} fuente` }} />);
    expect(screen.getByText("1 fuente")).toBeInTheDocument();
    render(<TimelineShowMore count={12} labels={{ showCount: (n, f) => `Ver ${f(n)} más` }} />);
    expect(screen.getByRole("button", { name: "Ver 12 más" })).toBeInTheDocument();
  });

  it("Conversation, OfflineIndicator and StatusResponseTime take their words from labels", () => {
    render(
      <Conversation labels={{ log: "Conversación", emptyTitle: "Aún no hay nada" }}>
        <ConversationContent>
          <ConversationEmpty />
        </ConversationContent>
      </Conversation>,
    );
    expect(screen.getByRole("log", { name: "Conversación" })).toBeInTheDocument();
    expect(screen.getByText("Aún no hay nada")).toBeInTheDocument();
    render(<OfflineIndicator online={false} position="inline" labels={{ offline: "Sin conexión" }} />);
    expect(screen.getByText("Sin conexión")).toBeInTheDocument();
    render(
      <StatusResponseTime
        data={{ "24h": [{ at: 0, p50: 100 }], "7d": [{ at: 0, p50: 120 }] }}
        labels={{ title: "Tiempo de respuesta", timeRange: "Periodo", ranges: { "7d": "7 días" } }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Tiempo de respuesta" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Periodo" })).toBeInTheDocument();
    expect(screen.getByText("7 días")).toBeInTheDocument();
  });

  it("Checkpoint, DiffView, Terminal, Interrupt and VoiceInput take their words from labels", () => {
    render(<Checkpoint label="Antes" onRestore={() => {}} labels={{ restoreToHere: "Restaurar hasta aquí" }} />);
    expect(screen.getByRole("button", { name: /Restaurar hasta aquí/ })).toBeInTheDocument();
    render(<DiffView file="a.ts" lines={[{ type: "add", content: "x", newNumber: 1 }]} labels={{ summary: (a, _r, f) => `${f(a)} línea añadida` }} />);
    expect(screen.getByText("1 línea añadida")).toBeInTheDocument();
    render(<Terminal command="ls" output="" exitCode={0} labels={{ noOutput: "Sin salida" }} />);
    expect(screen.getByText("Sin salida")).toBeInTheDocument();
    render(<Interrupt status="running" onStop={() => {}} labels={{ stop: "Detener" }} />);
    expect(screen.getByRole("button", { name: /Detener/ })).toBeInTheDocument();
    render(<VoiceInput status="idle" onStart={() => {}} labels={{ dictate: "Dictar" }} />);
    expect(screen.getByRole("button", { name: "Dictar" })).toBeInTheDocument();
  });
});
