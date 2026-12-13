import { createContext, useContext } from 'react'
import type { LearnLiveRequest } from './learnLive'

export interface LearnLivePick {
  momentKey: string
  title: string
  artist: string
  trackViewUrl: string
  /** A single-song moment replaces its earlier request. A song list can hold more than one. */
  replaceMoment: boolean
  /** When set, the moment's song field is saved as "Title - Artist". */
  songKey?: string
}

export interface LearnLiveApi {
  eventDate: string
  requests: readonly LearnLiveRequest[]
  save: (pick: LearnLivePick) => void
  remove: (key: string) => void
}

export const LearnLiveContext = createContext<LearnLiveApi | null>(null)

export function useLearnLive(): LearnLiveApi | null {
  return useContext(LearnLiveContext)
}
