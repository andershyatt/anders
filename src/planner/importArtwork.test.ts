import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseImportedTracks } from './api.ts'
import { artworkFromSongMatches, importedArtworkUrl } from './importArtwork.ts'

test('imported artwork URLs must be https', () => {
  assert.equal(importedArtworkUrl('https://i.scdn.co/image/abc'), 'https://i.scdn.co/image/abc')
  assert.equal(importedArtworkUrl('  https://i.scdn.co/image/abc  '), 'https://i.scdn.co/image/abc')
  assert.equal(importedArtworkUrl('http://i.scdn.co/image/abc'), '')
  assert.equal(importedArtworkUrl(''), '')
  assert.equal(importedArtworkUrl(null), '')
})

test('catalog search prefers the matching title and artist artwork', () => {
  const artwork = artworkFromSongMatches('Lovely Day', 'Bill Withers', [
    { title: 'Lovely Day', artist: 'Other Artist', artwork: 'https://example.com/other.jpg' },
    { title: 'Lovely Day', artist: 'Bill Withers', artwork: 'https://example.com/withers.jpg' },
  ])
  assert.equal(artwork, 'https://example.com/withers.jpg')
})

test('playlist import parser keeps artwork and Spotify track ids', () => {
  const tracks = parseImportedTracks([
    {
      title: ' Lovely Day ',
      artist: ' Bill Withers ',
      artwork: 'https://i.scdn.co/image/lovely-day',
      id: '2BgEsaKNfHUdlh97KmvFyo',
    },
    { title: 'September', artist: 'Earth, Wind & Fire', artwork: 'not-a-url' },
    { title: '', artist: 'Skip', artwork: 'https://i.scdn.co/image/skip' },
  ])
  assert.deepEqual(tracks, [
    {
      title: 'Lovely Day',
      artist: 'Bill Withers',
      artwork: 'https://i.scdn.co/image/lovely-day',
      id: '2BgEsaKNfHUdlh97KmvFyo',
    },
    { title: 'September', artist: 'Earth, Wind & Fire', artwork: '' },
  ])
})
