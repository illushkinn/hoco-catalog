import { useState } from "react";
import {
  ArrowLeft,
  LayoutGrid,
  MonitorSmartphone,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Send,
} from "lucide-react";
import { Link } from "wouter";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
  GlassSearch,
  type GlassSearchLayer,
  GlassTabs,
  GlassToaster,
  createToaster,
  toast,
} from "@/components/liquid-glass";
import { formatPriceUSD } from "@/components/priceUtils";

const GROUPS = [
  { value: "fundas", label: "Fundas" },
  { value: "vidrios", label: "Vidrios templados" },
  { value: "tablets", label: "Tablets" },
  { value: "cargadores", label: "Cargadores y cables" },
  { value: "mallas", label: "Mallas y smartwatch" },
  { value: "magsafe", label: "Billeteras MagSafe" },
];

const LAYERS: GlassSearchLayer[] = [
  {
    value: "fundas",
    label: "Fundas",
    icon: <Smartphone />,
    items: [
      { value: "armorcc-16", label: "Armor CC iPhone 16", keywords: ["iphone", "16"] },
      { value: "armorcc-16pro", label: "Armor CC iPhone 16 Pro", keywords: ["iphone", "16", "pro"] },
      { value: "silky-s24", label: "Silky CC Samsung S24", keywords: ["samsung", "s24"] },
      { value: "carbon-13", label: "Carbon Rugged iPhone 13", keywords: ["iphone", "13", "carbon"] },
    ],
  },
  {
    value: "vidrios",
    label: "Vidrios templados",
    icon: <ShieldCheck />,
    items: [
      { value: "vt-16pro", label: "Vidrio iPhone 16 Pro", keywords: ["iphone", "16", "pro"] },
      { value: "vt-camara", label: "Vidrio cámara iPhone 16", keywords: ["camara", "iphone"] },
      { value: "vt-45kg", label: "Vidrio 45KG anti-espía", keywords: ["45kg", "anti espia"] },
    ],
  },
  {
    value: "tablets",
    label: "Tablets",
    icon: <MonitorSmartphone />,
    items: [
      { value: "tab-9d", label: "Vidrio curvo 9D tablet 10\"", keywords: ["tablet", "9d"] },
      { value: "tab-funda", label: "Funda tablet 10\"", keywords: ["tablet", "funda"] },
    ],
  },
];

/**
 * Spike de Liquid Glass (Fase 0): evaluación aislada en /glass-lab.
 * No enlazar desde la navegación principal hasta aprobar las métricas.
 */
export default function GlassLab() {
  const [group, setGroup] = useState("fundas");
  const [chosen, setChosen] = useState<string | null>(null);
  const [glassToaster] = useState(() => createToaster());

  const notifyAdded = () => {
    glassToaster("Agregado al carrito", {
      description: "Armor CC iPhone 16 · Negro — USD 4,80",
      action: { label: "Ver carrito" },
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-black text-white">
      <img
        src="/escaparate.webp"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-45"
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black/85" aria-hidden="true" />

      <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-sm font-medium text-white/80 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" />
            Volver al catálogo
          </Link>
          <GlassBadge>Spike · Liquid Glass</GlassBadge>
        </div>

        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Glass sobre el catálogo real
          </h1>
          <p className="mt-2 max-w-xl text-sm text-white/70 sm:text-base">
            Evaluación de Liquid Glass (WebGL2) en el chrome de Hoco Catalog:
            tabs de grupos, buscador, tarjeta de producto, diálogo de pedido
            y toast. La grilla de 2.324 productos queda fuera a propósito.
          </p>
        </div>

        <section aria-label="Grupos de productos" className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-white/60 uppercase">
            Grupos
          </h2>
          <div className="overflow-x-auto pb-1">
            <GlassTabs
              aria-label="Grupos de productos"
              size="lg"
              value={group}
              onValueChange={setGroup}
              options={GROUPS}
            />
          </div>
          <p className="text-sm text-white/70" aria-live="polite">
            Grupo activo: <strong className="text-white">{group}</strong>
          </p>
        </section>

        <section aria-label="Buscador" className="relative z-20 flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-white/60 uppercase">
            Buscador por modelo
          </h2>
          <GlassSearch
            label="Buscar productos por modelo, nombre o SKU"
            placeholder="Buscá por modelo, ej. iPhone 16"
            layers={LAYERS}
            limit={6}
            className="w-full max-w-md"
            onAction={(item) => {
              setChosen(item.label);
              toast("Resultado elegido", { description: item.label });
            }}
          />
          {chosen && (
            <p className="text-sm text-white/70" aria-live="polite">
              Elegido: <strong className="text-white">{chosen}</strong>
            </p>
          )}
        </section>

        <section aria-label="Producto de ejemplo" className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-wide text-white/60 uppercase">
            Card de producto (solo muestra)
          </h2>
          <GlassCard className="max-w-sm p-4">
            <div className="flex items-start gap-4">
              <img
                src="/products-opt/armorcc-iphone-16-pro-max-567f412a.webp"
                alt="Armor CC iPhone 16 Pro Max"
                className="h-20 w-16 shrink-0 rounded-[0.77em] bg-white object-contain"
              />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-white/60 uppercase">
                  <Package className="size-3.5" /> Armor CC
                </p>
                <p className="mt-1 font-semibold">iPhone 16 Pro Max</p>
                <p className="text-sm text-white/70">Negro · Azul · Rojo</p>
                <p className="mt-2 text-lg font-bold">{formatPriceUSD(4.8)}</p>
                <p className="text-[11px] text-white/50">PRECIO FINAL CON IMPUESTOS</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <GlassButton
                size="lg"
                icon={<ShoppingCart />}
                iconPosition="start"
                onClick={notifyAdded}
              >
                Agregar
              </GlassButton>
              <GlassDialog>
                <GlassDialogTrigger size="lg" icon={<LayoutGrid />} iconPosition="start">
                  Ver pedido
                </GlassDialogTrigger>
                <GlassDialogContent>
                  <GlassDialogTitle>Tu pedido</GlassDialogTitle>
                  <GlassDialogDescription>
                    Armor CC iPhone 16 Pro Max · Negro — 10 × {formatPriceUSD(4.8)}
                  </GlassDialogDescription>
                  <p className="mt-4 text-2xl font-bold">{formatPriceUSD(48)}</p>
                  <p className="text-sm opacity-70">
                    Total estimado en USD. Se confirma stock por WhatsApp.
                  </p>
                  <GlassDialogFooter>
                    <GlassDialogClose>Seguir comprando</GlassDialogClose>
                    <GlassDialogClose
                      variant="solid"
                      onClick={() =>
                        glassToaster("Pedido listo", {
                          description: "Se abriría WhatsApp con tu pedido armado.",
                        })
                      }
                    >
                      <span className="inline-flex items-center gap-2">
                        <Send className="size-4" /> Enviar por WhatsApp
                      </span>
                    </GlassDialogClose>
                  </GlassDialogFooter>
                </GlassDialogContent>
              </GlassDialog>
            </div>
          </GlassCard>
          <p className="max-w-xl text-xs text-white/50">
            <Search className="mr-1 inline size-3.5" />
            El buscador de arriba y el toast usan el toaster global; el botón
            “Agregar” usa un toaster local de esta página spike.
          </p>
        </section>
      </div>

      <GlassToaster title="Hoco Catalog" />
      <GlassToaster toaster={glassToaster} title="Hoco Catalog" />
    </div>
  );
}
