import { defineConfig } from "vitest/config";

// The CHECK/UNIQUE/foreign-key suite rebuilds the whole schema synchronously; on the slow-disk
// self-hosted release runner it exceeds vitest's default 5 s budget while staying well under a
// minute on every other host.
export default defineConfig({
  test: {
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
