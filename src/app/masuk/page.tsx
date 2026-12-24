import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account/account-form";
import { MiniCube } from "@/components/cube";
import { returnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Masuk" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ kembali?: string }>;
}) {
  const returnTo = returnPath((await searchParams).kembali);
  if (await getSession()) redirect(returnTo);
  return (
    <div className="wrap door">
      <div>
        <h1>Masuk</h1>
        <p className="mt-3">
          Akun menyimpan riwayat solusi, waktu, dan kemajuan belajarmu.
        </p>
        <AccountForm mode="sign-in" returnTo={returnTo} />
        <p className="mt-[22px]">
          Belum punya akun?{" "}
          <Link href={`/daftar?kembali=${encodeURIComponent(returnTo)}`}>
            Buat akun
          </Link>
        </p>
        <p className="mt-1.5">
          Atau langsung <Link href="/isi-warna">isi warna kubus</Link> tanpa
          akun.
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
