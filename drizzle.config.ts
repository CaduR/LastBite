import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { databaseUrlSchema, parseEnv } from "./src/lib/env-schema";

loadEnvConfig(process.cwd());
const value = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
const databaseUrl = value ? new URL(parseEnv("DATABASE_URL", value, databaseUrlSchema)) : undefined;

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  // SQL generation needs no connection; migration commands require a configured URL.
  ...(databaseUrl
    ? {
        dbCredentials: {
          host: databaseUrl.hostname,
          port: databaseUrl.port ? Number(databaseUrl.port) : 5432,
          user: decodeURIComponent(databaseUrl.username),
          password: decodeURIComponent(databaseUrl.password),
          database: databaseUrl.pathname.slice(1),
          ssl: {
            ca: process.env.DATABASE_SSL_CA_BASE64
              ? Buffer.from(process.env.DATABASE_SSL_CA_BASE64, "base64").toString("utf8")
              : readFileSync(join(process.cwd(), "certs", "supabase-prod-ca-2021.crt"), "utf8"),
            rejectUnauthorized: true,
          },
        },
      }
    : {}),
});
