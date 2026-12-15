import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { AddressForm } from "../src/components/address-form.tsx";
import { AuditLog } from "../src/components/audit-log.tsx";
import { Calendar } from "../src/components/calendar.tsx";
import { CardField } from "../src/components/card-input.tsx";
import { Combobox } from "../src/components/combobox.tsx";
import { CurrencyInput } from "../src/components/currency-input.tsx";
import { DatePicker } from "../src/components/date-picker.tsx";
import { DateTimePicker } from "../src/components/date-time-picker.tsx";
import { EditableFieldRow } from "../src/components/editable-field-row.tsx";
import { EditableGrid } from "../src/components/editable-grid.tsx";
import { FormErrorSummary } from "../src/components/form.tsx";
import { InlineEdit } from "../src/components/inline-edit.tsx";
import { KeyValueTable } from "../src/components/key-value-table.tsx";
import { MentionPicker } from "../src/components/mention-picker.tsx";
import { NumberField } from "../src/components/number-field.tsx";
import { Pagination, PaginationNext, PaginationPrevious } from "../src/components/pagination.tsx";
import { QuantityInput } from "../src/components/quantity-input.tsx";
import { RepeaterField } from "../src/components/repeater-field.tsx";
import { SortSelect } from "../src/components/sort-select.tsx";
import { TagInput } from "../src/components/tag-input.tsx";
import { TimePicker } from "../src/components/time-picker.tsx";
import { TimeRangePicker } from "../src/components/time-range-picker.tsx";
import { TransferList } from "../src/components/transfer-list.tsx";
import { CsvImport, validateCsvValue } from "../src/components/csv-import.tsx";
import { DataTable } from "../src/components/data-table.tsx";
import type { DataTableColumn } from "../src/components/data-table-core.tsx";

/* Worker b: components that printed English of their own now take it from labels. */

