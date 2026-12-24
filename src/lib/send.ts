export type Sent<T> =
  { ok: true; data: T } | { ok: false; code: string; message: string };

const OFFLINE =
  "Server tidak bisa dihubungi. Periksa koneksimu, lalu coba lagi.";

/** Calls one of the app's own JSON endpoints from the browser. */
export async function sendJson<T = unknown>(
  url: string,
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<Sent<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 204) return { ok: true, data: undefined as T };
    const json = await response.json();
    if (response.ok) return { ok: true, data: json.data as T };
    const issue = json.error?.details?.[0]?.message;
    return {
      ok: false,
      code: json.error?.code ?? "UNKNOWN",
      message: issue ?? json.error?.message ?? OFFLINE,
    };
  } catch {
    return { ok: false, code: "OFFLINE", message: OFFLINE };
  }
}
