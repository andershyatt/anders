import type { PlannerSection } from './fields'
import { SITE_ORIGIN } from './config'

/** Exact policy. Do not paraphrase. */
export const EVENT_MUSIC_POLICY =
  "Every event is different, and so is how involved you want to be with the music. You're welcome to work with us on the setlist, pick favorites from our live song list, or leave it completely up to us. We're happy with any option."

export const LIVE_SONG_LIST_URL = `${SITE_ORIGIN}/song-list/`

export const EVENT_MUSIC_NOTES = 'Event music notes'
export const EVENT_SONGS = 'Event songs'

const EVENT_TIMELINE_BLURB =
  'Share the order of the event. You can upload a PDF or write it below. A draft is fine and can be finalized closer to the date.'

/** Party and corporate planners. Live music only, no wedding questions. */
export function eventPlannerSections(photobooth: boolean): PlannerSection[] {
  const sections: PlannerSection[] = [
    { id: 'basics', title: 'Basics', blurb: '', fields: [] },
    { id: 'helpful-info', title: 'Helpful info', blurb: '', fields: [] },
    {
      id: 'your-team',
      title: 'Your team',
      blurb: '',
      fields: [
        {
          key: 'Who did you book?',
          label: 'Your team',
          kind: 'textarea',
          rows: 4,
          placeholder: 'Names, one per line',
        },
      ],
    },
    {
      id: 'timeline',
      title: 'Timeline',
      blurb: EVENT_TIMELINE_BLURB,
      fields: [{ key: 'Timeline', label: 'Timeline', kind: 'textarea' }],
    },
    {
      id: 'musical-preferences',
      title: 'Musical preferences',
      blurb: '',
      fields: [
        {
          key: EVENT_MUSIC_NOTES,
          label: 'Notes',
          kind: 'textarea',
          rows: 4,
          placeholder: 'Genres, must-plays, or anything we should know',
        },
        {
          key: EVENT_SONGS,
          label: 'Songs',
          kind: 'songlist',
          picker: true,
          screenTitle: 'Songs',
          note: 'Add as many or as few songs as you like from the live list.',
          maxSongs: 50,
          maxMustPlays: 10,
        },
        {
          key: 'Do not play songs',
          label: 'Songs',
          kind: 'songlist',
          picker: true,
          screenTitle: 'Do Not Play',
          heading: 'Anything you don’t want played?',
          maxSongs: 50,
          maxMustPlays: 0,
        },
        {
          key: 'Do-not-play list',
          label: 'Notes',
          kind: 'textarea',
          rows: 3,
          placeholder: 'Artists, genres, or songs to skip',
        },
      ],
    },
  ]
  if (photobooth) {
    sections.push({ id: 'photo-booth', title: 'Photo Booth', blurb: '', fields: [] })
  }
  return sections
}
