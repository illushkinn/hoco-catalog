import { useState, useEffect, useRef } from "react";
import { ArrowUp, MessageCircle } from "lucide-react";
import { WHATSAPP_FIRST_CONTACT_URL } from "@/lib/whatsapp";
import { track } from "@/lib/telemetry";

/**
 * Botones flotantes: WhatsApp y Volver Arriba.
 *
 * Sin fondo sólido: solo trazo (stroke) que contrasta en modo claro y oscuro.
 * El FAB de WhatsApp conserva el patrón de firma del estudio (entrada con spring,
 * anillo de pulso, hover solo con mouse real y retirada cuando el footer está a la vista).
 */
export default function FloatingActions() {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const fabRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Con el footer a la vista el FAB se aparta: ahí ya hay navegación
  // propia y taparía el final de los links legales.
  useEffect(() => {
    const fab = fabRef.current;
    const footer = document.querySelector("footer");
    if (!fab || !footer || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => fab.classList.toggle("is-hidden", entry.isIntersecting),
      { threshold: 0.99 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="fixed bottom-24 right-6 z-40 flex flex-col gap-3">
      {/* WhatsApp FAB — solo trazo, sin fondo sólido */}
      <a
        ref={fabRef}
        href={WHATSAPP_FIRST_CONTACT_URL}
        onClick={() => track("whatsapp_float_click")}
        target="_blank"
        rel="noopener noreferrer"
        className="relative flex h-14 w-14 items-center justify-center rounded-full ring-1 ring-inset ring-neutral-900/20 dark:ring-neutral-100/40 transition-all duration-300 hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-2 is-hidden:opacity-0 is-hidden:pointer-events-none"
        aria-label="Contactar por WhatsApp"
        title="Contactar por WhatsApp"
      >
        <span
          className="absolute inset-0 rounded-full bg-neutral-900/5 dark:bg-neutral-100/5 transition-opacity opacity-0 group-hover:opacity-100"
          aria-hidden="true"
        />
        <MessageCircle
          className="pointer-events-none h-6 w-6 stroke-[2.5px] text-neutral-900 dark:text-neutral-100 transition-colors"
          strokeWidth={2.5}
        />
      </a>

      {/* Botón Volver Arriba — solo trazo, sin fondo sólido */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="relative flex h-12 w-12 items-center justify-center rounded-full ring-1 ring-inset ring-neutral-900/20 dark:ring-neutral-100/40 transition-all duration-300 hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-2 animate-in fade-in"
          aria-label="Volver al inicio"
        >
          <span
            className="absolute inset-0 rounded-full bg-neutral-900/5 dark:bg-neutral-100/5 transition-opacity opacity-0 group-hover:opacity-100"
            aria-hidden="true"
          />
          <ArrowUp
            className="pointer-events-none h-5 w-5 stroke-[2.5px] text-neutral-900 dark:text-neutral-100 transition-colors"
            strokeWidth={2.5}
          />
        </button>
      )}
    </div>
  );
}
