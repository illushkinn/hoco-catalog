import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useCart } from "@/contexts/CartContext";
import { track } from "@/lib/telemetry";
import { WHATSAPP_FIRST_CONTACT_URL } from "@/lib/whatsapp";

/**
 * Menú textual (impronta The Brand Crew).
 *
 * En vez de un botón hamburguesa con panel lateral, renderiza enlaces de texto
 * directo: Catálogo, Carrito y Contacto. Sin panel, sin línea alrededor, sin
 * hamburguesa. El carrito se abre como popup flotante desde FloatingCart.
 */
export default function HamburgerMenu({
  searchTerm,
  setSearchTerm,
}: {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}) {
  const { theme, toggleTheme } = useTheme();
  const { getItemCount } = useCart();
  const itemCount = getItemCount();

  const openCart = () => {
    window.dispatchEvent(new Event("hoco:open-cart"));
  };

  const selectTheme = (desired: "light" | "dark") => {
    if (theme !== desired) toggleTheme?.();
  };

  return (
    <div className="flex items-center gap-3">
      {/* Catálogo */}
      <a
        href="#catalogo"
        className="text-sm font-medium text-neutral-900 dark:text-white hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
      >
        Catálogo
      </a>

      {/* Carrito */}
      <button
        type="button"
        onClick={openCart}
        className="flex items-center gap-1.5 text-sm font-medium text-neutral-900 dark:text-white hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
      >
        <ShoppingCart className="w-4 h-4" />
        Carrito
        {itemCount > 0 && (
          <span className="text-[10px] font-bold">
            {itemCount}
          </span>
        )}
      </button>

      {/* Contacto (WhatsApp) */}
      <a
        href={WHATSAPP_FIRST_CONTACT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm font-medium text-neutral-900 dark:text-white hover:text-neutral-600 dark:hover:text-neutral-300 transition-colors"
        onClick={() => track("whatsapp_float_click", { source: "menu" })}
      >
        Contacto
      </a>

      {/* Apariencia: segmento claro/oscuro */}
      <div
        role="group"
        aria-label="Apariencia"
        className="flex items-center gap-1 rounded-[0.5em] bg-neutral-900 p-1 dark:bg-white"
      >
        <button
          type="button"
          aria-pressed={theme === "light"}
          disabled={!toggleTheme}
          onClick={() => selectTheme("light")}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[0.4em] px-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ☀
        </button>
        <button
          type="button"
          aria-pressed={theme === "dark"}
          disabled={!toggleTheme}
          onClick={() => selectTheme("dark")}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[0.4em] px-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ☾
        </button>
      </div>
    </div>
  );
}
