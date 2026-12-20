import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import purgecss from "@fullhuman/postcss-purgecss";

/**
 * Enables local `/api/invoice-delivery` and `/api/send-booking-pdf` testing
 * during `npm run dev` without exposing non-VITE_ secrets to the client bundle.
 */
function localVercelApiPlugin() {
  return {
    name: "local-vercel-api-dev-middleware",
    configureServer(server) {
      const envVars = loadEnv("development", process.cwd(), "");
      for (const [key, val] of Object.entries(envVars)) {
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || "").split("?")[0];
        let modulePath = "";
        if (pathname === "/api/invoice-delivery") {
          modulePath = "/api/invoice-delivery.js";
        } else if (pathname === "/api/send-booking-pdf") {
          modulePath = "/api/send-booking-pdf.js";
        } else if (pathname === "/api/guest-reviews") {
          modulePath = "/api/guest-reviews.js";
        } else if (pathname === "/api/enquiries") {
          modulePath = "/api/enquiries.js";
        } else {
          return next();
        }

        try {
          const chunks = [];
          for await (const chunk of req) {
            chunks.push(chunk);
          }
          const rawBody = Buffer.concat(chunks).toString("utf8");
          let parsedBody = {};
          if (rawBody) {
            try {
              parsedBody = JSON.parse(rawBody);
            } catch {
              parsedBody = {};
            }
          }

          let queryObj = {};
          try {
            const parsedUrl = new URL(req.url || "", "http://localhost");
            queryObj = Object.fromEntries(parsedUrl.searchParams.entries());
          } catch {
            queryObj = {};
          }

          const reqShim = {
            method: req.method,
            url: req.url,
            query: queryObj,
            headers: req.headers,
            socket: req.socket,
            body: parsedBody,
          };

          const resShim = {
            statusCode: 200,
            setHeader(k, v) {
              res.setHeader(k, v);
            },
            status(code) {
              this.statusCode = code;
              res.statusCode = code;
              return this;
            },
            json(payload) {
              if (!res.headersSent) {
                res.setHeader("Content-Type", "application/json; charset=utf-8");
              }
              res.end(JSON.stringify(payload));
              return this;
            },
            end(payload) {
              res.end(payload);
              return this;
            },
          };

          const mod = await server.ssrLoadModule(modulePath);
          await mod.default(reqShim, resShim);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify({ error: err?.message || "Local API middleware error" }));
        }
      });
    },
  };
}

const ROOT_POSIX = process.cwd().replace(/\\/g, "/");

export default defineConfig(({ command }) => ({
  plugins: [react(), localVercelApiPlugin()],
  css:
    command === "build"
      ? {
          postcss: {
            plugins: [
              purgecss({
                content: [
                  `${ROOT_POSIX}/index.html`,
                  `${ROOT_POSIX}/src/**/*.jsx`,
                  `${ROOT_POSIX}/src/**/*.js`,
                ],
                defaultExtractor: (content) => content.match(/[A-Za-z0-9_-]+/g) || [],
                safelist: {
                  standard: [
                    "show",
                    "active",
                    "scrolled",
                    "selected",
                    "featured",
                    "collapse",
                    "collapsing",
                    "mobile-drawer",
                    "visually-hidden",
                    "is-invalid",
                    "fade",
                  ],
                  deep: [
                    /^bg-warning-subtle$/,
                    /^text-warning-emphasis$/,
                    /^border-warning-subtle$/,
                    /^bg-success-subtle$/,
                    /^text-success-emphasis$/,
                    /^border-success-subtle$/,
                    /^bg-primary-subtle$/,
                    /^text-primary-emphasis$/,
                    /^border-primary-subtle$/,
                    /^bg-secondary-subtle$/,
                    /^text-secondary-emphasis$/,
                    /^border-secondary-subtle$/,
                    /^bg-danger-subtle$/,
                    /^border-danger-subtle$/,
                    /^col-/,
                    /^navbar/,
                    /^modal/,
                    /^placeholder/,
                  ],
                },
              }),
            ],
          },
        }
      : undefined,
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          "ui-icons": ["lucide-react"],
          supabase: ["@supabase/supabase-js"],
        },
      },
    },
  },
}));
