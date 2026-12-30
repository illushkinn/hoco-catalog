import { SVGProps } from "react";

/**
 * Isologotipo — Stock para tu Negocio.
 *
 * Símbolo: caja/stock fusionada con silueta de smartphone, trazo fino y premium.
 * Wordmark: "STOCK" en neutro, "PARA TU NEGOCIO" en verde de acción.
 * Usa `currentColor` para adaptarse al tema claro/oscuro del contenedor.
 */
export function Logo({ className, width = 32, height = 32 }: SVGProps<SVGSVGElement> & { className?: string; width?: number; height?: number }) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Stock para tu Negocio"
    >
      {/* Símbolo: caja con smartphone */}
      <path
        d="M8 8h16v16H8z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="opacity-40"
      />
      <rect x="10" y="10" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path
        d="M13 13h6v8h-6z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="opacity-60"
      />
      <path d="M16 12h0.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function LogoText({ className }: { className?: string }) {
  return (
    <span className={`flex flex-col leading-none ${className}`}>
      <span className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
        STOCK
      </span>
      <span className="text-xs font-bold tracking-wider text-green-600 dark:text-green-400 uppercase">
        para tu negocio
      </span>
    </span>
  );
}
