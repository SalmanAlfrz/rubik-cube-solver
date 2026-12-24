/** Did this write fail because another row already has the same unique value? */
export function isDuplicate(error: unknown): boolean {
  for (let at = error; at instanceof Error; at = at.cause)
    if ("code" in at && at.code === "23505") return true;
  return false;
}
