/**
 * Where to go after signing in. Only paths inside this app are accepted, so a
 * crafted link can never send someone to another site.
 */
export function returnPath(value: unknown): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value)) return "/";
  const base = "http://app.invalid";
  try {
    const url = new URL(value, base);
    return url.origin === base ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}
