import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { ErrorPage } from "../src/components/error-page.tsx";
import { Feedback } from "../src/components/feedback.tsx";
import { Kanban } from "../src/components/kanban.tsx";
import { ProductGallery } from "../src/components/product-gallery.tsx";
import { ReportContentDialog } from "../src/components/report-content-dialog.tsx";
import type { ReviewData } from "../src/components/review-card.tsx";
import { ReviewComposer } from "../src/components/review-composer.tsx";
import { ReviewFilters } from "../src/components/review-filters.tsx";
import { ReviewInbox } from "../src/components/review-inbox.tsx";
import { ReviewHelpful, ReviewList, ReviewReport, ReviewStatus } from "../src/components/review-list.tsx";
import { ReviewModerationQueue } from "../src/components/review-moderation-queue.tsx";
import { ReviewReplyComposer } from "../src/components/review-reply.tsx";
import { ReorderItem, ReorderItemMoveButtons, ReorderList } from "../src/components/sortable-list.tsx";
import { SortableTree } from "../src/components/sortable-tree.tsx";

import { act } from "@testing-library/react";
import { AvatarGroup, Avatar, AvatarFallback } from "../src/components/avatar.tsx";
import { Banner } from "../src/components/banner.tsx";
import { BarList } from "../src/components/bar-list.tsx";
import { BlogCardReadingTime } from "../src/components/blog-card.tsx";
import { Carousel, CarouselContent, CarouselCounter, CarouselItem, CarouselNext, CarouselPrevious } from "../src/components/carousel.tsx";
import { CartSheet, CartSheetTrigger } from "../src/components/cart-sheet.tsx";
import { ComparisonTable } from "../src/components/comparison-table.tsx";
import { FlagGroup } from "../src/components/country-flag.tsx";
import { Leaderboard } from "../src/components/leaderboard.tsx";
import { Link } from "../src/components/link.tsx";
import { ListingCardRating } from "../src/components/listing-card.tsx";
import { PricingPeriodToggle, PricingTable } from "../src/components/pricing-table.tsx";
import { ProductCardSwatches } from "../src/components/product-card.tsx";
import { PromoBannerCode } from "../src/components/promo-banner.tsx";
import { RatingBadge } from "../src/components/rating-badge.tsx";
import { ReviewCard } from "../src/components/review-card.tsx";
import { ReviewCategoryBreakdown } from "../src/components/review-category-breakdown.tsx";
import { ReviewHighlights } from "../src/components/review-highlights.tsx";
import { ReviewRequest } from "../src/components/review-request.tsx";
import { ReviewSummary } from "../src/components/review-summary.tsx";
import { ReviewWall } from "../src/components/review-wall.tsx";
import { SearchInput } from "../src/components/search-input.tsx";
import { TagGroup, Tag } from "../src/components/tag.tsx";

// jsdom lacks IntersectionObserver; Embla needs a stub.
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

const review: ReviewData = { id: "r1", rating: 2, body: "Noisy at night.", author: { name: "Ana" }, date: new Date("2026-01-02"), status: "pending" };

