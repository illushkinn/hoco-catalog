import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

// El panel del carrito es un GlassDialog: chunk lazy separado para que el
// engine WebGL no entre en el bundle principal (mismo patrón que el
// GlassToaster de App.tsx). Se monta en la primera apertura y queda montado
// para que el cierre conserve su animación de salida.
const CartDialog = lazy(() => import("@/components/CartDialog"));
const preloadCartDialog = () => {
  void import("@/components/CartDialog");
};

/**
 * Botón flotante del carrito (CSS) + panel GlassDialog.
 * Los precios están en USD, igual que el catálogo.
 */
export default function FloatingCart() {
  const { getItemCount } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemCount = getItemCount();

  const openCart = () => {
    setDialogMounted(true);
    setIsOpen(true);
  };

  // El toast "Ver carrito" abre este panel vía evento global.
  useEffect(() => {
    const openCartOnEvent = () => openCart();
    window.addEventListener("hoco:open-cart", openCartOnEvent);
    return () => window.removeEventListener("hoco:open-cart", openCartOnEvent);
  }, []);

  // Precarga del chunk del diálogo en idle: el primer click no espera la red.
  // No hay scroll lock manual: con modal=true el Dialog del SDK ya vuelve
  // inerte la página y bloquea su scroll.
  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => preloadCartDialog(), { timeout: 3000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => preloadCartDialog(), 1500);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : openCart())}
        onMouseEnter={preloadCartDialog}
        onFocus={preloadCartDialog}
        onPointerDown={preloadCartDialog}
        aria-label={isOpen ? "Cerrar carrito" : "Abrir carrito de compras"}
        aria-expanded={isOpen}
        className="halo-cart fixed bottom-6 right-6 z-40 bg-neutral-900 text-white rounded-full min-h-[48px] min-w-[48px] p-3 transition-all hover:scale-110 flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-offset-2"
      >
        <ShoppingCart className="w-6 h-6" />
        {itemCount > 0 && (
          <span className="absolute -top-2.5 -right-2.5 bg-neutral-900 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold shadow-xl border-2 border-white">
            {itemCount}
          </span>
        )}
      </button>

      {dialogMounted && (
        <Suspense fallback={null}>
          <CartDialog
            open={isOpen}
            onOpenChange={(next) => setIsOpen(next)}
            triggerRef={triggerRef}
          />
        </Suspense>
      )}
    </>
  );
}
