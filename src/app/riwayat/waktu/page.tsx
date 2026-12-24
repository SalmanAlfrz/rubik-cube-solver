import type { Metadata } from "next";
import Link from "next/link";
import { Timer } from "lucide-react";
import { GuestHistory, HistoryShell } from "@/components/history/history-shell";
import { TimeChart } from "@/components/history/time-chart";
import { TimeTable } from "@/components/history/time-table";
import { TimeStats } from "@/components/timer/time-stats";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/session";
import { getTimeSummary } from "@/services/times.service";

export const metadata: Metadata = { title: "Riwayat waktu" };

export default async function TimeHistoryPage() {
  const session = await getSession();
  if (!session)
    return (
      <HistoryShell path="/riwayat/waktu">
        <GuestHistory path="/riwayat/waktu" what="waktu dari timer" />
      </HistoryShell>
    );
  const summary = await getTimeSummary(session.user.id);
  const { recent, count } = summary;
  if (!count)
    return (
      <HistoryShell path="/riwayat/waktu">
        <div className="empty">
          <h2>Belum ada waktu tersimpan</h2>
          <p>
            Acak kubusmu, nyalakan timer, dan waktunya langsung masuk ke sini.
          </p>
          <Button asChild>
            <Link href="/timer">Buka timer</Link>
          </Button>
        </div>
      </HistoryShell>
    );
  return (
    <HistoryShell path="/riwayat/waktu">
      <div className="stack gap-7">
        <TimeStats summary={summary} />
        {recent.length > 1 && (
          <figure className="chart">
            <figcaption>
              <strong>
                Waktu{" "}
                {recent.length < count
                  ? `${recent.length} percobaan terakhir`
                  : "tiap percobaan"}
                , dalam detik
              </strong>
              <span className="dim fine">Makin rendah makin cepat.</span>
            </figcaption>
            <TimeChart times={recent} firstNumber={count - recent.length + 1} />
          </figure>
        )}
        <div>
          <div className="line apart">
            <h2>
              {recent.length < count
                ? `${recent.length} percobaan terakhir`
                : "Semua percobaan"}
            </h2>
            <Button asChild>
              <Link href="/timer">
                <Timer className="icon" aria-hidden />
                Buka timer
              </Link>
            </Button>
          </div>
          <TimeTable summary={summary} />
        </div>
      </div>
    </HistoryShell>
  );
}
