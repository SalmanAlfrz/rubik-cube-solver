import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account/account-form";
import { MiniCube } from "@/components/cube";
import { LinkText } from "@/components/link-text";
import { getText, pageTitle } from "@/i18n/server";
import { returnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

export const generateMetadata = pageTitle((m) => m.account.signUp);

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ kembali?: string }>;
}) {
  const returnTo = returnPath((await searchParams).kembali);
  if (await getSession()) redirect(returnTo);
  const text = (await getText()).m.account;
  return (
    <div className="wrap door">
      <div>
        <h1>{text.signUp}</h1>
        <p>{text.signUpText}</p>
        <AccountForm mode="sign-up" returnTo={returnTo} />
        <p>
          <LinkText
            text={text.haveAccount}
            href={`/masuk?kembali=${encodeURIComponent(returnTo)}`}
          />
        </p>
      </div>
      <div className="stage" aria-hidden>
        <MiniCube algorithm="U D' R L' F B' U D'" className="h-full w-full" />
      </div>
    </div>
  );
}
