/** Keep the open card when it still has edits, a save in flight, or a save that finished after this list request started. */
export function shouldKeepLocalCard(args: {
  dirty: boolean
  saving: boolean
  savedAt: number
  loadStartedAt: number
}): boolean {
  if (args.dirty || args.saving) return true
  return args.savedAt > 0 && args.savedAt >= args.loadStartedAt
}
