import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTheme } from "@/stores/useTheme";
import { useEffect } from "react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import Speak from "./pages/Speak";
import Chat from "./pages/Chat";
import Videos from "./pages/Videos";
import Profile from "./pages/Profile";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/useAuthStore";
import { Navigation } from "@/components/ui/Navigation";
import { Footer } from "@/components/ui/Footer";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry on 401 — user needs to re-authenticate
      retry: (failureCount, error: any) => {
        if (error?.status === 401 || error?.status === 403) return false;
        return failureCount < 2;
      },
      staleTime: 30_000, // 30 seconds
    },
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Route guards
// ─────────────────────────────────────────────────────────────────────────────

/** Redirects unauthenticated users to /auth */
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const token = useAuthStore((state) => state.token);
  if (!token) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
};

/** Redirects already-authenticated users away from /auth to home */
const GuestOnlyRoute = ({ children }: { children: React.ReactNode }) => {
  const token = useAuthStore((state) => state.token);
  if (token) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

// ─────────────────────────────────────────────────────────────────────────────
// Layout wrapper — wraps every page with the shared nav + footer
// ─────────────────────────────────────────────────────────────────────────────
const PageLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navigation />
    {children}
    <Footer />
  </>
);

// ─────────────────────────────────────────────────────────────────────────────
// Router
// ─────────────────────────────────────────────────────────────────────────────
const router = createBrowserRouter(
  [
    {
      // Home — public, 3-D cinematic landing page
      path: "/",
      element: (
        <PageLayout>
          <Index />
        </PageLayout>
      ),
    },
    {
      // Auth — guest-only (redirects logged-in users to home)
      path: "/auth",
      element: (
        <GuestOnlyRoute>
          <PageLayout>
            <Auth />
          </PageLayout>
        </GuestOnlyRoute>
      ),
    },
    {
      // Speak — protected: requires authentication because it calls /api/glove/speak
      path: "/speak",
      element: (
        <ProtectedRoute>
          <PageLayout>
            <Speak />
          </PageLayout>
        </ProtectedRoute>
      ),
    },
    {
      // Videos — public: anyone can browse the educational library
      path: "/videos",
      element: (
        <PageLayout>
          <Videos />
        </PageLayout>
      ),
    },
    {
      // Profile — protected: shows personal usage statistics
      path: "/profile",
      element: (
        <ProtectedRoute>
          <PageLayout>
            <Profile />
          </PageLayout>
        </ProtectedRoute>
      ),
    },
    {
      // Chat — protected: real-time messaging requires auth
      path: "/chat",
      element: (
        <ProtectedRoute>
          <PageLayout>
            <Chat />
          </PageLayout>
        </ProtectedRoute>
      ),
    },
    {
      // Catch-all 404
      path: "*",
      element: <NotFound />,
    },
  ],
  // Opt-in to React Router v7 behaviour early to silence the console warning.
  // The cast is needed because @types/react-router-dom v6 doesn't expose this
  // flag in its TypeScript definitions yet.
  { future: { v7_startTransition: true } } as any
);

// ─────────────────────────────────────────────────────────────────────────────
// Root app component
// ─────────────────────────────────────────────────────────────────────────────
const App = () => {
  const theme = useTheme((state) => state.theme);

  useEffect(() => {
    // Sync theme class to document root so Tailwind dark/light variants work
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
