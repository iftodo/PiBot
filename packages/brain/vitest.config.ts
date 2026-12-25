import { defineConfig } from "vitest/config";

// The brain suite spins up a real IPC peer per test and does full provider catalog walks; on the
// slow self-hosted release runner individual cases land just over vitest's 20 s budget (T8 at
// 23.2 s) while passing comfortably everywhere else.
export default defineConfig({
  test: {
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
