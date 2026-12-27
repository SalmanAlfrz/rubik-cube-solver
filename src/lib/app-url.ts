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