describe("labels reach every string (b)", () => {
  it("CsvImport takes steps, headings and the checks' messages from labels", () => {
    render(
      <CsvImport
        fields={[{ id: "email", label: "Correo", type: "email", required: true }]}
        onImport={() => {}}
        defaultCsv={"Correo\nnope"}
        labels={{
          title: "Importar CSV",
          steps: { map: "Columnas" },
          mapHeading: "Empareja tus columnas",
          reviewRows: "Revisar filas",
          matchedByName: "Emparejada por nombre",
        }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Importar CSV" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Empareja tus columnas" })).toBeInTheDocument();
    expect(screen.getByText("Columnas")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revisar filas" })).toBeInTheDocument();
    expect(screen.getByText("Emparejada por nombre")).toBeInTheDocument();
    expect(validateCsvValue({ id: "e", label: "Correo", type: "email" }, "nope", {}, "es", { notEmail: (v) => `${v} no es un correo.` })).toBe(
      "“nope” no es un correo.",
    );
  });

  it("DataTable and its pieces take one flat labels object", () => {
    type Row = { id: string; name: string; active: boolean };
    const columns: DataTableColumn<Row>[] = [
      { id: "name", header: "Nombre", accessor: (r) => r.name, primary: true },
      { id: "active", header: "Activo", type: "boolean", accessor: (r) => r.active },
    ];
    render(
      <DataTable<Row>
        label="Personas"
        columns={columns}
        data={[
          { id: "1", name: "Ana", active: true },
          { id: "2", name: "Luis", active: false },
        ]}
        getRowId={(r) => r.id}
        selectable
        labels={{
          searchRows: "Buscar filas",
          view: "Vista",
          selectRow: (row) => `Seleccionar ${row}`,
          selectPage: "Seleccionar la página",
          pagesLabel: (t) => `Páginas de ${t}`,
          nextPage: "Página siguiente",
          yes: "Sí",
          columnOptions: (c) => `Opciones de ${c}`,
        }}
      />,
    );
    expect(screen.getByRole("searchbox", { name: "Buscar filas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Vista/ })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar Ana" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Seleccionar la página" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Páginas de Personas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Opciones de Nombre" })).toBeInTheDocument();
    expect(screen.getByText("Sí")).toBeInTheDocument();
  });
  it("grids, lists and logs take labels", () => {
    render(
      <>
        <EditableGrid label="Stock" columns={[{ id: "sku", header: "SKU" }]} rows={[{ sku: "A1" }]} onRowsChange={() => {}} labels={{ keyboardHelp: "Ayuda de teclado" }} />
        <TransferList
          source={[{ id: "a", label: "Correo" }]}
          target={[]}
          onChange={() => {}}
          labels={{ sourceTitle: "Disponibles", moveItems: "Mover elementos", search: (title) => `Buscar en ${title}` }}
        />
        <AuditLog
          entries={[{ id: "1", at: 1000, actor: { name: "Ana", type: "human" }, action: "Entró", outcome: "done" }]}
          labels={{ time: "Hora", filterEntries: "Filtrar entradas", outcomes: { done: "Hecho" } }}
        />
        <KeyValueTable caption="Datos" entries={[{ key: "Clave", value: "x", copyValue: "x" }]} labels={{ copy: (k) => `Copiar ${k}` }} />
      </>,
    );
    expect(screen.getByText("Ayuda de teclado")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Mover elementos" })).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Buscar en Disponibles" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Hora" })).toBeInTheDocument();
    expect(screen.getByText("Hecho")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar Clave" })).toBeInTheDocument();
  });

  it("form controls take labels", () => {
    render(
      <>
        <CardField messages={{ cardDetails: "Datos de la tarjeta", cardNumber: "Número de tarjeta" }} />
        <TagInput defaultValue={["a"]} labels={{ list: "Etiquetas", remove: (t) => `Quitar ${t}` }} aria-label="Tags" />
        <AddressForm value={{ country: "ES" }} onValueChange={() => {}} labels={{ legend: "Dirección", country: "País" }} />
        <RepeaterField name="items" createRow={() => ({ v: "" })} renderRow={() => null} defaultValue={[{ v: "" }]} labels={{ item: (n) => `Elemento ${n}`, add: "Añadir", remove: (i) => `Quitar ${i}` }} />
        <EditableFieldRow label="Teléfono" value="" labels={{ add: "Añadir dato", notProvided: "Sin indicar" }} />
        <Combobox options={[{ value: "a", label: "A" }]} labels={{ placeholder: "Elige…" }} />
        <SortSelect labels={{ sortBy: "Ordenar por", options: { featured: "Destacados" } }} />
        <InlineEdit value="" label="Nombre" onSave={() => {}} labels={{ placeholder: "Añade un valor", edit: (l) => `Editar ${l}: ` }} />
        <QuantityInput itemName="Libreta" labels={{ increase: (i) => `Más ${i}` }} />
        <NumberField aria-label="Número" labels={{ increment: "Subir", empty: "Vacío" }} />
        <CurrencyInput aria-label="Importe" currencies={["EUR", "USD"]} labels={{ currency: "Moneda" }} />
        <TimeRangePicker labels={{ start: "Hora de inicio" }} />
        <FormErrorSummary errors={[{ target: "x", message: "Falta" }]} labels={{ problems: (n) => `${n} problema que corregir` }} />
      </>,
    );
    expect(screen.getByRole("group", { name: "Datos de la tarjeta" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Número de tarjeta" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Etiquetas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar a" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Dirección" })).toBeInTheDocument();
    expect(screen.getByText("País")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Elemento 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Añadir" })).toBeInTheDocument();
    expect(screen.getByText("Sin indicar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Añadir dato/ })).toBeInTheDocument();
    expect(screen.getByText("Elige…")).toBeInTheDocument();
    expect(screen.getByText("Ordenar por")).toBeInTheDocument();
    expect(screen.getByText("Destacados")).toBeInTheDocument();
    expect(screen.getByText("Añade un valor")).toBeInTheDocument();
    expect(screen.getByText("Editar Nombre:", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más Libreta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subir" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "Número" })).toHaveAttribute("aria-valuetext", "Vacío");
    expect(screen.getByRole("combobox", { name: "Moneda" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Hora de inicio" })).toBeInTheDocument();
    expect(screen.getByText("1 problema que corregir")).toBeInTheDocument();
  });

  it("pickers, calendar, pagination and mentions take labels", () => {
    render(
      <>
        <Calendar today={new Date(2027, 0, 15)} defaultMonth={new Date(2027, 0, 1)} messages={{ nextMonth: "Mes siguiente", previousMonth: "Mes anterior" }} />
        <DatePicker labels={{ chooseFromCalendar: "Elegir en el calendario" }} aria-label="Fecha" />
        <DateTimePicker labels={{ chooseFromCalendar: "Abrir calendario" }} aria-label="Cita" />
        <TimePicker labels={{ chooseFromList: "Elegir de la lista" }} aria-label="Hora" />
        <Pagination labels={{ pagination: "Paginación" }}>
          <PaginationPrevious href="#" labels={{ previous: "Anterior", goToPrevious: "Ir a la página anterior" }} />
          <PaginationNext href="#" labels={{ next: "Siguiente" }} />
        </Pagination>
        <MentionPicker items={[]} query="zz" onSelect={() => {}} labels={{ noMatch: (q) => `Nada para «${q}».` }} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Mes siguiente" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mes anterior" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Elegir en el calendario" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Abrir calendario" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Elegir de la lista" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a la página anterior" })).toHaveTextContent("Anterior");
    expect(screen.getByText("Siguiente")).toBeInTheDocument();
    expect(screen.getByText("Nada para «zz».")).toBeInTheDocument();
  });
});
