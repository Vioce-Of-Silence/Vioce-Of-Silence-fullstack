import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env from monorepo root (../../.env) as well as local
  const env = loadEnv(mode, path.resolve(__dirname, "../.."), "");

  // Only load lovable-tagger in development — it's a Lovable.dev platform tool
  // and should never run in CI / production builds.
  const devPlugins = [];
  if (mode === "development") {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { componentTagger } = require("lovable-tagger");
      devPlugins.push(componentTagger());
    } catch {
      // lovable-tagger is optional — ignore if not installed
    }
  }

  return {
    server: {
      // 0.0.0.0 makes the dev server reachable on the local network
      // (e.g. from a phone or a Docker container), unlike "::" which is
      // IPv6-only and can silently fail on some Windows setups.
      host: "0.0.0.0",
      port: 8080,
      strictPort: true,

      // Proxy API calls to the backend during development so the browser
      // does not hit CORS issues when VITE_API_URL is not set.
      proxy: {
        "/api": {
          target: env.VITE_API_URL
            ? env.VITE_API_URL.replace("/api", "")
            : "http://localhost:3000",
          changeOrigin: true,
          secure: false,
        },
      },
    },

    plugins: [react(), ...devPlugins],

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    build: {
      // Generate source maps for production debugging (can be disabled for
      // smaller bundles if not needed).
      sourcemap: false,
      // Raise the chunk-size warning threshold slightly — Three.js is large
      // by nature and we don't want noisy build output.
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          // Split large dependencies into separate chunks so the browser can
          // cache them independently of application code.
          manualChunks: {
            "vendor-react": ["react", "react-dom", "react-router-dom"],
            "vendor-three": ["three", "@react-three/fiber", "@react-three/drei"],
            "vendor-ui": [
              "framer-motion",
              "lucide-react",
              "sonner",
              "zustand",
            ],
            "vendor-query": ["@tanstack/react-query"],
          },
        },
      },
    },

    // Optimise pre-bundling — tell Vite to include heavyweight deps so the
    // browser does not have to re-request them on every hot-reload.
    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-router-dom",
        "framer-motion",
        "zustand",
        "sonner",
        "@tanstack/react-query",
      ],
    },
  };
});
