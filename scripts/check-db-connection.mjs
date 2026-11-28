import { Client } from "pg";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) {
  console.error("DATABASE_URL_UNPOOLED ausente.");
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: {
    ca: process.env.DATABASE_SSL_CA_BASE64
      ? Buffer.from(process.env.DATABASE_SSL_CA_BASE64, "base64").toString("utf8")
      : readFileSync(join(process.cwd(), "certs", "supabase-prod-ca-2021.crt"), "utf8"),
    rejectUnauthorized: true,
  },
  connectionTimeoutMillis: 10_000,
});

try {
  await client.connect();
  const result = await client.query("select current_database() as database, current_user as user");
  console.log(`Conexão PostgreSQL OK: banco ${result.rows[0].database}, usuário ${result.rows[0].user}.`);
} catch (error) {
  const message = String(error?.message ?? error).replace(/postgres(?:ql)?:\/\/[^\s'"<>]+/gi, "postgresql://[REDACTED]");
  console.error(`Falha na conexão PostgreSQL (${error?.code ?? error?.name ?? "erro"}): ${message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
