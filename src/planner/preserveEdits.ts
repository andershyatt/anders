/** Keep in-progress answers when a fresh planner load lands. */
export function preservePlannerEdits(
  server: Record<string, string>,
  current: Record<string, string>,
  saved: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.keys(server).map((key) => [key, (current[key] ?? '') !== (saved[key] ?? '') ? (current[key] ?? '') : (server[key] ?? '')]),
  )
}

export function plannerHasLocalEdits(current: Record<string, string>, saved: Record<string, string>): boolean {
  return Object.keys(current).some((key) => (current[key] ?? '') !== (saved[key] ?? ''))
}
