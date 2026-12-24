import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="wrap">
      <div className="empty mt-8">
        <h1>Halaman tidak ditemukan</h1>
        <p>Alamatnya mungkin salah ketik, atau isinya sudah dihapus.</p>
        <Button asChild>
          <Link href="/">Ke beranda</Link>
        </Button>
      </div>
    </div>
  );
}
