import type { Metadata } from "next";
import { SpeedTimer } from "@/components/timer/speed-timer";
import { scramble } from "@/lib/cube";
import { getTimeSummary } from "@/lib/placeholder";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Timer" };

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
