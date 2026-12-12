import { useState, useEffect } from "react";
import { ShoppingCart, X, Trash2, Plus, Minus, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { formatPriceUSD } from "@/components/priceUtils";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { track } from "@/lib/telemetry";

/**
 * Carrito flotante con vista previa y pedido por WhatsApp.
 * Los precios están en USD, igual que el catálogo.
 */
export default function FloatingCart() {
  const { items, removeItem, updateQuantity, getTotal, getItemCount, clearCart } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const itemCount = getItemCount();
  const total = getTotal();

  // El toast "Ver carrito" abre este panel vía evento global.
  useEffect(() => {
    const openCart = () => setIsOpen(true);
    window.addEventListener("hoco:open-cart", openCart);
    return () => window.removeEventListener("hoco:open-cart", openCart);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleWhatsAppOrder = () => {
    if (items.length === 0) return;
    track("cart_whatsapp_click", {
      items: items.length,
      units: itemCount,
      totalUsd: total,
      skus: items.map((item) => item.id),
    });
    const message = buildOrderMessage(items, total);
    window.open(buildWhatsAppUrl(message), "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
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

      {isOpen && (
        <div className="fixed inset-0 z-50 flex flex-row items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
          <div
            className="bg-white/55 dark:bg-zinc-900/55 backdrop-blur-xl border border-white/30 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.12)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] w-full sm:w-96 max-h-[80vh] overflow-y-auto rounded-[0.77em] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-gray-700 [&::-webkit-scrollbar-thumb]:rounded-[0.77em] [&::-webkit-scrollbar-thumb]:hover:bg-gray-400 dark:[&::-webkit-scrollbar-thumb]:hover:bg-gray-600"
            style={{
              WebkitBackdropFilter: "blur(16px)",
              boxShadow:
                "0 8px 32px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.5)",
            }}
          >
            <div
              className="sticky top-0 bg-white/70 dark:bg-black/70 backdrop-blur-md border-b border-white/20 dark:border-white/10 p-4 flex flex-row items-center justify-between gap-2 z-10 shadow-sm"
              style={{ WebkitBackdropFilter: "blur(12px)" }}
            >
              <h2 className="text-lg font-semibold text-black dark:text-white">
                Mi Carrito
              </h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-center min-h-[44px] min-w-[44px] p-1 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2"
                aria-label="Cerrar carrito"
              >
                <X className="w-5 h-5 text-black dark:text-white" />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="p-8 text-center">
                <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-600 opacity-50" />
                <p className="text-gray-600 dark:text-white">
                  Tu carrito está vacío
                </p>
              </div>
            ) : (
              <>
                <div className="p-4 space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-row items-start justify-start gap-3 p-3 bg-neutral-900/80 dark:bg-neutral-900 rounded-[0.77em] min-w-0"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-16 h-16 object-contain shrink-0 rounded-[0.5em] bg-white"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="flex w-16 h-16 shrink-0 items-center justify-center rounded-[0.5em] bg-white/10 text-white/60">
                          <ImageOff className="w-6 h-6" aria-hidden="true" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium line-clamp-2 text-white">
                          {item.name}
                        </p>
                        {item.variant && (
                          <p className="text-xs text-white/75 line-clamp-1">
                            {item.variant}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-white/80">
                          SKU {item.id}
                        </p>
                        <p className="mt-1 text-xs text-white">
                          {formatPriceUSD(item.priceUsd)}
                        </p>
                      </div>
                      <div className="flex flex-col items-end justify-start gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="flex items-center justify-center min-h-[44px] min-w-[44px] p-1 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2"
                          aria-label={`Eliminar ${item.name} del carrito`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </button>
                        <div className="flex flex-row items-center justify-center gap-1 bg-black dark:bg-white rounded-[0.77em]">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            className="flex items-center justify-center min-h-[44px] min-w-[44px] p-1 focus-visible:ring-2 focus-visible:ring-offset-2"
                            aria-label="Disminuir cantidad"
                          >
                            <Minus className="w-3 h-3 text-white dark:text-black" />
                          </button>
                          <span className="w-6 text-center text-xs font-medium text-white dark:text-black">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            className="flex items-center justify-center min-h-[44px] min-w-[44px] p-1 focus-visible:ring-2 focus-visible:ring-offset-2"
                            aria-label="Aumentar cantidad"
                          >
                            <Plus className="w-3 h-3 text-white dark:text-black" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className="sticky bottom-0 bg-white/70 dark:bg-black/70 backdrop-blur-md border-t border-white/20 dark:border-white/10 p-4 space-y-3 shadow-sm"
                  style={{ WebkitBackdropFilter: "blur(12px)" }}
                >
                  <div className="flex flex-row items-center justify-between gap-2 text-lg font-semibold min-w-0">
                    <span className="text-black dark:text-white">Total:</span>
                    <span className="text-black dark:text-white">
                      {formatPriceUSD(total)}
                    </span>
                  </div>
                  <Button
                    onClick={handleWhatsAppOrder}
                    className="w-full min-h-[48px] bg-green-600 text-white font-semibold"
                  >
                    Enviar pedido por WhatsApp
                  </Button>
                  <p className="text-center text-xs text-gray-600 dark:text-gray-400">
                    Se abre WhatsApp con tu pedido. Coordinamos stock y pago.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => clearCart()}
                    className="w-full min-h-[48px] text-black dark:text-white border-black dark:border-white"
                  >
                    Limpiar carrito
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
