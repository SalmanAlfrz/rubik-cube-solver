import Link from "next/link";
import { MiniCube } from "@/components/cube";
import { GuestHistory, HistoryShell } from "@/components/history/history-shell";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { getText, pageTitle } from "@/i18n/server";
import { fill } from "@/i18n/text";
import { getSession } from "@/lib/session";
import { listSolves } from "@/services/solves.service";

export const generateMetadata = pageTitle((m) => m.history.solvesTitle);

export default async function SolveHistoryPage() {
  const [session, { m, dateTime }] = await Promise.all([
    getSession(),
    getText(),
  ]);
  const text = m.history;
  if (!session)
    return (
      <HistoryShell path="/riwayat">
        <GuestHistory path="/riwayat" text={text.guestSolves} />
      </HistoryShell>
    );
  const solves = await listSolves(session.user.id);
  return (
    <HistoryShell path="/riwayat">
      {solves.length === 0 ? (
        <div className="empty">
          <h2>{text.solvesEmpty}</h2>
          <p>{text.solvesEmptyText}</p>
          <Button asChild>
            <Link href="/isi-warna">{m.home.fill}</Link>
          </Button>
        </div>
      ) : (
        <div className="scroll-x as-cards with-picture">
          <table className="data-table">
            <thead>
              <tr>
                <th>{text.start}</th>
                <th>{text.searched}</th>
                <th>{m.common.size}</th>
                <th>{text.input}</th>
                <th>{text.steps}</th>
                <th>
                  <span className="sr-only">{m.common.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {solves.map((solve) => {
                const date = dateTime(solve.createdAt);
                const size = `${solve.cubeSize}x${solve.cubeSize}`;
                return (
                  <tr key={solve.id}>
                    <td>
                      <MiniCube size={solve.cubeSize} state={solve.cubeState} />
                    </td>
                    <td data-label={text.searched}>{date}</td>
                    <td data-label={m.common.size}>{size}</td>
                    <td data-label={text.input}>
                      {solve.inputMode === "camera" ? text.camera : text.manual}
                    </td>
                    <td className="num" data-label={text.steps}>
                      {solve.moves.length}
                    </td>
                    <td>
                      <div className="line">
                        <Button asChild variant="outline">
                          <Link href={`/riwayat/${solve.id}`}>{text.open}</Link>
                        </Button>
                        <DeleteButton
                          url={`/api/solves/${solve.id}`}
                          label={fill(text.removeSolve, { date })}
                          title={text.removeSolveTitle}
                          description={fill(text.removeSolveText, {
                            size,
                            date,
                          })}
                          done={text.solveRemoved}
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
