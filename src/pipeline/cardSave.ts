import type { NotebookPatch } from './api'
import { applyCardPatch, withBase } from './cardEdits'
import type { PipelineCouple } from './types'

export type CardSaveReply = { conflict: boolean }

/** Rapid task ticks wait this long so one save can carry the latest checklist. */
export const TASK_SAVE_COALESCE_MS = 300

export function isBookingTasksOnlyPatch(patch: NotebookPatch): boolean {
  const keys = Object.keys(patch).filter((key) => key !== 'base')
  return keys.length === 1 && keys[0] === 'bookingTasks' && patch.bookingTasks != null
}

/** Collapse a burst of checkbox saves into one flush of the latest local checklist. */
export function createTaskSaveScheduler(delayMs: number, flush: () => void) {
  let timer: ReturnType<typeof setTimeout> | 0 = 0
  return {
    schedule() {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        timer = 0
        flush()
      }, delayMs)
    },
    flushNow() {
      if (!timer) return
      clearTimeout(timer)
      timer = 0
      flush()
    },
    cancel() {
      if (!timer) return
      clearTimeout(timer)
      timer = 0
    },
    pending() {
      return timer !== 0
    },
  }
}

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
