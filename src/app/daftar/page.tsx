import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account/account-form";
import { MiniCube } from "@/components/cube";
import { returnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Buat akun" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ kembali?: string }>;
}) {
  const returnTo = returnPath((await searchParams).kembali);
  if (await getSession()) redirect(returnTo);
  return (
    <div className="wrap door">
      <div>
        <h1>Buat akun</h1>
        <p className="mt-3">
          Solver, materi, dan pola tetap bisa dipakai tanpa akun. Akun hanya
          untuk menyimpan.
        </p>
        <AccountForm mode="sign-up" returnTo={returnTo} />
        <p className="mt-[22px]">
          Sudah punya akun?{" "}
          <Link href={`/masuk?kembali=${encodeURIComponent(returnTo)}`}>
            Masuk
          </Link>
        </p>
      </div>
      <div className="stage" aria-hidden>
        <MiniCube algorithm="U D' R L' F B' U D'" className="h-full w-full" />
      </div>
    </div>
  );
}
