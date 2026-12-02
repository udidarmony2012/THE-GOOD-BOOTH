import { defineConfig } from "@playwright/test";

const port = Number(process.env.BOOTH_TEST_PORT ?? 3177);
const production = process.env.BOOTH_TEST_PRODUCTION === "1";
const fixturePort = Number(process.env.BOOTH_FIXTURE_PORT ?? 3229);
const fixtureAI = process.env.BOOTH_TEST_AI === "1" && !production;
const fixtureDB = process.env.BOOTH_TEST_DB === "1" && !production;
const dbPort = 3231;
const bridge = (fixtureDB || process.env.BOOTH_TEST_BRIDGE === "1") && !production;
const bridgePort = 3287;
const bridgeSecret = "booth-test-bridge-authorization-secret";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel: process.env.BOOTH_CHROME_CHANNEL || undefined,
    launchOptions: { args: ["--use-fake-device-for-media-stream"] },
    viewport: { width: 1920, height: 1080 },
    reducedMotion: "reduce",
  },
  webServer: [
    ...(fixtureAI ? [{
      command: "node tests/openai-fixture.mjs",
      url: `http://127.0.0.1:${fixturePort}/status`,
      env: { BOOTH_FIXTURE_PORT: String(fixturePort) },
    }] : []),
    ...(fixtureDB ? [{
      command: "node tests/supabase-fixture.mjs",
      url: `http://127.0.0.1:${dbPort}/status`,
      env: { BOOTH_DB_FIXTURE_PORT: String(dbPort) },
    }] : []),
    ...(bridge ? [{
      command: "node scripts/hardware-bridge.mjs",
      port: bridgePort,
      env: { HARDWARE_BRIDGE_SIMULATE: "true", HARDWARE_BRIDGE_SECRET: bridgeSecret, HARDWARE_BRIDGE_PORT: String(bridgePort) },
    }] : []),
    {
      command: `npm run ${production ? "start" : "dev"} -- --hostname 127.0.0.1 --port ${port}`,
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: !!process.env.BOOTH_TEST_PORT,
      timeout: 60_000,
      env: {
        BOOTH_PHONE_DIR: ".booth/test-no-phone",
        BOOTH_LOCAL_VOICE: "false",
        BOOTH_TEST_BUILD: production ? "0" : "1",
        OPENAI_API_KEY: fixtureAI ? "booth-test-key" : "",
        AI_ENABLED: String(fixtureAI),
        BOOTH_TEST_OPENAI_URL: fixtureAI ? `http://127.0.0.1:${fixturePort}/v1` : "",
        MONTHLY_AI_BUDGET_USD: "500",
        DAILY_AI_REQUEST_LIMIT: "10000",
        NEXT_PUBLIC_SUPABASE_URL: fixtureDB ? `http://127.0.0.1:${dbPort}` : "",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: fixtureDB ? "fixture-anon-key" : "",
        SUPABASE_SERVICE_ROLE_KEY: fixtureDB ? "fixture-service-key" : "",
        ENABLE_REAL_STUDENT_AUTH: String(fixtureDB),
        ENABLE_STUDENT_MEMORY: String(fixtureDB),
        NFC_CARD_PEPPER: fixtureDB ? "booth-fixture-card-fingerprint-secret" : "",
        HARDWARE_BRIDGE_URL: bridge ? `http://127.0.0.1:${bridgePort}` : "",
        HARDWARE_BRIDGE_SECRET: bridge ? bridgeSecret : "",
        BOOTH_ORIGIN: `http://127.0.0.1:${port}`,
        SESSION_TIMEOUT_SECONDS: "180",
      },
    },
  ],
});
