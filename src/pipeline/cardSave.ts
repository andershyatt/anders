import type { NotebookPatch } from './api'
import { applyCardPatch, withBase } from './cardEdits'
import type { PipelineCouple } from './types'

export type CardSaveReply = { conflict: boolean }

/** Keep same-card saves in order so each one uses the baseline left by the previous save. */
export function createSaveChain() {
  let chain: Promise<unknown> = Promise.resolve()
  return function enqueueCardSave<T>(work: () => Promise<T>): Promise<T> {
    const run = chain.then(work, work)
    chain = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }
}

/** Send one patch against the last confirmed sheet values, then remember a successful save. */
export async function persistCardPatch(args: {
  getSaved: () => PipelineCouple
  setSaved: (next: PipelineCouple) => void
  patch: NotebookPatch
  send: (body: NotebookPatch) => Promise<CardSaveReply>
}): Promise<CardSaveReply> {
  const baseline = args.getSaved()
  const reply = await args.send(withBase(baseline, args.patch))
  if (reply.conflict) return reply
  args.setSaved(applyCardPatch(baseline, args.patch))
  return reply
}
