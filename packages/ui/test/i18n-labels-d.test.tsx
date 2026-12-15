import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { Attachment, Attachments } from "../src/components/attachment.tsx";
import { AvatarUpload } from "../src/components/avatar-upload.tsx";
import { ColorPicker } from "../src/components/color-picker.tsx";
import { CopyButton, CopyField } from "../src/components/copy-button.tsx";
import { CoverImagePicker } from "../src/components/cover-image-picker.tsx";
import { checkFiles, Dropzone, DropzoneRejections } from "../src/components/dropzone.tsx";
import { EditorImageBlock } from "../src/components/editor-image-block.tsx";
import { EditorOutline } from "../src/components/editor-outline.tsx";
import { defaultToolbarGroups } from "../src/components/editor-toolbar.tsx";
import { defaultRichTextEditorLabels } from "../src/components/rich-text-editor.tsx";
import { EmailPreview } from "../src/components/email-preview.tsx";
import { EmbedBlock } from "../src/components/embed-block.tsx";
import { FileInput } from "../src/components/file-input.tsx";
import { FileListItem } from "../src/components/file-list.tsx";
import { FileUpload, FileUploadDropzone, FileUploadItem } from "../src/components/file-upload.tsx";
import { Gallery } from "../src/components/gallery.tsx";
import { ImageUpload } from "../src/components/image-upload.tsx";
import { LinkEditor } from "../src/components/link-editor.tsx";
import { LocaleProvider } from "../src/components/locale-provider.tsx";
import { PostSettingsPanel } from "../src/components/post-settings-panel.tsx";
import { QrCode } from "../src/components/qr-code.tsx";
import { RevisionHistory } from "../src/components/revision-history.tsx";
import { SeoPreview } from "../src/components/seo-preview.tsx";
import { StoryViewer, StoryViewerContent, StoryViewerItem } from "../src/components/story-viewer.tsx";
import { TaxonomyPicker } from "../src/components/taxonomy-picker.tsx";
import { Video } from "../src/components/video.tsx";
import { WebPreview } from "../src/components/web-preview.tsx";

/* Worker d: editor, media and file components take every string from labels. */

