"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { authClient } from "@/lib/auth-client";

const MIN_PASSWORD = 8;

const MAX_PASSWORD = 128;

/** The text for each answer of the sign-in service that people can act on. */
const REASONS = {
  INVALID_EMAIL_OR_PASSWORD: "wrong",
  INVALID_EMAIL: "badEmail",
  USER_ALREADY_EXISTS: "exists",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "exists",
  PASSWORD_TOO_SHORT: "short",
  PASSWORD_TOO_LONG: "long",
} as const;
type Reason =
  (typeof REASONS)[keyof typeof REASONS] | "incomplete" | "tooMany" | "offline";

type Problem = { reason: Reason; fields: string[] };

function check(form: HTMLFormElement, creating: boolean): Problem | null {
  const inputs = [...form.elements].filter(
    (el): el is HTMLInputElement => el instanceof HTMLInputElement,
  );
  const empty = inputs.filter((input) => !input.value.trim());
  if (empty.length)
    return {
      reason: "incomplete",
      fields: empty.map((input) => input.name),
    };
  const email = inputs.find((input) => input.name === "email");
  if (email && !email.validity.valid)
    return { reason: "badEmail", fields: ["email"] };
  const password = inputs.find((input) => input.name === "password");
  if (creating && password && password.value.length < MIN_PASSWORD)
    return { reason: "short", fields: ["password"] };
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
  const { m } = useText();
  const text = m.account;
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
          reason:
            error.status === 429
              ? "tooMany"
              : (REASONS[error.code as keyof typeof REASONS] ?? "offline"),
          fields: [],
        });
        return;
      }
      router.replace(returnTo);
      router.refresh();
    } catch {
      setPending(false);
      setProblem({ reason: "offline", fields: [] });
    }
  }

  const invalid = (name: string) => problem?.fields.includes(name) || undefined;
  return (
    // POST keeps the password out of the address if JavaScript has not loaded.
    <form method="post" noValidate onSubmit={submit}>
      {creating && (
        <label className="field">
          {text.name}
          <input
            name="name"
            autoComplete="name"
            maxLength={100}
            aria-invalid={invalid("name")}
          />
        </label>
      )}
      <label className="field">
        {text.email}
        <input
          type="email"
          name="email"
          autoComplete="email"
          aria-invalid={invalid("email")}
        />
      </label>
      <label className="field">
        {text.password}
        <input
          type="password"
          name="password"
          autoComplete={creating ? "new-password" : "current-password"}
          maxLength={MAX_PASSWORD}
          aria-invalid={invalid("password")}
        />
        {creating && (
          <small>{fill(text.passwordHelp, { n: MIN_PASSWORD })}</small>
        )}
      </label>
      {problem && (
        <div className="warning" role="alert">
          <div>
            <strong>
              {problem.reason === "offline"
                ? m.common.offline
                : fill(text[problem.reason], {
                    n: problem.reason === "long" ? MAX_PASSWORD : MIN_PASSWORD,
                  })}
            </strong>
          </div>
        </div>
      )}
      <Button size="lg" type="submit" disabled={pending}>
        {creating
          ? pending
            ? text.creating
            : text.signUp
          : pending
            ? text.checking
            : text.signIn}
      </Button>
    </form>
  );
}
