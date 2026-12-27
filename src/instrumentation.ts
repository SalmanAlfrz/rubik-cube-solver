/**
 * Runs once when the server starts, so the first cube does not have to wait.
 * Not on Vercel: servers start often there, and the tables would slow down the
 * page someone is waiting for. The page for filling in colors asks for them.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL) return;
  const { startSolver } = await import("@/services/solver.service");
  startSolver();
}
