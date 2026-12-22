import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  canUndoPlaylistImport,
  parseCocktailSongs,
  planPlaylistImport,
  serializeCocktailSongs,
  snapshotSongRows,
} from './cocktailSongs.ts'

const identity = (title: string, artist: string) => ({ title, artist })

test('playlist import keeps Spotify album artwork on added songs', () => {
  const plan = planPlaylistImport(
    [
      {
        title: 'Lovely Day',
        artist: 'Bill Withers',
        artwork: 'https://i.scdn.co/image/lovely-day',
      },
      {
        title: 'September',
        artist: 'Earth, Wind & Fire',
        artwork: 'https://image-cdn-fa.spotifycdn.com/image/september',
      },
    ],
    [],
    30,
    identity,
    true,
  )
  assert.deepEqual(plan.added, [
    { title: 'Lovely Day', artist: 'Bill Withers', artwork: 'https://i.scdn.co/image/lovely-day' },
    { title: 'September', artist: 'Earth, Wind & Fire', artwork: 'https://image-cdn-fa.spotifycdn.com/image/september' },
  ])
  assert.equal(plan.skipped.length, 0)
})

test('playlist import drops artwork that is not an https URL', () => {
  const plan = planPlaylistImport(
    [{ title: 'Lovely Day', artist: 'Bill Withers', artwork: 'http://example.com/art.jpg' }],
    [],
    30,
    identity,
    true,
  )
  assert.equal(plan.added[0]?.artwork, '')
})

test('live matching keeps the imported Spotify artwork', () => {
  const plan = planPlaylistImport(
    [{ title: 'Lovely Day', artist: 'Bill Withers', artwork: 'https://i.scdn.co/image/lovely-day' }],
    [],
    30,
    () => ({ title: 'Lovely Day', artist: 'Bill Withers' }),
    true,
  )
  assert.equal(plan.added[0]?.artwork, 'https://i.scdn.co/image/lovely-day')
})

test('saved song lists keep imported artwork', () => {
  const raw = serializeCocktailSongs([
    {
      title: 'Lovely Day',
      artist: 'Bill Withers',
      artwork: 'https://i.scdn.co/image/lovely-day',
      mustPlay: false,
      note: '',
    },
  ])
  assert.equal(parseCocktailSongs(raw)[0]?.artwork, 'https://i.scdn.co/image/lovely-day')
})

test('undo snapshot restores an empty list and a list that already had songs', () => {
  const empty = snapshotSongRows([] as Array<{ id: string; title: string }>)
  assert.deepEqual(empty, [])

  const before = [
    { id: '1', title: 'Lovely Day', artist: 'Bill Withers', artwork: '', mustPlay: true, note: 'first' },
  ]
  const snapshot = snapshotSongRows(before)
  before[0].note = 'changed'
  before.push({ id: '2', title: 'September', artist: 'Earth, Wind & Fire', artwork: 'https://i.scdn.co/image/x', mustPlay: false, note: '' })
  assert.deepEqual(snapshot, [
    { id: '1', title: 'Lovely Day', artist: 'Bill Withers', artwork: '', mustPlay: true, note: 'first' },
  ])
})

test('undo is offered only after a Spotify import that added songs', () => {
  assert.equal(canUndoPlaylistImport(true, 4), true)
  assert.equal(canUndoPlaylistImport(true, 0), false)
  assert.equal(canUndoPlaylistImport(false, 4), false)
})
