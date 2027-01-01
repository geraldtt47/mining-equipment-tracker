/// <reference types="vitest/config" />

import path from "path"

import tailwindcss from "@tailwindcss/vite"

import react from "@vitejs/plugin-react"

import { defineConfig } from "vite"

import { VitePWA } from "vite-plugin-pwa"

const enablePwaDev = process.env.VITE_PWA_DEV === "true"

// https://vite.dev/config/

export default defineConfig({
  plugins: [
    react(),

    tailwindcss(),

    VitePWA({
      registerType: "autoUpdate",

      includeAssets: [
        "favicon.png",

        "apple-touch-icon.png",

        "logo-email.png",

        "images/login-background.jpg",
      ],

      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,woff2,wasm}"],

        navigateFallback: "/index.html",

        navigateFallbackDenylist: [/^\/api\//, /^\/manifest\.webmanifest$/],

        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,

        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,

            handler: "CacheFirst",

            options: {
              cacheName: "google-fonts",

              expiration: {
                maxEntries: 20,

                maxAgeSeconds: 365 * 24 * 60 * 60,
              },
            },
          },

          {
            urlPattern: ({ url }) => url.pathname.startsWith("/images/"),

            handler: "CacheFirst",

            options: {
              cacheName: "static-images",

              expiration: { maxEntries: 50 },
            },
          },
        ],
      },

      devOptions: {
        enabled: enablePwaDev,
      },

      manifest: {
        id: "/",

        scope: "/",

        name: "ConMon",

        short_name: "ConMon",

        description: "Flotation plant condition monitoring",

        theme_color: "#0d9488",

        background_color: "#ffffff",

        display: "standalone",

        orientation: "any",

        start_url: "/",

        icons: [
          {
            src: "icon-192.png",

            sizes: "192x192",

            type: "image/png",
          },

          {
            src: "icon-512.png",

            sizes: "512x512",

            type: "image/png",
          },

          {
            src: "icon-192-maskable.png",

            sizes: "192x192",

            type: "image/png",

            purpose: "maskable",
          },

          {
            src: "icon-512-maskable.png",

            sizes: "512x512",

            type: "image/png",

            purpose: "maskable",
          },
        ],
      },
    }),
  ],

  resolve: {
    alias: [
      {
        // Package export maps this to src/styles/globals.css. Without this

        // entry, the @repo/ui src alias resolves it to src/globals.css.

        find: "@repo/ui/globals.css",

        replacement: path.resolve(
          __dirname,

          "../../packages/ui/src/styles/globals.css"
        ),
      },

      { find: "@", replacement: path.resolve(__dirname, "./src") },

      {
        find: "@repo/ui",

        replacement: path.resolve(__dirname, "../../packages/ui/src"),
      },
    ],
  },

  server: {
    port: 5173,

    strictPort: true,

    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",

      "Cross-Origin-Embedder-Policy": "credentialless",
    },

    proxy: {
      "/api": "http://localhost:3000",

      // Same-origin proxy so the PWA can reach PowerSync without cross-origin WebSocket issues.
      "/powersync": {
        target: "http://localhost:8080",
        changeOrigin: true,
        ws: true,
        rewrite: (requestPath) =>
          requestPath.replace(/^\/powersync/, "") || "/",
      },
    },
  },

  optimizeDeps: {
    exclude: ["@journeyapps/wa-sqlite", "@powersync/web"],
  },

  test: {
    environment: "jsdom",

    setupFiles: ["./test/setup.ts"],

    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],

    coverage: {
      provider: "v8",

      reporter: ["text", "lcov"],

      reportsDirectory: "./coverage",
    },
  },
})
