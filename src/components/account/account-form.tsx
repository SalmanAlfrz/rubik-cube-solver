"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const MIN_PASSWORD = 8;

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau kata sandinya tidak cocok.",
  INVALID_EMAIL: "Alamat emailnya belum benar. Periksa lagi ejaannya.",
  USER_ALREADY_EXISTS: "Email ini sudah punya akun. Masuk saja.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Email ini sudah punya akun. Masuk saja, atau pakai email lain.",
  PASSWORD_TOO_SHORT: `Kata sandi minimal ${MIN_PASSWORD} karakter.`,
  PASSWORD_TOO_LONG: "Kata sandi paling panjang 128 karakter.",
};
const FALLBACK =
  "Server belum bisa dihubungi. Periksa koneksimu, lalu coba lagi.";

type Problem = { message: string; fields: string[] };

function check(form: HTMLFormElement, creating: boolean): Problem | null {
  const inputs = [...form.elements].filter(
    (el): el is HTMLInputElement => el instanceof HTMLInputElement,
  );
  const empty = inputs.filter((input) => !input.value.trim());
  if (empty.length)
    return {
      message: "Masih ada isian yang kosong.",
      fields: empty.map((input) => input.name),
    };
  const email = inputs.find((input) => input.name === "email");
  if (email && !email.validity.valid)
    return { message: MESSAGES.INVALID_EMAIL, fields: ["email"] };
  const password = inputs.find((input) => input.name === "password");
  if (creating && password && password.value.length < MIN_PASSWORD)
    return {
      message: `Kata sandi baru ${password.value.length} karakter, minimal ${MIN_PASSWORD}.`,
      fields: ["password"],
    };
  return null;
}

export function AccountForm({
  mode,
  returnTo,
}: {
  mode: "sign-in" | "sign-up";
  returnTo: string;
}) {
  const creating = mode === "sign-up";
  const router = useRouter();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const found = check(form, creating);
    setProblem(found);
    if (found) {
      form
        .querySelector<HTMLInputElement>(`[name=${found.fields[0]}]`)
        ?.focus();
      return;
    }
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    setPending(true);
    try {
      const { error } = creating
        ? await authClient.signUp.email({
            name: String(data.get("name")).trim(),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });
      if (error) {
        setPending(false);
        setProblem({
          message:
            error.status === 429
              ? "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi."
              : (MESSAGES[error.code ?? ""] ?? FALLBACK),
          fields: [],
        });
        return;
      }
      router.replace(returnTo);
      router.refresh();
    } catch {
      setPending(false);
      setProblem({ message: FALLBACK, fields: [] });
    }
  }

  const invalid = (name: string) => problem?.fields.includes(name) || undefined;
  return (
    // POST keeps the password out of the address if JavaScript has not loaded.
    <form method="post" noValidate onSubmit={submit}>
      {creating && (
        <label className="field">
          Nama
          <input
            name="name"
            autoComplete="name"
            maxLength={100}
            aria-invalid={invalid("name")}
          />
        </label>
      )}
      <label className="field">
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          aria-invalid={invalid("email")}
        />
      </label>
      <label className="field">
        Kata sandi
        <input
          type="password"
          name="password"
          autoComplete={creating ? "new-password" : "current-password"}
          maxLength={128}
          aria-invalid={invalid("password")}
        />
        {creating && <small>Minimal {MIN_PASSWORD} karakter</small>}
      </label>
      {problem && (
        <div className="warning" role="alert">
          <div>
            <strong>{problem.message}</strong>
          </div>
        </div>
      )}
      <Button size="lg" type="submit" disabled={pending}>
        {creating
          ? pending
            ? "Membuat akun…"
            : "Buat akun"
          : pending
            ? "Memeriksa…"
            : "Masuk"}
      </Button>
    </form>
  );
}
