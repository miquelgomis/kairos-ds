import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { ComplianceFacts } from "../src/components/compliance-facts.tsx";
import { DomainVerification } from "../src/components/domain-verification.tsx";
import { ActiveFilters, FilterBarEmpty, FilterPanel, FilterGroup, FilterOption } from "../src/components/filter-panel.tsx";
import { IncidentComposer } from "../src/components/incident-composer.tsx";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import {
  PermissionDuration,
  PermissionRequest,
  PermissionRequestActions,
  PermissionRequestHeader,
  PermissionRequestTitle,
} from "../src/components/permission-request.tsx";
import { Rating } from "../src/components/rating.tsx";
import { StatusAdminComponents } from "../src/components/status-admin-components.tsx";
import { ThemeToggle } from "../src/components/theme-toggle.tsx";
import { DonutChart } from "../src/components/donut-chart.tsx";
import { FunnelChart } from "../src/components/funnel-chart.tsx";
import { RadialBarChart } from "../src/components/radial-bar-chart.tsx";
import { Treemap } from "../src/components/treemap.tsx";
import { Heatmap } from "../src/components/heatmap.tsx";
import { DateRangePicker } from "../src/components/date-range-picker.tsx";
import { defaultEditorCommandLabels, editorCommands, resolveRichTextEditorLabels } from "../src/components/rich-text-editor.tsx";

/* Components that had `labels` but still printed English of their own. */

