import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronRight,
  LayoutGrid,
  MessageCircle,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/contexts/ThemeContext";
import { useCart } from "@/contexts/CartContext";
import { track } from "@/lib/telemetry";
import { WHATSAPP_FIRST_CONTACT_URL } from "@/lib/whatsapp";

interface HamburgerMenuProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

const PANEL_ID = "hoco-menu-panel";

/**
 * Filas con el mismo lenguaje visual que los ítems del carrito
 * (CartDialog): superficie translúcida, ring sutil y radio 0.77em.
 * En claro van claras (legibilidad); en oscuro espejan el ítem del carrito.
 */
const rowClass =
  "flex min-h-14 w-full items-center gap-3 rounded-[0.77em] bg-white/75 p-3 text-left text-neutral-900 ring-1 ring-black/10 transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:bg-neutral-900/85 dark:text-white dark:ring-white/15 dark:hover:bg-neutral-900 dark:focus-visible:ring-white";

const iconWrapClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.5em] bg-black/5 dark:bg-white/10";

const sectionTitleClass =
  "mb-2 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-neutral-500 dark:text-white/60";

export default function HamburgerMenu({
  searchTerm,
  setSearchTerm,
}: HamburgerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  // Montaje y visibilidad separados para animar también la salida.
  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { getItemCount } = useCart();
  const itemCount = getItemCount();

  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const closeMenu = (restoreFocus = true) => {
    setIsOpen(false);
    if (restoreFocus) {
      window.setTimeout(() => triggerRef.current?.focus(), 0);
    }
  };

  const goToCatalog = () => {
    closeMenu(false);
    window.setTimeout(() => {
      document
        .getElementById("catalogo")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const openCart = () => {
    closeMenu(false);
    window.setTimeout(() => {
      window.dispatchEvent(new Event("hoco:open-cart"));
    }, 75);
  };

  // Segmentado Claro/Oscuro: ThemeContext solo expone toggle.
  const selectTheme = (desired: "light" | "dark") => {
    if (theme !== desired) toggleTheme?.();
  };

  // Despliegue animado: entra montado invisible y se desliza al frame
  // siguiente; al cerrar se desmonta recién cuando termina la salida.
  // Doble rAF: garantiza que el estado inicial (-100%) se pinte antes
  // de transicionar a 0, si no el browser colapsa ambos en un frame.
  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      let secondFrame = 0;
      const firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => setIsVisible(true));
      });
      return () => {
        window.cancelAnimationFrame(firstFrame);
        window.cancelAnimationFrame(secondFrame);
      };
    }
    setIsVisible(false);
    const timeout = window.setTimeout(() => setIsMounted(false), 300);
    return () => window.clearTimeout(timeout);
  }, [isOpen]);

  // Bloquear el scroll del body mientras el menú está abierto.
  // Se compensa el ancho de la scrollbar para que el header no se corra.
  useEffect(() => {
    if (!isMounted) return;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
    };
  }, [isMounted]);

  // Foco inicial, Escape y trampa de Tab dentro del panel.
  useEffect(() => {
    if (!isOpen) return;

    const focusFrame = window.requestAnimationFrame(() => {
      closeRef.current?.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }
      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input:not([disabled])",
        ),
      );
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex min-h-[52px] items-center justify-center rounded-full bg-neutral-900/80 ring-1 ring-black/10 backdrop-blur-md px-8 pt-6 pb-3 focus-visible:ring-2 focus-visible:ring-offset-2 dark:ring-white/20"
        aria-label="Abrir menú de navegación"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={PANEL_ID}
      >
        <span className="text-[11px] font-semibold tracking-[0.12em] text-white">
          MENU
        </span>
      </button>

      {isMounted &&
        createPortal(
          <>
            <div
              aria-hidden="true"
              onClick={() => closeMenu()}
              className={`fixed inset-0 z-[100] bg-black/50 backdrop-blur-md transition-opacity duration-200 motion-reduce:transition-none ${
                isVisible ? "opacity-100" : "opacity-0"
              }`}
            />

            <div
              ref={panelRef}
              id={PANEL_ID}
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              className={`fixed inset-y-0 left-0 z-[100] flex w-full flex-col overflow-hidden border-r border-black/10 bg-white/70 text-neutral-900 shadow-[0_8px_32px_rgba(0,0,0,0.18)] backdrop-blur-xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none sm:w-[min(24rem,92vw)] dark:border-white/10 dark:bg-zinc-950/70 dark:text-white dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)] ${
                isVisible ? "translate-x-0" : "-translate-x-full"
              }`}
              onClick={(event) => event.stopPropagation()}
            >
              {/* Header */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/10 py-1.5 pr-4 pl-5 dark:border-white/10">
                <div className="min-w-0">
                  <h2 className="text-xl leading-tight font-semibold">Menú</h2>
                  <p className="text-xs text-neutral-500 dark:text-white/60">
                    Catálogo mayorista
                  </p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => closeMenu()}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-black/5 ring-1 ring-black/10 transition hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:bg-white/10 dark:ring-white/15 dark:hover:bg-white/15 dark:focus-visible:ring-white"
                  aria-label="Cerrar menú"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Contenido scrolleable, misma scrollbar que CartDialog */}
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-[0.77em] [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:hover:bg-gray-400 [&::-webkit-scrollbar-track]:bg-transparent dark:[&::-webkit-scrollbar-thumb]:bg-gray-700 dark:[&::-webkit-scrollbar-thumb]:hover:bg-gray-600">
                {/* Buscador: Enter cierra y baja al catálogo */}
                <form
                  role="search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    goToCatalog();
                  }}
                >
                  <label htmlFor="menu-search" className="sr-only">
                    Buscar productos por modelo, nombre o SKU
                  </label>
                  <div className="relative">
                    <Search className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-neutral-400 dark:text-white/50" />
                    <Input
                      id="menu-search"
                      ref={searchRef}
                      type="search"
                      autoComplete="off"
                      placeholder="Buscar modelo, ej. iPhone 16"
                      value={searchTerm}
                      onChange={(event) => setSearchTerm(event.target.value)}
                      className="h-12 rounded-[0.77em] border-0 bg-white/85 pr-12 pl-11 text-base font-medium text-neutral-900 shadow-none ring-1 ring-black/10 placeholder:text-neutral-400 focus:bg-white focus-visible:ring-2 focus-visible:ring-neutral-900 dark:bg-neutral-950/60 dark:text-white dark:ring-white/15 dark:placeholder:text-white/40 dark:focus:bg-neutral-950 dark:focus-visible:ring-white"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm("");
                          searchRef.current?.focus();
                        }}
                        className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-neutral-500 transition hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:text-white/60 dark:hover:text-white dark:focus-visible:ring-white"
                        aria-label="Limpiar búsqueda"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                </form>

                {/* Navegación */}
                <section aria-label="Explorar">
                  <h3 className={sectionTitleClass}>Explorar</h3>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={goToCatalog}
                      className={rowClass}
                    >
                      <span className={iconWrapClass}>
                        <LayoutGrid className="h-5 w-5" />
                      </span>
                      <span className="flex-1 text-base font-semibold">
                        Ver productos
                      </span>
                      <ChevronRight
                        className="h-5 w-5 shrink-0 text-neutral-400 dark:text-white/40"
                        aria-hidden="true"
                      />
                    </button>

                    <button type="button" onClick={openCart} className={rowClass}>
                      <span className={iconWrapClass}>
                        <ShoppingCart className="h-5 w-5" />
                      </span>
                      <span className="flex-1 text-base font-semibold">
                        Mi carrito
                      </span>
                      {itemCount > 0 ? (
                        <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-neutral-900 px-2 text-sm font-bold text-white dark:bg-white dark:text-black">
                          {itemCount}
                        </span>
                      ) : (
                        <ChevronRight
                          className="h-5 w-5 shrink-0 text-neutral-400 dark:text-white/40"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </section>

                {/* Apariencia: segmentado estilo pill de cantidades */}
                <section aria-label="Apariencia">
                  <h3 className={sectionTitleClass}>Apariencia</h3>
                  <div
                    role="group"
                    aria-label="Apariencia"
                    className="grid grid-cols-2 gap-1 rounded-[0.77em] bg-neutral-900 p-1 dark:bg-white"
                  >
                    <button
                      type="button"
                      aria-pressed={theme === "light"}
                      disabled={!toggleTheme}
                      onClick={() => selectTheme("light")}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[0.5em] px-3 text-base font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        theme === "light"
                          ? "bg-white text-black shadow"
                          : "text-white/70 hover:text-white dark:text-black/60 dark:hover:text-black"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <Sun className="h-4 w-4 shrink-0" />
                      Claro
                    </button>
                    <button
                      type="button"
                      aria-pressed={theme === "dark"}
                      disabled={!toggleTheme}
                      onClick={() => selectTheme("dark")}
                      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[0.5em] px-3 text-base font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                        theme === "dark"
                          ? "bg-white text-black shadow dark:bg-black dark:text-white"
                          : "text-white/70 hover:text-white dark:text-black/60 dark:hover:text-black"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <Moon className="h-4 w-4 shrink-0" />
                      Oscuro
                    </button>
                  </div>
                </section>
              </div>

              {/* Footer estilo checkout: CTA de WhatsApp siempre visible */}
              <div className="shrink-0 border-t border-black/10 bg-white/60 px-5 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-950/60">
                <a
                  href={WHATSAPP_FIRST_CONTACT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    track("whatsapp_float_click", { source: "menu" });
                    closeMenu(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[0.77em] bg-green-600 px-4 text-base font-semibold text-white transition hover:bg-green-500 focus-visible:ring-2 focus-visible:ring-green-700 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" />
                  Escribinos por WhatsApp
                </a>
                <p className="mt-3 text-center text-xs text-neutral-500 dark:text-white/50">
                  Precios mayoristas en USD · Envíos a todo el país
                </p>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
