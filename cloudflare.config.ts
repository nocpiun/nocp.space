import { bindings, defineConfig, defineWorker, triggers } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: defineWorker({
    name: "nocp-space",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-08-16",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      notFoundHandling: "none",
    },
    env: {
      ASSETS: bindings.assets(),
      GITALK_CLIENT_SECRET: bindings.secret(),
      GITALK_SESSION_SECRET: bindings.secret(),
      DB: bindings.d1({
        name: "nocp-space-comments",
        // cf d1 migrations requires a UUID even for local databases.
        id: mode === "development" ? "00000000-0000-4000-8000-000000000001" : undefined,
      }),
      GITHUB_CLIENT_ID: bindings.secret(),
      GITHUB_CLIENT_SECRET: bindings.secret(),
      COMMENT_SESSION_SECRET: bindings.secret(),
      COMMENT_ADMIN_ID: bindings.secret(),
      READ_LIMIT: bindings.rateLimit({ namespace: "1001", simple: { limit: 120, period: 60 } }),
      WRITE_LIMIT: bindings.rateLimit({ namespace: "1002", simple: { limit: 30, period: 60 } }),
      ACTION_LIMIT: bindings.rateLimit({ namespace: "1003", simple: { limit: 10, period: 60 } }),
      COMMENT_LIMIT: bindings.rateLimit({ namespace: "1004", simple: { limit: 5, period: 60 } }),
      COMMENT_BURST: bindings.rateLimit({ namespace: "1005", simple: { limit: 2, period: 10 } }),
    },
    triggers: [
      triggers.fetch({
        pattern: "nocp.space/*",
        zone: "nocpiun.net",
      }),
    ],
    workersDev: false,
    previewUrls: false,
    observability: {
      logs: {
        enabled: true,
      },
    },
  }),
}));