describe("worker e: labels reach every string", () => {
  it("ReviewModerationQueue", () => {
    render(
      <ReviewModerationQueue
        items={[{ review }]}
        onDecision={() => {}}
        labels={{ title: "Moderación", filters: { pending: "Pendientes" }, approve: "Aprobar", reviewBy: (n) => `Reseña de ${n}` }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Moderación" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pendientes/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aprobar" })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Reseña de Ana" })).toBeInTheDocument();
  });

  it("ReportContentDialog", () => {
    render(
      <ReportContentDialog
        defaultOpen
        onSubmit={() => {}}
        labels={{ title: (s) => `Denunciar esta ${s}`, subject: "reseña", reasons: { spam: { label: "Spam o publicidad" } }, submit: "Enviar" }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Denunciar esta reseña" })).toBeInTheDocument();
    expect(screen.getByText("Spam o publicidad")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeInTheDocument();
  });

  it("ReviewComposer", async () => {
    render(
      <ReviewComposer
        onSubmit={() => {}}
        minLength={10}
        labels={{ overallRating: "Valoración", submit: "Enviar reseña", errors: { tooShort: (min) => `Mínimo ${min} caracteres.` } }}
      />,
    );
    expect(screen.getByText("Valoración")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Enviar reseña" }));
    expect(screen.getByText("Mínimo 10 caracteres.")).toBeInTheDocument();
  });

  it("ErrorPage", () => {
    render(<ErrorPage code={404} labels={{ codes: { 404: { title: "Esta página no existe", description: "Revisa la dirección." } } }} />);
    expect(screen.getByRole("heading", { name: "Esta página no existe" })).toBeInTheDocument();
  });

  it("Feedback", () => {
    render(<Feedback labels={{ good: (s) => `Buena ${s}`, subject: "respuesta" }} />);
    expect(screen.getByRole("button", { name: "Buena respuesta" })).toBeInTheDocument();
  });

  it("ReviewFilters", () => {
    render(<ReviewFilters resultCount={3} labels={{ withPhotos: "Con fotos", reviews: (c) => `${c} reseñas`, sort: { relevant: "Más relevantes" } }} />);
    expect(screen.getByRole("button", { name: "Con fotos" })).toBeInTheDocument();
    expect(screen.getByText("3 reseñas")).toBeInTheDocument();
  });

  it("ReviewList parts inherit the list's labels", () => {
    render(
      <ReviewList labels={{ report: "Denunciar", yes: "Sí", status: { pending: "En revisión" } }}>
        <li>
          <ReviewReport />
          <ReviewHelpful yes={2} />
          <ReviewStatus status="pending" />
        </li>
      </ReviewList>,
    );
    expect(screen.getByRole("button", { name: "Denunciar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Sí/ })).toBeInTheDocument();
    expect(screen.getByText("En revisión")).toBeInTheDocument();
  });

  it("ProductGallery", () => {
    render(
      <ProductGallery
        images={[{ src: "a.jpg", alt: "Frente" }, { src: "b.jpg", alt: "Dorso" }]}
        labels={{ label: "Imágenes", thumbnail: (i, alt) => `Imagen ${i}: ${alt}` }}
      />,
    );
    expect(screen.getByRole("region", { name: "Imágenes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Imagen 2: Dorso" })).toBeInTheDocument();
  });

  it("ReviewInbox and ReviewReplyComposer", async () => {
    render(
      <ReviewInbox
        items={[{ review: { ...review, status: undefined } }]}
        onReply={() => {}}
        replyAs="Casa"
        labels={{ title: "Por responder", replyButton: "Responder", reply: { publish: "Publicar" } }}
      />,
    );
    expect(screen.getByRole("heading", { name: "Por responder" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Responder" }));
    expect(screen.getByRole("button", { name: "Publicar" })).toBeInTheDocument();
  });

  it("ReviewReplyComposer", () => {
    render(<ReviewReplyComposer onSubmit={() => {}} replyingAs="Casa" labels={{ replyingAs: (n) => `Respondes como ${n}` }} />);
    expect(screen.getByText("Respondes como Casa")).toBeInTheDocument();
  });

  it("ReorderList (sortable)", () => {
    render(
      <ReorderList items={["a", "b"]} onReorder={() => {}} labels={{ handle: (i) => `Reordenar ${i}`, moveUp: (i) => `Subir ${i}` }}>
        {["a", "b"].map((id) => (
          <ReorderItem key={id} id={id} label={id}>
            <ReorderItemMoveButtons />
          </ReorderItem>
        ))}
      </ReorderList>,
    );
    expect(screen.getByRole("button", { name: "Reordenar a" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Subir b" })).toBeInTheDocument();
  });

  it("SortableTree", () => {
    render(
      <SortableTree
        items={[{ id: "a", label: "Inicio", children: [{ id: "b", label: "Equipo" }] }]}
        onChange={() => {}}
        labels={{ handle: (i) => `Mover ${i}`, toggle: (i, c) => `${c ? "Abrir" : "Cerrar"} ${i}` }}
      />,
    );
    expect(screen.getByRole("button", { name: "Mover Inicio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar Inicio" })).toBeInTheDocument();
  });

  it("Kanban", () => {
    render(
      <Kanban
        columns={[{ id: "todo", title: "Por hacer", items: [{ id: 1, title: "Tarea" }] }]}
        onChange={() => {}}
        renderCard={(item) => item.title}
        onAddCard={() => {}}
        labels={{ board: "Tablero", moveCard: (c) => `Mover ${c}`, addCard: "Añadir tarjeta", addCardTo: (c) => ` a ${c}` }}
      />,
    );
    expect(screen.getByRole("region", { name: "Tablero" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mover Tarea" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Añadir tarjeta/ })).toHaveTextContent("Añadir tarjeta a Por hacer");
  });

  it("Carousel", async () => {
    render(
      <Carousel label="Noticias" labels={{ previous: "Anterior", next: "Siguiente", slidePosition: (i, n) => `${i} de ${n}`, position: (i, n) => `Diapositiva ${i} de ${n}` }}>
        <CarouselContent>
          {[0, 1, 2].map((i) => (
            <CarouselItem key={i} index={i}>
              Historia {i}
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
        <CarouselCounter />
      </Carousel>,
    );
    await act(async () => {});
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeInTheDocument();
    // jsdom measures no snaps, so only the wording is checked, not the total
    expect(document.querySelector("[data-slot=carousel-item]")?.getAttribute("aria-label")).toMatch(/^1 de \d$/);
    expect(document.querySelector("[data-slot=carousel-counter]")).toHaveTextContent(/Diapositiva 1 de \d/);
  });

  it("Leaderboard", () => {
    render(<Leaderboard entries={[]} labels={{ title: "Clasificación", empty: "Aún no hay puntuaciones." }} />);
    expect(screen.getByText("Clasificación")).toBeInTheDocument();
    expect(screen.getByText("Aún no hay puntuaciones.")).toBeInTheDocument();
  });

  it("PricingTable", () => {
    render(
      <PricingTable labels={{ monthly: "Mensual", yearly: "Anual", billingPeriod: "Periodo de facturación" }}>
        <PricingPeriodToggle />
      </PricingTable>,
    );
    expect(screen.getByRole("radiogroup", { name: "Periodo de facturación" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Mensual/ })).toBeInTheDocument();
  });

  it("ReviewHighlights", () => {
    render(
      <ReviewHighlights
        summaryBy="ai"
        basedOn={128}
        summary={<p>Muy limpio.</p>}
        topics={[{ label: "Limpio", count: 42 }]}
        labels={{ basedOn: (c) => ` a partir de ${c} reseñas`, mentioned: (c) => `mencionado en ${c} reseñas` }}
      />,
    );
    expect(screen.getByText(/a partir de 128 reseñas/)).toBeInTheDocument();
  });

  it("ComparisonTable", () => {
    render(
      <ComparisonTable
        caption="Planes"
        items={[{ id: "a", name: "A" }]}
        features={[{ id: "f", name: "Voz", hint: "Pista", values: { a: true } }]}
        labels={{ included: "Incluido", moreAbout: "Más sobre esta función" }}
      />,
    );
    expect(screen.getByText("Incluido")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más sobre esta función" })).toBeInTheDocument();
  });

  it("ReviewRequest", () => {
    render(
      <ReviewRequest
        item={{ title: "Casa Azul" }}
        onWrite={() => {}}
        onRemindLater={() => {}}
        onDismiss={() => {}}
        labels={{ question: "¿Qué tal fue?", write: "Escribir una reseña", remindLater: "Recordármelo luego", dismiss: "Descartar" }}
      />,
    );
    expect(screen.getByText("¿Qué tal fue?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Escribir una reseña" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Recordármelo luego" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descartar" })).toBeInTheDocument();
  });

  it("ReviewWall", () => {
    render(
      <ReviewWall
        reviews={[review, { ...review, id: "r2", source: "Google" }, { ...review, id: "r3", source: "Tripadvisor" }]}
        pageSize={1}
        labels={{ label: "Reseñas", all: "Todas", source: "Origen", showMore: "Ver más reseñas" }}
      />,
    );
    expect(screen.getByRole("region", { name: "Reseñas" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Origen" })).toHaveTextContent("Todas");
    expect(screen.getByRole("button", { name: "Ver más reseñas" })).toBeInTheDocument();
  });

  it("ReviewCard, ReviewSummary, ReviewCategoryBreakdown, RatingBadge", () => {
    render(
      <>
        <ReviewCard review={{ ...review, verified: true }} labels={{ verified: "Compra verificada", reviewBy: (n) => `Reseña de ${n}` }} />
        <ReviewSummary average={4.8} count={2} distribution={{ 5: 2 }} labels={{ noun: { one: "reseña", other: "reseñas" }, distribution: "Distribución", stars: (s) => `${s} estrellas` }} />
        <ReviewCategoryBreakdown categories={[{ label: "Limpieza", value: 4.9 }]} labels={{ label: "Por categoría", outOf: (n) => ` sobre ${n}` }} />
        <RatingBadge rating={4.8} count={3} source="Google" labels={{ reviews: (c) => `${c} reseñas`, sentence: ({ score, reviews }) => `Nota ${score} con ${reviews}`, on: " en " }} />
      </>,
    );
    expect(screen.getByRole("heading", { name: "Reseña de Ana" })).toBeInTheDocument();
    expect(screen.getByText("Compra verificada")).toBeInTheDocument();
    expect(screen.getByText("2 reseñas")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Distribución" })).toHaveTextContent("5 estrellas");
    expect(screen.getByRole("list", { name: "Por categoría" })).toHaveTextContent("4.9 sobre 5");
    expect(screen.getByText("Nota 4.8 con 3 reseñas")).toBeInTheDocument();
  });

  it("small parts", async () => {
    render(
      <>
        <BarList aria-label="Páginas" items={[{ name: "a", value: 3 }, { name: "b", value: 2 }, { name: "c", value: 1 }]} limit={1} labels={{ showAll: (n) => `Ver las ${n}` }} />
        <FlagGroup codes={["ES", "FR", "DE", "IT", "PT"]} max={2} labels={{ countries: "Países", more: (n) => `${n} más` }} />
        <PromoBannerCode code="HOLA" labels={{ copy: (c) => `Copiar el código ${c}` }} />
        <Banner dismissible labels={{ label: "Aviso", dismiss: "Cerrar aviso" }}>Hola</Banner>
        <AvatarGroup max={1} labels={{ more: (n) => `${n} más` }}>
          <Avatar><AvatarFallback>A</AvatarFallback></Avatar>
          <Avatar><AvatarFallback>B</AvatarFallback></Avatar>
        </AvatarGroup>
        <BlogCardReadingTime minutes={4} labels={{ readingTime: (m) => `${m} min de lectura` }} />
        <TagGroup max={1} labels={{ showMore: (n) => `Ver ${n} más` }}>
          <Tag>uno</Tag>
          <Tag>dos</Tag>
        </TagGroup>
        <SearchInput labels={{ placeholder: "Buscar" }} />
        <Link href="https://example.com" labels={{ opensInNewTab: ", se abre en una pestaña nueva" }}>Ejemplo</Link>
        <ListingCardRating value={4.9} count={10} labels={{ rated: "Nota ", outOf: " sobre 5", reviews: () => " reseñas" }} />
        <ProductCardSwatches colors={[{ name: "Rojo", value: "red" }]} labels={{ colours: (n) => `${n} colores` }} />
        <CartSheet>
          <CartSheetTrigger count={2} labels={{ items: (c) => `${c} artículos`, unnamed: (i) => `${i} en la cesta` }} />
        </CartSheet>
      </>,
    );
    expect(screen.getByRole("button", { name: "Ver las 3" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Países" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^3 más/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar el código HOLA" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Aviso" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cerrar aviso" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "1 más" })).toBeInTheDocument();
    expect(screen.getByText("4 min de lectura")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver 1 más" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Buscar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ejemplo, se abre en una pestaña nueva" })).toBeInTheDocument();
    expect(screen.getByText("Nota")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "1 colores" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "2 artículos en la cesta" })).toBeInTheDocument();
  });
});
