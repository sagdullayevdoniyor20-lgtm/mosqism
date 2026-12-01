import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // Testda baza — xotiradagi PGlite (har bir test fayli uchun alohida, migratsiya + demo seed)
      { find: /^@\/db$/, replacement: r("./test/db.ts") },
      { find: /^@\//, replacement: r("./src/") },
      { find: /^server-only$/, replacement: r("./test/empty.ts") },
    ],
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/setup.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: { SESSION_SECRET: "test-secret-test-secret-test-secret-1234" },
  },
});
