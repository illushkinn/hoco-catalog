import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Menu, X, Search, Sun, Moon, LayoutGrid } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

interface HamburgerMenuProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

export default function HamburgerMenu({
  searchTerm,
  setSearchTerm,
}: HamburgerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const goToCatalog = () => {
    setIsOpen(false);
    window.setTimeout(() => {
      document
        .getElementById("catalogo")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  // Bloquear scroll del body cuando el menú está abierto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    // Cleanup al desmontar
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <>
      {/* Hamburger Button - Sin hover */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center min-h-[44px] min-w-[44px] p-1.5 bg-neutral-900/80 rounded-full focus-visible:ring-2 focus-visible:ring-offset-2"
        aria-label="Abrir menú de navegación"
        aria-expanded={isOpen}
      >
        <Menu className="w-6 h-6 text-white" />
      </button>

      {/* Sidebar Overlay - Renderizado con Portal fuera del header */}
      {isOpen && createPortal(
        <>
          {/* Backdrop con blur reforzado */}
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-md z-[100] transition-opacity"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Sidebar - Glassmorphism mejorado - Mitad de pantalla */}
          <div 
            className="fixed top-0 left-0 h-full w-full sm:w-1/2 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-white/10 z-[100] shadow-[0_8px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header - Sticky */}
            <div 
              className="flex-shrink-0 p-6 border-b border-gray-200 dark:border-white/10 sticky top-0 bg-white dark:bg-gray-900 z-10 transition-all duration-300"
            >
              <div className="flex flex-row items-center justify-between gap-2 min-w-0">
                <h2 className="text-2xl font-bold text-black dark:text-white min-w-0">Menú</h2>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center min-h-[44px] min-w-[44px] p-2 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2"
                  aria-label="Cerrar menú"
                >
                  <X className="w-6 h-6 text-black dark:text-white" />
                </button>
              </div>
            </div>

            {/* Contenido Scrolleable con scrollbar estilizado */}
            <div 
              className="flex-1 overflow-y-scroll px-6 py-6 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-gray-700 [&::-webkit-scrollbar-thumb]:rounded-[0.77em] [&::-webkit-scrollbar-thumb]:hover:bg-gray-400 dark:[&::-webkit-scrollbar-thumb]:hover:bg-gray-600"
              style={{
                overscrollBehavior: 'contain',
                WebkitOverflowScrolling: 'touch',
                minHeight: '0'
              }}
            >
              {/* Indicador de scroll superior - solo mobile */}
              <div className="md:hidden mb-4 flex justify-center">
                <div className="w-12 h-1 bg-gray-300 dark:bg-gray-700 rounded-[0.77em]"></div>
              </div>

              {/* Tema claro / oscuro */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-3 text-black dark:text-white">Apariencia</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleTheme}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-3 py-2 text-base rounded-[0.77em] border-2 font-medium text-black dark:text-white dark:border-white"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="w-4 h-4 shrink-0" />
                      Modo claro
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 shrink-0" />
                      Modo oscuro
                    </>
                  )}
                </Button>
              </div>

              {/* Search */}
              <div className="mb-8">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-400 w-5 h-5" />
                  <Input
                    placeholder="Buscar productos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-12 pr-4 py-5 bg-gray-50 dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-black focus:ring-0 focus:border-neutral-900 dark:focus:border-white transition-all text-base font-medium text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  />
                </div>
              </div>

              {/* Catálogo */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4 text-black dark:text-white">Catálogo</h3>
                <button
                  type="button"
                  onClick={goToCatalog}
                  className="flex w-full flex-row items-center justify-between gap-3 min-h-[48px] px-4 py-4 transition-all font-medium text-left rounded-[0.77em] bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white touch-manipulation focus-visible:ring-2 focus-visible:ring-offset-2"
                >
                  <span className="flex items-center gap-3 text-base font-semibold">
                    <LayoutGrid className="w-5 h-5" />
                    Ver productos
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">→</span>
                </button>
              </div>

              {/* Espacio extra para scroll cómodo - MUY IMPORTANTE */}
              <div className="h-40"></div>
              
              {/* Indicador visual de scroll - solo visible en mobile */}
              <div className="sticky bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white dark:from-gray-900 to-transparent pointer-events-none md:hidden"></div>
            </div>

            {/* Footer Button */}
            <div 
              className="flex-shrink-0 p-6 border-t border-gray-200 dark:border-white/10 bg-white dark:bg-gray-900 sticky bottom-0 transition-all duration-300"
            >
              <button
                type="button"
                onClick={goToCatalog}
                className="w-full sm:w-auto min-h-[48px] py-4 px-6 bg-neutral-900 text-white font-semibold transition-colors rounded-[0.77em] text-base border-2 border-transparent dark:border-white focus-visible:ring-2 focus-visible:ring-offset-2"
              >
                Ver Productos
              </button>
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
}
