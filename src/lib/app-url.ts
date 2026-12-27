/**
 * The address the app is opened at. `next dev` moves to the next free port when
 * its own is taken and puts the real one in PORT; without following it, every
 * request that saves or solves something would be refused as coming from another
 * site. Everywhere else the address stays exactly as configured.
 */
export function appUrl(
  configured: string,
  { NODE_ENV, PORT }: { NODE_ENV?: string; PORT?: string },
) {
  const url = new URL(configured);
  if (NODE_ENV === "development" && PORT && url.hostname === "localhost")
    url.port = PORT;
  return url.origin;
}

/**
 * Vercel tells every deployment its address, so nothing has to be configured
 * there. A preview gets an address of its own.
 */
export function vercelUrl(env: Record<string, string | undefined>) {
  const host =
    env.VERCEL_ENV === "production"
      ? env.VERCEL_PROJECT_PRODUCTION_URL
      : env.VERCEL_URL;
  return host ? `https://${host}` : undefined;
}
