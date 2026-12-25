import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account/account-form";
import { MiniCube } from "@/components/cube";
import { LinkText } from "@/components/link-text";
import { getText, pageTitle } from "@/i18n/server";
import { returnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

export const generateMetadata = pageTitle((m) => m.account.signIn);

export default async function SignInPage({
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
        <h1>{text.signIn}</h1>
        <p>{text.signInText}</p>
        <AccountForm mode="sign-in" returnTo={returnTo} />
        <p>
          <LinkText
            text={text.noAccount}
            href={`/daftar?kembali=${encodeURIComponent(returnTo)}`}
          />
        </p>
        <p>
          <LinkText text={text.justFill} href="/isi-warna" />
        </p>
      </div>
      <div className="stage" aria-hidden>
        <MiniCube
          algorithm="F L F U' R U F2 L2 U' L' B D' B' L2 U"
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
