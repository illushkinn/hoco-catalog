import { useEffect, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { DollarSign, Package, Truck, MessageCircle } from "lucide-react";
import { WHATSAPP_FIRST_CONTACT_URL } from "@/lib/whatsapp";
import { Logo, LogoText } from "@/components/Logo";
import CatalogBrowser from "@/components/CatalogBrowser";
import FloatingCart from "@/components/FloatingCart";
import FloatingActions from "@/components/FloatingActions";
import HamburgerMenu from "@/components/HamburgerMenu";
import { track } from "@/lib/telemetry";

/**
 * Página principal del catálogo mayorista
 *
 * Diseño: Analógico - Pizarrón Escolar
 * Enfoque: Mobile-first con Flexbox
 * - Paleta: Beige, marrón, colores cálidos
 * - Tipografía: Roboto (fuente oficial de Material Design)
 * - Dark mode soportado
 * - Precios en USD (lista del proveedor)
 * - Carrito de compras funcional
 * - Integración con WhatsApp
 */
export default function Home() {
  const [searchTerm, setSearchTerm] = useState("");

  // Scroll-linked hero parallax
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 80]);
  const heroOpacity = useTransform(scrollY, [0, 400], [1, 0]);

  useEffect(() => {
    track("page_view", { referrer: document.referrer || null });
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-black">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:px-4 focus:py-2 focus:bg-black focus:text-white focus:rounded focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white"
      >
        Saltar al contenido principal
      </a>

      {/* Header - Navbar con glassmorphism */}
      <header 
        className="sticky top-0 bg-white/60 dark:bg-black/60 backdrop-blur-md z-50 shadow-[0_4px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.3)] transition-all duration-300"
        style={{
          WebkitBackdropFilter: 'blur(12px)'
        }}
      >
        <nav
          aria-label="Navegación principal"
          className="container py-1.5 sm:py-2"
        >
          <div className="flex flex-row items-center justify-between gap-4 min-w-0">
            <div className="flex items-center gap-2">
              <Logo width={28} height={28} />
              <LogoText />
            </div>
            <HamburgerMenu
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
            />
          </div>
        </nav>
      </header>

      {/* Hero Section — Editorial Tech */}
      <motion.section
        className="relative w-full min-h-[calc(100svh-60px)] flex flex-col bg-white dark:bg-black overflow-hidden"
        style={{ y: heroY, opacity: heroOpacity }}
      >
        {/* Subtle background grain */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.06] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJmIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iLjc0IiBudW1PY3RhdmVzPSIzIiAvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNmKSIgb3BhY2l0eT0iMCIgLz48L3N2Zz4=')]" />

        <div className="container px-6 md:px-16 pt-7 md:pt-8 flex-1 flex flex-col items-center justify-center text-center md:text-left md:items-start md:justify-start">
          <motion.div
            className="flex-1 flex flex-col items-center justify-center pb-8 md:grid md:grid-cols-2 md:items-end md:gap-x-12 md:pb-12 md:text-left"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: 0.18, delayChildren: 0.15 },
              },
            }}
          >
            {/* Main heading — oversized, editorial */}
            <h1 className="text-[clamp(2.8rem,14vw,7rem)] font-bold text-black dark:text-white leading-[0.82] tracking-[-0.06em] -ml-[0.04em] md:col-start-1 md:row-start-1">
              <motion.span
                variants={{
                  hidden: { opacity: 0, y: 60, filter: "blur(12px)" },
                  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
                }}
                className="block"
              >
                Accesorios
              </motion.span>
              <motion.span
                variants={{
                  hidden: { opacity: 0, y: 60, filter: "blur(12px)" },
                  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
                }}
                className="block text-neutral-500 dark:text-neutral-400"
              >
                de calidad
              </motion.span>
              <motion.span
                variants={{
                  hidden: { opacity: 0, y: 60, filter: "blur(12px)" },
                  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
                }}
                className="block"
              >
                para tu tienda
              </motion.span>
            </h1>

            {/* Description */}

            {/* Features — justo debajo del texto */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] } },
              }}
              className="flex flex-row flex-wrap items-center gap-5 sm:gap-7 mt-8 sm:mt-10 md:col-start-1 md:row-start-2"
            >
              <div className="flex items-center gap-2 text-sm sm:text-base text-neutral-600 dark:text-neutral-400">
                <span className="text-amber-600 dark:text-amber-400 text-base sm:text-lg" aria-hidden="true">✓</span>
                Más de 2.300 productos
              </div>
              <div className="flex items-center gap-2 text-sm sm:text-base text-neutral-600 dark:text-neutral-400">
                <span className="text-amber-600 dark:text-amber-400 text-base sm:text-lg" aria-hidden="true">✓</span>
                Precios mayoristas en USD
              </div>
              <div className="flex items-center gap-2 text-sm sm:text-base text-neutral-600 dark:text-neutral-400">
                <span className="text-amber-600 dark:text-amber-400 text-base sm:text-lg" aria-hidden="true">✓</span>
                Envíos a todo el país
              </div>
            </motion.div>

            {/* Escaparate HOCO */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.1, 0.25, 1] } },
              }}
              className="mt-10 flex justify-end md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:justify-center md:self-end"
            >
              <img
                src="/escaparate.webp"
                alt="Escaparate de accesorios HOCO"
                width={1080}
                height={1278}
                className="hidden md:block h-auto w-full object-contain md:max-h-[calc(100vh-10rem)] md:w-full"
                loading="eager"
                decoding="async"
              />
            </motion.div>
          </motion.div>
        </div>

        {/* Decorative line — subtle */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-neutral-200/60 via-neutral-300/30 to-transparent dark:from-neutral-800/60 dark:via-neutral-700/30" />
      </motion.section>

      {/* Main Content */}
      <main id="main-content" className="container py-4 sm:py-8 flex-grow bg-white dark:bg-black">
        <CatalogBrowser searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      </main>

      {/* Ventajas competitivas — contenido de diferenciación */}
      <section
        aria-label="Ventajas de comprar al por mayor"
        className="container py-12 sm:py-16 bg-neutral-50 dark:bg-neutral-950/50 border-y border-neutral-200/50 dark:border-white/10"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            <div className="flex flex-col items-center gap-3 rounded-xl bg-white dark:bg-neutral-900 p-6 sm:p-8 border border-neutral-200/50 dark:border-white/10 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">
                <DollarSign className="h-6 w-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-white">Precios en USD</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 text-center leading-relaxed">
                Tarifas mayoristas en dólares, sin conversión a ARS.
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-xl bg-white dark:bg-neutral-900 p-6 sm:p-8 border border-neutral-200/50 dark:border-white/10 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                <Package className="h-6 w-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-white">Más de 2.300 productos</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 text-center leading-relaxed">
                Catálogo amplio de accesorios HOCO para tu tienda.
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-xl bg-white dark:bg-neutral-900 p-6 sm:p-8 border border-neutral-200/50 dark:border-white/10 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 text-green-600 dark:bg-green-900/20 dark:text-green-400">
                <Truck className="h-6 w-6" />
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-white">Envíos a todo el país</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 text-center leading-relaxed">
                Llegamos a cualquier punto de Argentina.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer — moderno, sin glass (respeta regla del AGENTS.md) */}
      <footer
        role="contentinfo"
        className="relative bg-white dark:bg-black mt-8 sm:mt-12 border-t border-neutral-200/50 dark:border-white/10"
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-neutral-300/50 to-transparent dark:via-white/10"
          aria-hidden
        />

        <div className="container px-6 sm:px-16 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 sm:gap-16">
            {/* Brand */}
            <div className="lg:col-span-1">
              <div className="flex items-center gap-3 mb-8">
                <Logo width={34} height={34} className="text-green-600 dark:text-green-400" />
                <LogoText />
              </div>
              <p className="text-sm text-neutral-600 dark:text-neutral-400 max-w-xs leading-relaxed">
                Accesorios premium para smartphones y tiendas de servicios técnicos. Capital Federal, Buenos Aires.
              </p>
            </div>

            {/* Enlaces */}
            <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:col-span-2">
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400 mb-6">
                  Catálogo
                </h3>
                <ul className="space-y-3">
                  <li>
                    <a
                      href="#catalogo"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      Ver productos
                    </a>
                  </li>
                  <li>
                    <a
                      href="#catalogo"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      Buscar por modelo
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400 mb-6">
                  Empresa
                </h3>
                <ul className="space-y-3">
                  <li>
                    <a
                      href="#"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      Quiénes somos
                    </a>
                  </li>
                  <li>
                    <a
                      href="#"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      Términos y condiciones
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400 mb-6">
                  Contacto
                </h3>
                <ul className="space-y-3">
                  <li>
                    <a
                      href="tel:+5491124063009"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      +54 9 11 2406 3009
                    </a>
                  </li>
                  <li>
                    <a
                      href="mailto:thinktank.png@gmail.com"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      thinktank.png@gmail.com
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-sm uppercase tracking-[0.15em] text-neutral-500 dark:text-neutral-400 mb-6">
                  Envíos
                </h3>
                <ul className="space-y-3">
                  <li>
                    <a
                      href="#"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      Envíos a todo el país
                    </a>
                  </li>
                  <li>
                    <a
                      href="#"
                      className="text-sm text-neutral-700 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors"
                    >
                      Consultar costos de envío
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* CTA WhatsApp */}
          <div className="mt-16 sm:mt-20 pt-8 border-t border-neutral-200/50 dark:border-white/10 flex flex-col items-center justify-center gap-4 text-center">
            <a
              href={WHATSAPP_FIRST_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-[0.77em] bg-green-600 text-base font-semibold text-white shadow-sm transition hover:bg-green-500 focus-visible:ring-2 focus-visible:ring-green-500/50 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-neutral-900"
            >
              <MessageCircle className="h-5 w-5" />
              Escribinos por WhatsApp
            </a>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Precios mayoristas en USD · Envíos a todo el país
            </p>
          </div>

          {/* Legal */}
          <div className="mt-12 sm:mt-16 pt-8 border-t border-neutral-200/50 dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-500/60">
            <p>© 2026 Stock para tu Negocio · Argentina</p>
            <p>CUIT: 20-19025451-9</p>
            <p>Defensa del Consumidor · 0800-666-1518</p>
          </div>
        </div>
      </footer>

      {/* Componentes flotantes */}
      <FloatingCart />
      <FloatingActions />
    </div>
  );
}
