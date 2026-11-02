import bcrypt from "bcryptjs";
import type { AdminRole } from "@/lib/session";

/*
 * Env-based admin / usher credentials (Approach A — no DB users).
 *
 * Vercel:
 *   ADMIN_EMAIL + ADMIN_PASSWORD_HASH  — full couple admin
 *   USHER_EMAIL + USHER_PASSWORD_HASH  — door staff (optional)
 *
 * Hash: bcrypt ($2a$ / $2b$). On Vercel paste the raw hash (no quotes, no \$).
 * Locally in .env.local escape $ as \$ inside double quotes.
 */

/**
 * Normalize password hash for local .env escaping vs Vercel raw paste.
 */
export function normalizePasswordHash(raw: string): string {
  let h = raw.trim();
  if (
    (h.startsWith('"') && h.endsWith('"')) ||
    (h.startsWith("'") && h.endsWith("'"))
  ) {
    h = h.slice(1, -1);
  }
  return h.replace(/\\\$/g, "$").trim();
}

type CredentialPair = {
  role: AdminRole;
  emailEnv: string;
  hashEnv: string;
};

const CREDENTIAL_SOURCES: CredentialPair[] = [
  { role: "admin", emailEnv: "ADMIN_EMAIL", hashEnv: "ADMIN_PASSWORD_HASH" },
  { role: "usher", emailEnv: "USHER_EMAIL", hashEnv: "USHER_PASSWORD_HASH" },
];

/**
 * Match email+password against admin then usher env pairs.
 * Always runs bcrypt.compare when a hash is present to reduce timing leaks.
 * Returns null on failure.
 */
export async function authenticateAdminCredentials(
  emailRaw: string,
  password: string
): Promise<{ email: string; role: AdminRole } | null> {
  const email = emailRaw.trim().toLowerCase();
  let matched: { email: string; role: AdminRole } | null = null;

  for (const source of CREDENTIAL_SOURCES) {
    const configuredEmail = process.env[source.emailEnv];
    const hashRaw = process.env[source.hashEnv];
    if (!configuredEmail || !hashRaw) continue;

    const hash = normalizePasswordHash(hashRaw);
    if (!hash.startsWith("$2")) {
      console.error(
        `[admin/login] ${source.hashEnv} does not look like bcrypt (expected $2a$/$2b$). On Vercel paste the raw hash without quotes or \\$.`
      );
      continue;
    }

    const emailMatches = email === configuredEmail.trim().toLowerCase();
    const passwordMatches = await bcrypt.compare(password, hash);
    if (emailMatches && passwordMatches && !matched) {
      matched = { email, role: source.role };
    }
  }

  return matched;
}

/** Paths ushers may open under /admin (proxy + UI). */
export const USHER_ALLOWED_PATHS = new Set([
  "/admin/check-in",
]);

export function isUsherAllowedPath(pathname: string): boolean {
  if (USHER_ALLOWED_PATHS.has(pathname)) return true;
  // Allow trailing-slash variants
  if (pathname.endsWith("/") && USHER_ALLOWED_PATHS.has(pathname.slice(0, -1))) {
    return true;
  }
  return false;
}
