import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import { lazy, Suspense } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { CartProvider } from "@/contexts/CartContext";
import Home from "@/pages/Home";

// Liquid Glass solo en la ruta spike: chunk separado, no pesa en la home.
const GlassLab = lazy(() => import("@/pages/GlassLab"));

// El toaster glass se carga asíncrono tras el primer paint: el bundle
// principal no paga los ~94 KB gzip del engine WebGL.
const GlassToaster = lazy(() =>
  import("@/components/liquid-glass/glass-toast").then((m) => ({
    default: m.GlassToaster,
  })),
);

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route
        path={"/glass-lab"}
        component={() => (
          <Suspense fallback={null}>
            <GlassLab />
          </Suspense>
        )}
      />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="dark"
        switchable
      >
        <CartProvider>
          <TooltipProvider>
            <Toaster />
            <Suspense fallback={null}>
              <GlassToaster title="Hoco Catalog" />
            </Suspense>
            <Router />
          </TooltipProvider>
        </CartProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
