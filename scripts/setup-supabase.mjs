#!/usr/bin/env node
/**
 * Crea (o reutiliza) el proyecto de Supabase de Konda, aplica
 * supabase/hosted-setup.sql, actualiza .env.local y configura Auth.
 *
 * Uso:
 *   node scripts/setup-supabase.mjs
 *
 * Configuración: ~/.config/konda/supabase-setup.env
 * (o la ruta indicada en KONDA_SUPABASE_CONFIG). Copia la plantilla de
 * scripts/supabase-setup.env.example y pon ahí los valores. También puede
 * guardarse el token en ~/.config/konda/supabase-access-token.
 *
 * No imprime tokens, contraseñas ni secretos.
 */
import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import crypto from "node:crypto";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://api.supabase.com";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOME_CONFIG_DIR = path.join(os.homedir(), ".config", "konda");
const DEFAULT_CONFIG = path.join(HOME_CONFIG_DIR, "supabase-setup.env");
const TOKEN_FILE = path.join(HOME_CONFIG_DIR, "supabase-access-token");
const DB_PASSWORD_FILE = path.join(HOME_CONFIG_DIR, "supabase-db-password");

const ALLOWED_KEYS = [
  "SUPABASE_ACCESS_TOKEN",
  "SUPABASE_ORG_SLUG",
  "SUPABASE_ORG_NAME",
  "SUPABASE_PROJECT_NAME",
  "SUPABASE_PROJECT_REF",
  "SUPABASE_REGION",
  "SUPABASE_DB_PASSWORD",
  "SUPABASE_SITE_URL",
  "SUPABASE_PRODUCTION_URL",
  "SUPABASE_REDIRECT_URLS",
  "SUPABASE_SKIP_SCHEMA",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_ADMIN_EMAIL",
  "SMTP_SENDER_NAME",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (...args) => console.log(...args);

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function parseEnvFile(text) {
  const out = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

async function loadConfig() {
  const configPath =
    process.env.KONDA_SUPABASE_CONFIG || DEFAULT_CONFIG;
  const fromFile = existsSync(configPath)
    ? parseEnvFile(await readFile(configPath, "utf8"))
    : {};

  const config = {};
  for (const key of ALLOWED_KEYS) {
    const fromProcess = process.env[key];
    if (fromProcess !== undefined && fromProcess !== "") config[key] = fromProcess;
    else if (fromFile[key] !== undefined) config[key] = fromFile[key];
  }

  if (!config.SUPABASE_ACCESS_TOKEN && existsSync(TOKEN_FILE)) {
    config.SUPABASE_ACCESS_TOKEN = (
      await readFile(TOKEN_FILE, "utf8")
    ).trim();
  }

  config.__configPath = configPath;
  return config;
}

function makeClient(token) {
  return async function api(pathname, options = {}) {
    const res = await fetch(`${API}${pathname}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
    });
    const text = await res.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    if (!res.ok) {
      const detail =
        typeof data === "string" ? data.slice(0, 800) : JSON.stringify(data);
      const error = new Error(
        `Management API ${options.method ?? "GET"} ${pathname} respondió ${res.status}: ${detail}`,
      );
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  };
}

function generatePassword() {
  return `Konda-${crypto.randomBytes(24).toString("base64url")}-9!`;
}

async function saveSecret(file, value) {
  await mkdir(HOME_CONFIG_DIR, { recursive: true });
  await writeFile(file, `${value}\n`, { mode: 0o600 });
  await chmod(file, 0o600);
}

function setEnvLine(text, key, value) {
  const lines = text.split(/\r?\n/);
  const prefix = `${key}=`;
  let found = false;
  const next = lines.map((line) => {
    if (line.startsWith(prefix)) {
      found = true;
      return `${key}=${value}`;
    }
    return line;
  });
  if (!found) {
    if (next.length && next[next.length - 1] === "") next.pop();
    next.push(`${key}=${value}`, "");
  }
  return next.join("\n");
}

function extractFirstValue(value) {
  if (Array.isArray(value)) {
    return value.length ? extractFirstValue(value[0]) : undefined;
  }
  if (value && typeof value === "object") {
    if ("rows" in value) return extractFirstValue(value.rows);
    if ("result" in value) return extractFirstValue(value.result);
    if ("data" in value) return extractFirstValue(value.data);
    const keys = Object.keys(value);
    if (keys.length) return value[keys[0]];
  }
  return value;
}

function isTruthy(value) {
  return (
    value === true ||
    value === 1 ||
    value === "1" ||
    value === "t" ||
    value === "true"
  );
}

async function resolveOrgSlug(api, config) {
  if (config.SUPABASE_ORG_SLUG) return config.SUPABASE_ORG_SLUG;

  const orgs = await api("/v1/organizations");
  if (!Array.isArray(orgs)) fail("No se pudo listar las organizaciones.");
  if (orgs.length === 1) return orgs[0].slug;
  if (orgs.length === 0) {
    const created = await api("/v1/organizations", {
      method: "POST",
      body: JSON.stringify({ name: config.SUPABASE_ORG_NAME || "Konda" }),
    });
    log(`Organización creada: ${created.name} (${created.slug})`);
    return created.slug;
  }
  const list = orgs.map((org) => `${org.name} (${org.slug})`).join(", ");
  fail(
    `Hay varias organizaciones en la cuenta: ${list}. Define SUPABASE_ORG_SLUG en ${config.__configPath} con la que quieras usar.`,
  );
}

async function waitForProjectReady(api, ref) {
  const deadline = Date.now() + 8 * 60 * 1000;
  let lastLog = "";

  while (Date.now() < deadline) {
    const project = await api(`/v1/projects/${ref}`);
    let note = `project=${project.status}`;

    if (project.status === "INIT_FAILED" || project.status === "REMOVED") {
      fail(`El proyecto quedó en estado ${project.status}.`);
    }

    if (project.status === "ACTIVE_HEALTHY") {
      try {
        const health = await api(
          `/v1/projects/${ref}/health?services=auth,db,rest,storage`,
        );
        if (Array.isArray(health) && health.length > 0) {
          const pending = health.filter(
            (service) => service.status !== "ACTIVE_HEALTHY",
          );
          if (pending.length === 0) return project;
          note = `servicios pendientes: ${pending
            .map((service) => `${service.name}=${service.status}`)
            .join(", ")}`;
        } else {
          return project;
        }
      } catch {
        note = `${project.status}; esperando /health`;
      }
    }

    if (note !== lastLog) {
      log(`Esperando al proyecto: ${note}`);
      lastLog = note;
    }
    await sleep(5000);
  }

  fail("El proyecto tardó más de 8 minutos en estar listo.");
}

async function ensureProject(api, config) {
  if (config.SUPABASE_PROJECT_REF) {
    log(`Usando proyecto indicado: ${config.SUPABASE_PROJECT_REF}`);
    return config.SUPABASE_PROJECT_REF;
  }

  const orgSlug = await resolveOrgSlug(api, config);
  const projectName = config.SUPABASE_PROJECT_NAME || "konda";
  const projects = await api("/v1/projects");
  const normalizeName = (value) =>
    (value ?? "").trim().toLowerCase().replace(/[.\s]+$/g, "");
  const existing = Array.isArray(projects)
    ? projects.find(
        (project) =>
          normalizeName(project.name) === normalizeName(projectName) &&
          project.organization_slug === orgSlug &&
          project.status !== "REMOVED",
      )
    : null;

  if (existing) {
    log(`Reutilizando proyecto existente: ${existing.name} (${existing.ref})`);
    return existing.ref;
  }

  let dbPassword = config.SUPABASE_DB_PASSWORD;
  if (!dbPassword) {
    dbPassword = generatePassword();
    await saveSecret(DB_PASSWORD_FILE, dbPassword);
    log(`Contraseña de base de datos guardada en ${DB_PASSWORD_FILE}`);
  }

  const region = config.SUPABASE_REGION || "eu-central-1";
  log(`Creando proyecto «${projectName}» en ${orgSlug} (${region})...`);
  const created = await api("/v1/projects", {
    method: "POST",
    body: JSON.stringify({
      name: projectName,
      organization_slug: orgSlug,
      db_pass: dbPassword,
      region_selection: { type: "specific", code: region },
    }),
  });
  const ref = created.ref || created.id;
  if (!ref) fail("La API no devolvió la referencia del proyecto creado.");
  log(`Proyecto creado: ${ref}`);
  return ref;
}

async function schemaAlreadyApplied(api, ref) {
  const result = await api(`/v1/projects/${ref}/database/query`, {
    method: "POST",
    body: JSON.stringify({
      query: "select to_regclass('public.recipes') is not null as applied;",
    }),
  });
  return isTruthy(extractFirstValue(result));
}

async function applySchema(api, ref, config) {
  if (config.SUPABASE_SKIP_SCHEMA === "true" || config.SUPABASE_SKIP_SCHEMA === "1") {
    log("Esquema omitido por SUPABASE_SKIP_SCHEMA.");
    return;
  }

  let applied = false;
  try {
    applied = await schemaAlreadyApplied(api, ref);
  } catch (error) {
    log(`No se pudo comprobar el esquema antes de aplicarlo: ${error.message}`);
  }
  if (applied) {
    log("El esquema de Konda ya existe; no se reaplica.");
    return;
  }

  const sqlPath = path.join(ROOT, "supabase", "hosted-setup.sql");
  const sql = await readFile(sqlPath, "utf8");
  log(`Aplicando supabase/hosted-setup.sql (${Math.round(sql.length / 1024)} KB)...`);
  await api(`/v1/projects/${ref}/database/query`, {
    method: "POST",
    body: JSON.stringify({
      query: sql,
      disable_statement_timeout: true,
    }),
  });
  log("Esquema aplicado.");
}

async function getPublishableKey(api, ref) {
  const keys = await api(`/v1/projects/${ref}/api-keys`);
  if (!Array.isArray(keys)) fail("La API no devolvió las claves del proyecto.");
  const candidates = [
    keys.find((key) => key.type === "publishable" && key.api_key),
    keys.find((key) => key.name === "anon" && key.api_key),
    keys.find((key) => key.type === "legacy" && key.api_key),
  ];
  const key = candidates.find(Boolean);
  if (!key?.api_key) {
    fail(
      "No se encontró la clave publishable/anon. Cópiala desde Project Settings → API Keys.",
    );
  }
  return key.api_key;
}

async function updateLocalEnv(ref, key) {
  const envPath = path.join(ROOT, ".env.local");
  let text = existsSync(envPath) ? await readFile(envPath, "utf8") : "";
  text = setEnvLine(text, "NEXT_PUBLIC_SUPABASE_URL", `https://${ref}.supabase.co`);
  text = setEnvLine(text, "NEXT_PUBLIC_SUPABASE_ANON_KEY", key);
  if (/^SUPABASE_SERVICE_ROLE_KEY=/m.test(text)) {
    text = setEnvLine(text, "SUPABASE_SERVICE_ROLE_KEY", "");
  }
  await writeFile(envPath, text, { mode: 0o600 });
  log("Actualizado .env.local con la URL y la clave publishable nuevas.");
}

function buildAuthPayload(config, ref) {
  const siteUrl = config.SUPABASE_SITE_URL || "http://localhost:3001";
  const allowList = new Set([
    "http://localhost:3001/**",
    "http://localhost:3000/**",
  ]);
  if (siteUrl) allowList.add(`${siteUrl.replace(/\/$/, "")}/**`);
  if (config.SUPABASE_PRODUCTION_URL) {
    allowList.add(`${config.SUPABASE_PRODUCTION_URL.replace(/\/$/, "")}/**`);
  }
  for (const extra of (config.SUPABASE_REDIRECT_URLS || "").split(",")) {
    const value = extra.trim();
    if (value) allowList.add(value);
  }

  const payload = {
    site_url: siteUrl,
    uri_allow_list: [...allowList].join(","),
    external_anonymous_users_enabled: true,
    external_email_enabled: true,
    external_email_magic_link_disabled: false,
    mailer_otp_length: 6,
  };

  if (config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET) {
    payload.external_google_enabled = true;
    payload.external_google_client_id = config.GOOGLE_CLIENT_ID;
    payload.external_google_secret = config.GOOGLE_CLIENT_SECRET;
  }

  if (
    config.SMTP_HOST &&
    config.SMTP_PORT &&
    config.SMTP_PASS &&
    config.SMTP_ADMIN_EMAIL
  ) {
    payload.smtp_host = config.SMTP_HOST;
    payload.smtp_port = String(config.SMTP_PORT);
    if (config.SMTP_USER) payload.smtp_user = config.SMTP_USER;
    payload.smtp_pass = config.SMTP_PASS;
    payload.smtp_admin_email = config.SMTP_ADMIN_EMAIL;
    payload.smtp_sender_name = config.SMTP_SENDER_NAME || "Konda";
  }

  return { payload, siteUrl, allowList: [...allowList], ref };
}

async function configureAuth(api, config, ref) {
  const { payload, siteUrl, allowList } = buildAuthPayload(config, ref);
  const hasSmtp = Boolean(
    config.SMTP_HOST &&
      config.SMTP_PORT &&
      config.SMTP_PASS &&
      config.SMTP_ADMIN_EMAIL,
  );
  if (hasSmtp) {
    const templatePath = path.join(
      ROOT,
      "supabase",
      "email-templates",
      "magic-link.html",
    );
    if (existsSync(templatePath)) {
      payload.mailer_templates_magic_link_content = await readFile(
        templatePath,
        "utf8",
      );
    }
    payload.mailer_subjects_magic_link = "Entra en Konda";
  }

  log("Configurando Auth (URLs, email, invitado, proveedores)...");
  await api(`/v1/projects/${ref}/config/auth`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  return { siteUrl, allowList };
}

async function verifyPublicSettings(ref, key) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      const res = await fetch(`https://${ref}.supabase.co/auth/v1/settings`, {
        headers: { apikey: key },
      });
      if (res.ok) return await res.json();
    } catch {
      // La API puede tardar unos segundos en aceptar el host nuevo.
    }
    await sleep(5000);
  }
  return null;
}

async function main() {
  const config = await loadConfig();
  if (!config.SUPABASE_ACCESS_TOKEN) {
    fail(
      `Falta SUPABASE_ACCESS_TOKEN. Créalo en https://supabase.com/dashboard/account/tokens y guárdalo en ${TOKEN_FILE} o en ${config.__configPath} (plantilla: scripts/supabase-setup.env.example).`,
    );
  }

  const api = makeClient(config.SUPABASE_ACCESS_TOKEN);
  const ref = await ensureProject(api, config);
  await waitForProjectReady(api, ref);
  await applySchema(api, ref, config);
  const key = await getPublishableKey(api, ref);
  await updateLocalEnv(ref, key);
  const { siteUrl, allowList } = await configureAuth(api, config, ref);

  const settings = await verifyPublicSettings(ref, key);
  if (settings) {
    const external = settings.external ?? {};
    const google = external.google === true || settings.external_google === true;
    const email = external.email === true || settings.external_email === true;
    const guest =
      external.anonymous_users === true ||
      settings.external_anonymous_users_enabled === true;
    log(
      `Auth pública: google=${google}, email=${email}, invitado=${guest}`,
    );
  } else {
    log("No se pudo leer /auth/v1/settings todavía; revisa el dashboard.");
  }

  log("\nResumen");
  log(`  Proyecto:      ${ref}`);
  log(`  URL:           https://${ref}.supabase.co`);
  log(`  Site URL:      ${siteUrl}`);
  log(`  Redirect URLs: ${allowList.join(", ")}`);
  log(`  .env.local:    actualizado (${path.join(ROOT, ".env.local")})`);
  if (!config.GOOGLE_CLIENT_ID || !config.GOOGLE_CLIENT_SECRET) {
    log(
      `\n  Google sigue desactivado. Añade GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET a ${config.__configPath} y vuelve a ejecutar este script.`,
    );
    log(`  Redirect URI para Google Cloud: https://${ref}.supabase.co/auth/v1/callback`);
  } else {
    log(
      `\n  Google activado. Recuerda que en Google Cloud debe estar autorizada la redirect URI: https://${ref}.supabase.co/auth/v1/callback`,
    );
  }
  if (
    !config.SMTP_HOST ||
    !config.SMTP_PORT ||
    !config.SMTP_PASS ||
    !config.SMTP_ADMIN_EMAIL
  ) {
    log(
      `  SMTP sin configurar: añade SMTP_* a ${config.__configPath} y vuelve a ejecutar el script, o configúralo en el dashboard.`,
    );
  } else {
    log(`  SMTP configurado (${config.SMTP_HOST}:${config.SMTP_PORT}).`);
  }
  log(
    "  Recuerda actualizar NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en Vercel (Production/Preview).",
  );
}

main().catch((error) => {
  console.error(`\nError: ${error.message}`);
  process.exit(1);
});
