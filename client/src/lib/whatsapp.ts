import { formatPriceUSD } from "@/components/priceUtils";

export const WHATSAPP_NUMBER = "5491124063009";
export const WHATSAPP_FIRST_CONTACT_MESSAGE =
  "Hola, me interesa conocer más sobre sus productos.";

export const buildWhatsAppUrl = (message: string): string =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const WHATSAPP_FIRST_CONTACT_URL = buildWhatsAppUrl(
  WHATSAPP_FIRST_CONTACT_MESSAGE,
);

export interface OrderLine {
  id: string;
  name: string;
  variant: string | null;
  priceUsd: number;
  quantity: number;
}

/**
 * Arma el mensaje de pedido para WhatsApp.
 * Una línea por ítem, con variante y SKU para que el vendedor no tenga que
 * adivinar qué producto es.
 */
export const buildOrderMessage = (
  items: OrderLine[],
  totalUsd: number,
): string => {
  const lines = items
    .map((item) => {
      const variant = item.variant ? `${item.variant} · ` : "";
      const subtotal = item.priceUsd * item.quantity;
      return [
        `• ${item.name}`,
        `  ${variant}SKU ${item.id}`,
        `  ${item.quantity} x ${formatPriceUSD(item.priceUsd)} = ${formatPriceUSD(subtotal)}`,
      ].join("\n");
    })
    .join("\n\n");

  return [
    "*Nuevo pedido mayorista*",
    "",
    lines,
    "",
    `*Total estimado: ${formatPriceUSD(totalUsd)}*`,
    "",
    "Precios en USD. Coordinamos stock y forma de pago.",
  ].join("\n");
};
