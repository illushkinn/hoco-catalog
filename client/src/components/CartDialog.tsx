import type { RefObject } from "react";
import { ImageOff, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { useCart } from "@/contexts/CartContext";
import { formatPriceUSD } from "@/components/priceUtils";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { track } from "@/lib/telemetry";

interface CartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Botón flotante CSS: el diálogo no tiene trigger propio, el foco vuelve ahí al cerrar. */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Panel del carrito como GlassDialog (Fase 1 Liquid Glass).
 * Chunk lazy: FloatingCart lo importa con React.lazy para que el engine
 * WebGL no entre en el bundle principal. La lógica es la misma que tenía
 * el modal CSS: ítems, cantidades, total USD y pedido por WhatsApp.
 */
export default function CartDialog({ open, onOpenChange, triggerRef }: CartDialogProps) {
  const { items, removeItem, updateQuantity, getTotal, getItemCount, clearCart } = useCart();
  const itemCount = getItemCount();
  const total = getTotal();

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
    <GlassDialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <GlassDialogContent finalFocus={() => triggerRef.current}>
        <div className="flex flex-row items-center justify-between gap-2">
          <GlassDialogTitle>Mi Carrito</GlassDialogTitle>
          <GlassDialogClose
            aria-label="Cerrar carrito"
            className="h-11! w-11! shrink-0 px-0!"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </GlassDialogClose>
        </div>
        <GlassDialogDescription className="sr-only">
          Revisá los productos, ajustá las cantidades y enviá el pedido por WhatsApp.
        </GlassDialogDescription>

        {items.length === 0 ? (
          <div className="py-8 text-center">
            <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-600 opacity-50" />
            <p className="text-gray-600 dark:text-white">
              Tu carrito está vacío
            </p>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-[0.77em] [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:hover:bg-gray-400 [&::-webkit-scrollbar-track]:bg-transparent dark:[&::-webkit-scrollbar-thumb]:bg-gray-700 dark:[&::-webkit-scrollbar-thumb]:hover:bg-gray-600">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-row items-start justify-start gap-3 p-3 bg-neutral-900/80 dark:bg-neutral-900 rounded-[0.77em] min-w-0 ring-1 ring-black/10 dark:ring-white/15"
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

            <div className="shrink-0 space-y-3">
              <div className="flex flex-row items-center justify-between gap-2 text-lg font-semibold min-w-0">
                <span className="text-black dark:text-white">Total:</span>
                <span className="text-black dark:text-white">
                  {formatPriceUSD(total)}
                </span>
              </div>
              <Button
                type="button"
                onClick={handleWhatsAppOrder}
                className="w-full min-h-[48px] bg-green-600 text-white font-semibold"
              >
                Enviar pedido por WhatsApp
              </Button>
              <p className="text-center text-xs text-gray-600 dark:text-gray-400">
                Se abre WhatsApp con tu pedido. Coordinamos stock y pago.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => clearCart()}
                className="w-full min-h-[48px] text-black dark:text-white border-black dark:border-white"
              >
                Limpiar carrito
              </Button>
            </div>
          </>
        )}
      </GlassDialogContent>
    </GlassDialog>
  );
}
