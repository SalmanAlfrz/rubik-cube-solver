import Link from "next/link";
import { Timer } from "lucide-react";
import { GuestHistory, HistoryShell } from "@/components/history/history-shell";
import { TimeChart } from "@/components/history/time-chart";
import { TimeTable } from "@/components/history/time-table";
import { TimeStats } from "@/components/timer/time-stats";
import { Button } from "@/components/ui/button";
import { getText, pageTitle } from "@/i18n/server";
import { getSession } from "@/lib/session";
import { getTimeSummary } from "@/services/times.service";

export const generateMetadata = pageTitle((m) => m.history.timesTitle);

export default async function TimeHistoryPage() {
  const [session, { m, count: plural }] = await Promise.all([
    getSession(),
    getText(),
  ]);
  const text = m.history;
  if (!session)
    return (
      <HistoryShell path="/riwayat/waktu">
        <GuestHistory path="/riwayat/waktu" text={text.guestTimes} />
      </HistoryShell>
    );
  const summary = await getTimeSummary(session.user.id);
  const { recent, count } = summary;
  if (!count)
    return (
      <HistoryShell path="/riwayat/waktu">
        <div className="empty">
          <h2>{text.timesEmpty}</h2>
          <p>{text.timesEmptyText}</p>
          <Button asChild>
            <Link href="/timer">{text.openTimer}</Link>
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
              <strong>{text.chart}</strong>
              <span className="dim fine">{text.chartHelp}</span>
            </figcaption>
            <TimeChart times={recent} firstNumber={count - recent.length + 1} />
          </figure>
        )}
        <div>
          <div className="line apart">
            <h2>
              {recent.length < count
                ? plural(text.latest, recent.length)
                : text.all}
            </h2>
            <Button asChild>
              <Link href="/timer">
                <Timer className="icon" aria-hidden />
                {text.openTimer}
              </Link>
            </Button>
          </div>
          <TimeTable summary={summary} />
        </div>
      </div>
    </HistoryShell>
  );
}
