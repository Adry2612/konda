import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import { GlossaryVideo } from "@/components/glossary/glossary-video";

const video = {
  provider: "youtube" as const,
  id: "4EH6zQKmZTM",
  title: {
    es: "Cómo cortar en juliana",
    en: "How to julienne",
  },
  author: "Everyday Food",
  startSeconds: 46,
  endSeconds: 111,
};

function renderVideo(locale: "es" | "en" = "es") {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "en" ? en : es}
    >
      <GlossaryVideo locale={locale} video={video} />
    </NextIntlClientProvider>,
  );
}

describe("GlossaryVideo", () => {
  it("muestra la miniatura sin cargar el iframe hasta abrirla", () => {
    renderVideo();

    expect(
      screen.getByRole("button", {
        name: "Reproducir ejemplo: Cómo cortar en juliana",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Del 0:46 al 1:51/)).toBeInTheDocument();
    expect(screen.queryByTitle("Cómo cortar en juliana")).not.toBeInTheDocument();
  });

  it("abre el vídeo en un diálogo, lo enlaza y lo cierra con Escape", () => {
    renderVideo();
    const trigger = screen.getByRole("button", {
      name: "Reproducir ejemplo: Cómo cortar en juliana",
    });

    fireEvent.click(trigger);

    expect(
      screen.getByRole("dialog", { name: "Cómo cortar en juliana" }),
    ).toBeInTheDocument();
    expect(screen.getByTitle("Cómo cortar en juliana")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/4EH6zQKmZTM?autoplay=1&rel=0&start=46&end=111",
    );
    expect(
      screen.getByRole("link", { name: "Ver en YouTube" }),
    ).toHaveAttribute(
      "href",
      "https://www.youtube.com/watch?v=4EH6zQKmZTM&t=46s",
    );

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("traduce la miniatura y el diálogo al inglés", () => {
    renderVideo("en");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Play example: How to julienne",
      }),
    );

    expect(
      screen.getByRole("dialog", { name: "How to julienne" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Watch on YouTube" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/From 0:46 to 1:51/).length).toBeGreaterThan(0);
  });
});
