import type { Metadata } from "next";
import Link from "next/link";
import { MiniCube } from "@/components/cube";
import { GuestHistory, HistoryShell } from "@/components/history/history-shell";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { formatDateTime } from "@/lib/format";
import { getSession } from "@/lib/session";
import { listSolves } from "@/services/solves.service";

export const metadata: Metadata = { title: "Riwayat solusi" };

export default async function SolveHistoryPage() {
  const session = await getSession();
  if (!session)
    return (
      <HistoryShell path="/riwayat">
        <GuestHistory path="/riwayat" what="solusi yang pernah kamu cari" />
      </HistoryShell>
    );
  const solves = await listSolves(session.user.id);
  return (
    <HistoryShell path="/riwayat">
      {solves.length === 0 ? (
        <div className="empty">
          <h2>Belum ada solusi tersimpan</h2>
          <p>
            Setelah solusi muncul, tekan Simpan ke riwayat supaya bisa kamu buka
            lagi di sini.
          </p>
          <Button asChild>
            <Link href="/isi-warna">Isi warna kubus</Link>
          </Button>
        </div>
      ) : (
        <div className="scroll-x as-cards with-picture">
          <table className="data-table">
            <thead>
              <tr>
                <th>Kondisi awal</th>
                <th>Dicari pada</th>
                <th>Ukuran</th>
                <th>Cara isi</th>
                <th>Langkah</th>
                <th>
                  <span className="sr-only">Tindakan</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {solves.map((solve) => {
                const date = formatDateTime(solve.createdAt);
                return (
                  <tr key={solve.id}>
                    <td>
                      <MiniCube size={solve.cubeSize} state={solve.cubeState} />
                    </td>
                    <td data-label="Dicari pada">{date}</td>
                    <td data-label="Ukuran">
                      {solve.cubeSize}x{solve.cubeSize}
                    </td>
                    <td data-label="Cara isi">
                      {solve.inputMode === "camera" ? "Kamera" : "Manual"}
                    </td>
                    <td className="num" data-label="Langkah">
                      {solve.moves.length}
                    </td>
                    <td>
                      <div className="line">
                        <Button asChild variant="outline">
                          <Link href={`/riwayat/${solve.id}`}>Buka lagi</Link>
                        </Button>
                        <DeleteButton
                          url={`/api/solves/${solve.id}`}
                          label={`Hapus solusi ${date}`}
                          title="Hapus solusi ini dari riwayat?"
                          description={`Solusi ${solve.cubeSize}x${solve.cubeSize} dari ${date} tidak bisa dikembalikan.`}
                          done="Solusi dihapus"
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </HistoryShell>
  );
}