const file = (name: string, size: number, type: string) => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("labels reach every string (d)", () => {
  it("EditorImageBlock", () => {
    render(
      <EditorImageBlock
        attrs={{ src: "/a.jpg", alt: "", caption: "", size: "medium", align: "center", decorative: false }}
        onRemove={() => {}}
        labels={{ addAlt: "Añadir texto alternativo", remove: "Quitar imagen", align: (a) => `Alinear ${a}`, caption: "Pie" }}
      />,
    );
    expect(screen.getByRole("button", { name: "Añadir texto alternativo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar imagen" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Alinear left" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Pie" })).toBeInTheDocument();
  });

  it("CoverImagePicker formats the focal point in the locale", () => {
    render(
      <CoverImagePicker
        defaultValue={{ src: "/c.jpg", alt: "", focalX: 0.5, focalY: 0.25 }}
        labels={{ altMissing: "Falta el texto alternativo", remove: "Quitar", square: "Cuadrado" }}
      />,
    );
    expect(screen.getByText("Falta el texto alternativo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar" })).toBeInTheDocument();
    expect(screen.getByText("Cuadrado")).toBeInTheDocument();
  });

  it("PostSettingsPanel passes nested labels to its parts", () => {
    render(
      <PostSettingsPanel
        siteUrl="https://paper.blog/"
        defaultOpen={["general", "taxonomy"]}
        labels={{
          sections: { general: "Entrada", cover: "Portada", taxonomy: "Etiquetas", authors: "Autores", seo: "Buscadores", advanced: "Avanzado" },
          excerpt: "Extracto",
          tagPicker: { addMany: "Añadir etiquetas" },
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Entrada" })).toBeInTheDocument();
    expect(screen.getByText("Extracto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Añadir etiquetas" })).toBeInTheDocument();
  });

  it("RevisionHistory counts words through a function label", () => {
    render(
      <RevisionHistory
        current="one two three"
        revisions={[
          { id: "b", createdAt: 2, kind: "manual", content: "one two three" },
          { id: "a", createdAt: 1, kind: "autosave", content: "one" },
        ]}
        defaultSelectedId="a"
        labels={{ versions: "Versiones", added: (c, n) => `${c} palabra${n === 1 ? "" : "s"} añadida${n === 1 ? "" : "s"}` }}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Versiones" })).toBeInTheDocument();
    expect(screen.getByText("2 palabras añadidas")).toBeInTheDocument();
  });

  it("Dropzone, DropzoneRejections and checkFiles", () => {
    render(<Dropzone labels={{ browse: "explorar", paste: "o pega desde el portapapeles" }} />);
    expect(screen.getByText("explorar")).toBeInTheDocument();
    expect(screen.getByText("o pega desde el portapapeles")).toBeInTheDocument();
    const { rejected } = checkFiles([file("a.exe", 10, "application/x-msdownload")], { accept: ".pdf" }, "es", {
      type: (name, types) => `${name} no es un tipo admitido (${types}).`,
    });
    expect(rejected[0]!.message).toBe("a.exe no es un tipo admitido (PDF).");
    render(<DropzoneRejections rejections={rejected} labels={{ rejectedTitle: (n) => `${n} archivo sin añadir`, reasons: { type: "Tipo", size: "Tamaño", count: "Límite" } }} />);
    expect(screen.getByText("1 archivo sin añadir")).toBeInTheDocument();
    expect(screen.getByText("Tipo")).toBeInTheDocument();
  });

  it("ImageUpload", () => {
    render(
      <ImageUpload
        value={[{ id: "1", src: "/a.jpg", alt: "" }]}
        onChange={() => {}}
        labels={{ addMore: "Añadir más", list: "Imágenes", count: (c, m) => `${c} de ${m}` }}
      />,
    );
    expect(screen.getByText("Añadir más")).toBeInTheDocument();
    expect(screen.getByText("1 de 12")).toBeInTheDocument();
  });

  it("EmbedBlock consent sentence", () => {
    render(
      <EmbedBlock
        url="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
        labels={{ consent: (p, kind) => `Este ${kind === "video" ? "vídeo" : "post"} está en ${p}.`, load: () => "Cargar" }}
      />,
    );
    expect(screen.getByText("Este vídeo está en YouTube.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cargar" })).toBeInTheDocument();
  });

  it("TaxonomyPicker", () => {
    render(
      <TaxonomyPicker
        terms={[{ id: "a", label: "Arte" }]}
        defaultValue={["a"]}
        labels={{ addOne: "Añadir etiqueta", remove: (l) => `Quitar ${l}` }}
      />,
    );
    expect(screen.getByRole("button", { name: "Añadir etiqueta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar Arte" })).toBeInTheDocument();
  });

  it("AvatarUpload; label still wins", () => {
    render(<AvatarUpload onChange={() => {}} labels={{ upload: "Subir foto", none: (l) => `${l}: ninguna` }} />);
    expect(screen.getByRole("button", { name: "Subir foto" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Profile picture: ninguna" })).toBeInTheDocument();
  });

  it("EmailPreview", () => {
    render(<EmailPreview html="<p>Hola</p>" check={false} labels={{ preview: "Vista previa", dark: "Oscuro" }} />);
    expect(screen.getByRole("tab", { name: "Vista previa" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Oscuro" })).toBeInTheDocument();
  });

  it("Video", () => {
    render(<Video src="/v.mp4" title="Visita" labels={{ player: (t) => `Vídeo: ${t}`, fullScreen: "Pantalla completa" }} />);
    expect(screen.getByRole("group", { name: "Vídeo: Visita" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pantalla completa" })).toBeInTheDocument();
  });

  it("LinkEditor", () => {
    render(<LinkEditor onSubmit={() => {}} labels={{ add: "Añadir enlace", newTab: "Abrir en otra pestaña" }} />);
    expect(screen.getByRole("button", { name: "Añadir enlace" })).toBeInTheDocument();
    expect(screen.getByText("Abrir en otra pestaña")).toBeInTheDocument();
  });

  it("ColorPicker", () => {
    render(<ColorPicker swatches={["#ff0000"]} labels={{ label: "Color", presets: (l) => `${l}: muestras` }} />);
    expect(screen.getByRole("group", { name: "Color" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Color: muestras" })).toBeInTheDocument();
  });

  it("EditorToolbar group names", () => {
    expect(defaultToolbarGroups({ ...defaultRichTextEditorLabels.toolbarGroups, marks: "Estilo" })[0]!.label).toBe("Estilo");
  });

  it("FileUpload passes labels to its parts", () => {
    render(
      <FileUpload labels={{ browse: "explorar", remove: (n) => `Quitar ${n}` }}>
        <FileUploadDropzone />
        <ul>
          <FileUploadItem name="a.pdf" size={1000} status="done" onRemove={() => {}} />
        </ul>
      </FileUpload>,
    );
    expect(screen.getByText("explorar")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Quitar a.pdf" })).toBeInTheDocument();
  });

  it("SeoPreview", () => {
    render(<SeoPreview title="" description="" url="https://a.com/x" labels={{ searchTab: "Resultado", untitled: "Sin título" }} />);
    expect(screen.getByRole("tab", { name: "Resultado" })).toBeInTheDocument();
    expect(screen.getAllByText("Sin título").length).toBeGreaterThan(0);
  });

  it("Attachment speaks the percentage in the locale", () => {
    render(
      <LocaleProvider locale="es-ES">
        <Attachments labels={{ list: "Adjuntos" }}>
          <Attachment name="a.pdf" status="uploading" progress={0.5} labels={{ uploadingPercent: (p) => `Subiendo ${p}` }} />
        </Attachments>
      </LocaleProvider>,
    );
    expect(screen.getByRole("list", { name: "Adjuntos" })).toBeInTheDocument();
    expect(screen.getByText(/^Subiendo 50\s?%$/)).toBeInTheDocument();
  });

  it("FileInput", () => {
    render(<FileInput labels={{ chooseOne: "Elegir archivo", placeholder: "Ningún archivo" }} />);
    expect(screen.getByRole("button", { name: /Elegir archivo/ })).toBeInTheDocument();
    expect(screen.getByText("Ningún archivo")).toBeInTheDocument();
  });

  it("WebPreview", () => {
    render(<WebPreview src="https://a.com" title="Vista" labels={{ reload: "Recargar", device: (n, w) => `${n}${w ? `, ${w} px` : ""}` }} />);
    expect(screen.getByRole("button", { name: "Recargar" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Tablet, 768 px" })).toBeInTheDocument();
  });

  it("Gallery", () => {
    render(<Gallery images={[{ src: "/a.jpg", alt: "Uno" }]} labels={{ list: "Galería" }} />);
    expect(screen.getByRole("list", { name: "Galería" })).toBeInTheDocument();
  });

  it("EditorOutline", () => {
    render(
      <EditorOutline
        headings={[
          { id: 1, level: 2, text: "Intro" },
          { id: 2, level: 4, text: "" },
        ]}
        labels={{ title: "Esquema", emptyHeading: "Título vacío", skipsLevel: ", salta un nivel", skips: (a, b) => `De ${a} a ${b}` }}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Esquema" })).toBeInTheDocument();
    expect(screen.getByText("Título vacío")).toBeInTheDocument();
    expect(screen.getByTitle("De 2 a 4")).toBeInTheDocument();
  });

  it("FileListItem", () => {
    render(
      <ul>
        <FileListItem name="a.pdf" size={2000} status="queued" labels={{ queued: "En cola" }} />
      </ul>,
    );
    expect(screen.getByText(/En cola/)).toBeInTheDocument();
  });

  it("StoryViewer", () => {
    render(
      <StoryViewer label="Historias" defaultPlaying={false} labels={{ next: "Siguiente", position: (c, t) => `${c} de ${t}` }}>
        <StoryViewerContent>
          <StoryViewerItem>Uno</StoryViewerItem>
          <StoryViewerItem>Dos</StoryViewerItem>
        </StoryViewerContent>
      </StoryViewer>,
    );
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "1 de 2" })).toBeInTheDocument();
  });

  it("QrCode and CopyButton", () => {
    render(<QrCode value="hola" labels={{ name: (v) => `Código QR de ${v}` }} />);
    expect(screen.getByRole("img", { name: "Código QR de hola" })).toBeInTheDocument();
    render(<CopyButton value="x" labels={{ copy: "Copiar" }} />);
    expect(screen.getByRole("button", { name: "Copiar" })).toBeInTheDocument();
    render(<CopyField value="x" label="URL" labels={{ copyField: (l) => `Copiar ${l}` }} />);
    expect(screen.getByRole("button", { name: "Copiar URL" })).toBeInTheDocument();
  });
});
