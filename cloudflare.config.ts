import { bindings, defineConfig, defineWorker, triggers } from "cf/config";

export default defineConfig(({ mode }) => {
  if(
    process.env.WORKERS_CI === "1"
    && !process.env.D1_DATABASE_ID
  ) {
    throw new Error("Missing D1_DATABASE_ID.");
  }
  
  return {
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
        DB: bindings.d1({
          name: (
            mode === "development"
            ? "nocp-space-db"
            : undefined
          ),
          id: (
            mode === "development"
            ? "00000000-0000-4000-8000-000000000001"
            : process.env.D1_DATABASE_ID
          ),
        }),
        GITHUB_CLIENT_ID: bindings.secret(),
        GITHUB_CLIENT_SECRET: bindings.secret(),
        COMMENT_SESSION_SECRET: bindings.secret(),
        COMMENT_ADMIN_ID: bindings.secret(),
        GMAIL_USER: bindings.secret(),
        GMAIL_APP_PASSWORD: bindings.secret(),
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
  };
});
