/** Runs once when the server starts, so the first cube does not have to wait. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startSolver } = await import("@/services/solver.service");
  startSolver();
}
