/**
 * Liquid Glass (WebGL2) — componentes copiados verbatim desde
 * https://github.com/bilalgursen/liquid-glass (MIT, v3.4 beta).
 * Solo se incluyen los del chrome de la app; NO usar dentro de la
 * grilla de productos (2.324 cards): el contexto WebGL es uno solo y
 * debe quedar para superficies fijas (header, tabs, buscador, carrito).
 */
export { GlassButton, type GlassButtonProps } from "./glass-button";
export { GlassCard, type GlassCardProps } from "./glass-card";
export { GlassBadge } from "./glass-badge";
export { GlassTabs, type GlassTabsProps } from "./glass-tabs";
export {
  GlassSearch,
  type GlassSearchItem,
  type GlassSearchLayer,
  type GlassSearchProps,
} from "./glass-search";
export {
  GlassDialog,
  GlassDialogTrigger,
  GlassDialogContent,
  GlassDialogTitle,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogClose,
  type GlassDialogProps,
} from "./glass-dialog";
export {
  GlassToaster,
  createToaster,
  toast,
  type GlassToasterProps,
} from "./glass-toast";