describe("labels reach every string", () => {
  it("IncidentComposer takes the form's words from labels.composer", async () => {
    render(
      <IncidentComposer
        components={[{ id: "api", name: "API", status: "operational" }]}
        labels={{
          stage: { investigating: "Investigando" },
          composer: {
            title: "Título",
            message: "Mensaje",
            submit: { create: "Crear incidente" },
            errors: { title: "Ponle un título." },
            affectedComponents: "Componentes afectados",
          },
        }}
      />,
    );
    expect(await screen.findByLabelText("Título")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Componentes afectados" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Crear incidente" }));
    expect(screen.getByText("Ponle un título.")).toBeInTheDocument();
    // Untouched keys keep their English defaults.
    expect(screen.getByRole("button", { name: "Use the investigando template" })).toBeInTheDocument();
  });

  it("StatusAdminComponents takes its own words from labels.admin", () => {
    render(
      <StatusAdminComponents
        defaultItems={[{ id: "api", name: "API", status: "operational" }]}
        labels={{ admin: { componentName: "Nombre", moveUp: (n) => `Subir ${n}`, addGroup: "Añadir grupo" } }}
      />,
    );
    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subir API" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Añadir grupo" })).toBeInTheDocument();
  });

  it("DomainVerification keeps per-method labels and takes the rest", () => {
    render(
      <DomainVerification
        domain="example.org"
        token="t"
        methods={["dns"]}
        onVerify={() => true}
        labels={{
          dns: { title: "Registro TXT" },
          heading: (d) => <>Demuestra que {d} es tuyo</>,
          verifyNow: "Comprobar",
          host: "Nombre",
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Demuestra que example.org es tuyo" })).toBeInTheDocument();
    expect(screen.getByText("Registro TXT")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comprobar" })).toBeInTheDocument();
    expect(screen.getByText("Nombre")).toBeInTheDocument();
  });

  it("filter parts inherit FilterPanel's labels", async () => {
    render(
      <FilterPanel labels={{ filters: "Filtros", showMore: (n) => `Ver ${n} más`, results: "resultados" }}>
        <FilterGroup title="Color" limit={1}>
          <FilterOption label="Rojo" count={3} />
          <FilterOption label="Azul" count={1} />
        </FilterGroup>
      </FilterPanel>,
    );
    expect(screen.getByRole("region", { name: "Filtros" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver 1 más" })).toBeInTheDocument();
    expect(screen.getByLabelText("Rojo, 3 resultados")).toBeInTheDocument();
  });

  it("ActiveFilters and FilterBarEmpty take their own labels", () => {
    render(
      <>
        <ActiveFilters
          filters={[{ id: "a", label: "Latón", group: "Material" }, { id: "b", label: "Oro" }]}
          onRemove={() => {}}
          onClearAll={() => {}}
          labels={{ activeFilters: "Filtros activos", removeFilter: (l, g) => `Quitar ${g ? `${g}: ` : ""}${l}`, clearAll: "Quitar todos" }}
        />
        <FilterBarEmpty
          facets={[{ key: "free", type: "toggle", label: "Gratis" }]}
          value={{ free: true }}
          onReset={() => {}}
          labels={{ emptyTitle: "Nada coincide", filteredBy: (l) => `Filtrado por ${l}.`, reset: "Quitar filtros" }}
        />
      </>,
    );
    expect(screen.getByRole("list", { name: "Filtros activos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Material: Latón" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar todos" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nada coincide" })).toBeInTheDocument();
    expect(screen.getByText("Filtrado por Gratis.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar filtros" })).toBeInTheDocument();
  });

  it("PermissionRequest passes labels to its parts", () => {
    const { rerender } = render(
      <PermissionRequest status="pending" labels={{ needed: "Hace falta permiso", allowFor: "Permitir durante", grants: { once: "Solo esta vez" }, allow: "Permitir" }}>
        <PermissionRequestHeader />
        <PermissionRequestTitle>¿Leer la carpeta?</PermissionRequestTitle>
        <PermissionDuration />
        <PermissionRequestActions />
      </PermissionRequest>,
    );
    expect(screen.getByText("Hace falta permiso")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Permitir durante" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Solo esta vez" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Permitir" })).toBeInTheDocument();
    rerender(
      <PermissionRequest status="allowed" requestedAt={0} decidedAt={6000} decidedBy="ti" labels={{ outcome: { once: "Permitido una vez" }, by: (w) => ` por ${w}`, after: (d) => `tras ${d}` }}>
        <PermissionRequestActions />
      </PermissionRequest>,
    );
    expect(screen.getByText("Permitido una vez por ti")).toBeInTheDocument();
    expect(screen.getByText("tras 6.0 s")).toBeInTheDocument();
  });

  it("Rating speaks its value in the locale and from messages", () => {
    const { rerender } = render(<Rating readOnly value={4.5} step={0.5} />);
    expect(screen.getByRole("img", { name: "4.5 out of 5 stars" })).toBeInTheDocument();
    rerender(
      <LocaleProvider locale="es-ES">
        <Rating readOnly value={4.5} step={0.5} messages={{ valueText: (v, m) => `${v} de ${m} estrellas` }} />
      </LocaleProvider>,
    );
    expect(screen.getByRole("img", { name: "4,5 de 5 estrellas" })).toBeInTheDocument();
    rerender(<Rating aria-label="Valora" showLabel messages={{ pick: { stars: "Elige una estrella" }, noStars: (m) => `Sin valorar, de ${m}` }} />);
    expect(screen.getByText("Elige una estrella")).toBeInTheDocument();
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "Sin valorar, de 5");
  });

  it("ThemeToggle names its group and cycle button from labels", () => {
    const { rerender } = render(<ThemeToggle labels={{ theme: "Tema", light: "Claro" }} />);
    expect(screen.getByRole("radiogroup", { name: "Tema" })).toBeInTheDocument();
    rerender(<ThemeToggle variant="cycle" labels={{ cycle: (c, n) => `Tema: ${c}. Cambiar a ${n}`, system: "Sistema", light: "Claro" }} />);
    expect(screen.getByRole("button", { name: "Tema: Sistema. Cambiar a Claro" })).toBeInTheDocument();
  });

  it("ComplianceFacts words yes, no, unknown and sources from labels", () => {
    render(
      <ComplianceFacts
        headquarters={null}
        facts={[{ label: "Autoalojable", value: true, source: "verified" }]}
        labels={{ unknown: "Desconocido", yes: "Sí", verified: "Verificado", list: "Datos de cumplimiento" }}
      />,
    );
    const list = screen.getByLabelText("Datos de cumplimiento");
    expect(within(list).getByText("Desconocido")).toBeInTheDocument();
    expect(within(list).getByText("Sí")).toBeInTheDocument();
    expect(within(list).getByText("Verificado")).toBeInTheDocument();
  });
});

/* Charts whose generated summary ignored labels. */


describe("chart summaries take labels", () => {
  const data = [
    { name: "A", value: 30 },
    { name: "B", value: 10 },
  ];

  it("DonutChart", () => {
    const { container } = render(
      <DonutChart data={data} index="name" value="value" labels={{ kinds: { donut: "Gráfico de anillo", pie: "", half: "" }, summary: (k, _l, t, p) => `${k}, total ${t}: ${p.join("; ")}.` }} />,
    );
    expect(container.innerHTML).toContain("Gráfico de anillo, total 40: A 30 (75%); B 10 (25%).");
  });

  it("FunnelChart", () => {
    const { container } = render(<FunnelChart data={data} index="name" value="value" labels={{ chart: "Embudo", summary: (k, _l, n) => `${k}, ${n} pasos.`, biggestDrop: () => "", continue: "siguen", lost: "perdidos" }} />);
    expect(container.innerHTML).toContain("Embudo, 2 pasos.");
    expect(screen.getByText("siguen")).toBeInTheDocument();
  });

  it("Treemap, RadialBarChart and Heatmap", () => {
    const { container } = render(
      <>
        <Treemap data={data} index="name" value="value" labels={{ chart: "Mapa de árbol", summary: (k, _l, n) => `${k} de ${n} partes.` }} />
        <RadialBarChart data={data} index="name" value="value" labels={{ chart: "Anillos", summary: (k) => `${k}.` }} />
        <Heatmap variant="matrix" data={[{ x: "a", y: "b", v: 1 }]} x="x" y="y" value="v" labels={{ kinds: { matrix: "Mapa de calor", calendar: "" }, legendLess: "Menos" }} />
      </>,
    );
    expect(container.innerHTML).toContain("Mapa de árbol de 2 partes.");
    expect(container.innerHTML).toContain("Anillos.");
    expect(container.innerHTML).toContain("Mapa de calor, 1 rows by 1 columns");
    expect(screen.getByText("Menos")).toBeInTheDocument();
  });
});

describe("RichTextEditor labels after the merge with the context labels", () => {
  it("every built-in command takes its English name from defaultEditorCommandLabels", () => {
    for (const [id, command] of Object.entries(editorCommands)) {
      const own = defaultEditorCommandLabels[id as keyof typeof defaultEditorCommandLabels];
      expect(command.label).toBe(own.label);
      expect(command.description).toBe(own.description);
    }
    expect(editorCommands.heading2.label).toBe("Heading 2");
  });

  it("table, image and embed words merge key by key", () => {
    const l = resolveRichTextEditorLabels({ table: { deleteRow: "Eliminar fila" }, imageBlock: { remove: "Quitar" } });
    expect(l.table.deleteRow).toBe("Eliminar fila");
    expect(l.table.addRowAbove).toBe("Add row above");
    expect(l.imageBlock.remove).toBe("Quitar");
    expect(l.longestBlockType).toBe("Heading 2");
  });
});

describe("DateRangePicker labels", () => {
  it("names the typed fields from labels; the old props still win", () => {
    render(<DateRangePicker labels={{ start: "Inicio", end: "Fin" }} endLabel="Hasta" />);
    expect(screen.getAllByLabelText(/Inicio/).length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText(/Hasta/).length).toBeGreaterThan(0);
  });
});
