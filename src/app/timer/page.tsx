import { SpeedTimer } from "@/components/timer/speed-timer";
import { pageTitle } from "@/i18n/server";
import { scramble } from "@/lib/cube";
import { getSession } from "@/lib/session";
import { getTimeSummary } from "@/services/times.service";

export const generateMetadata = pageTitle((m) => m.timer.title);

export default async function TimerPage() {
  const session = await getSession();
  return (
    <SpeedTimer
      firstScramble={scramble(3)}
      signedIn={Boolean(session)}
      initial={
        session
          ? await getTimeSummary(session.user.id)
          : { count: 0, bestMs: null, recent: [] }
      }
    />
  );
}
