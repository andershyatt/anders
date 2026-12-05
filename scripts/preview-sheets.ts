import { writeFileSync } from 'node:fs'
import { cheatSheetNodes, infoSheetNodes, sheetDocumentHtml } from '../src/pipeline/sheetContent'
import type { PipelineDetail } from '../src/pipeline/types'

const openDancing = Array.from({ length: 10 }, (_, index) => ({
  title: `Open Dance ${index + 1}`,
  artist: index % 2 === 0 ? 'The Band' : 'DJ Sample',
  mustPlay: index < 2,
}))

const detail: PipelineDetail = {
  token: 'preview',
  names: 'Laura & Carmen',
  date: '2026-11-29',
  venue: 'The Line DC',
  venueAddress: '1770 Euclid St NW, Washington, DC',
  eventType: 'Wedding',
  startTime: '4:00 PM',
  length: '6 hours',
  guestCount: '140',
  services: { live: true, dj: true, photobooth: false },
  team: 'Anders Hyatt\nSam on violin',
  privateNotes: '',
  bookingStatus: 'Booked',
  genderNeutral: false,
  knownVenue: true,
  photo: '',
  fields: {
    'Planner (name/contact)': 'Jordan Lee, 202-555-0148',
    'Venue manager': 'Alex Kim',
    Photographer: 'Northlight Photo',
    'How late is the photographer scheduled?': '1899-12-30 21:30',
    Videographer: 'Reel & Co',
    'How late is the videographer scheduled?': '1899-12-30T22:00:00',
    'Caterer info': 'Sage Catering',
    'Have a wedding website': 'Yes',
    'Wedding website': 'https://lauraandcarmen.example',
    'Wedding website password protected': 'Yes',
    'Wedding website password': 'olive-cream',
    'IG handle': '@lauraandcarmen',
    'Dress code': 'Cocktail',
    'Wedding colors': 'Olive and cream',
    'Basic notes': 'Carmen walks with both parents.',
    'Officiant microphone': 'Yes',
    'Officiant microphone notes': 'Handheld, no stand.',
    'Other ceremony speakers': 'Yes',
    'Other ceremony speakers notes': 'One poem after the vows.',
    'Pre-ceremony performance': 'Instrumental live music',
    'Pre-ceremony music type': 'Light instrumental music sounds great!',
    'Section renames': JSON.stringify({ 'ceremony:Wedding party processional song': 'Family processional' }),
    'Removed sections': JSON.stringify(['ceremony:Bridal processional song']),
    'Wedding party processional song': 'Ho Hey – The Lumineers',
    'Wedding party processional style (instrumental/vocals)': 'Live - instrumental',
    'Wedding party processional notes': 'Start when the grandparents are seated.',
    'Bridal processional song': 'This removed song should not appear',
    'Recessional song': 'You Make My Dreams – Hall & Oates',
    'Recessional style': 'Live - vocals',
    'Recessional cue': 'Kiss',
    Timeline: [
      '4:00 PM Ceremony',
      '4:30 PM Cocktail hour on the terrace',
      '6:00 PM Introductions',
      '6:20 PM Dinner',
      '7:15 PM Toasts',
      '7:40 PM First dance',
      '7:50 PM Parent dances',
      '8:10 PM Open dancing',
      '10:30 PM Last song',
    ].join('\n'),
    'Cocktail hour music type': "A mixture of Live & DJ'ed music",
    'Cocktail hour vibe': 'Bright and familiar.',
    'Cocktail hour songs': JSON.stringify(openDancing.slice(0, 8).map((song) => ({ ...song, mustPlay: false }))),
    'Introductions happening': 'Yes',
    'Who is being introduced': 'Wedding party and the couple',
    'Couple introduction name': 'Laura and Carmen',
    'Introduction songs': JSON.stringify([
      { title: 'September', artist: 'Earth, Wind & Fire', who: 'Wedding party' },
      { title: 'Crazy in Love', artist: 'Beyoncé', who: 'Laura and Carmen' },
    ]),
    'Dinner music type': 'Live music',
    'Dinner music notes': 'Keep it low under conversation.',
    'Toasts/speeches': 'Maid of honor, then Carmen’s brother. Mic on the sweetheart table.',
    'Having a first dance': 'Yes',
    "Couple's first dance song": 'At Last – Etta James',
    'First dance format (live/DJ, full/shortened)': 'Full song performed live',
    'Having parent dances': 'Yes',
    'Having a father-daughter dance': 'No',
    'Father of the bride name': 'Miguel',
    'Father/daughter dance song': 'My Girl – The Temptations',
    'Father/daughter format': 'Shortened version performed live',
    'Mother of the groom name': 'Elena',
    'Mother/son dance song': 'What a Wonderful World – Louis Armstrong',
    'Mother/son format': "Full song DJ'ed",
    'Extra parent dances': JSON.stringify([
      { id: '1', title: 'Grandparents', song: 'La Vie En Rose – Louis Armstrong', format: "Shortened version DJ'ed", choreographed: 'No', startCue: '', stopCue: '', fade: '' },
    ]),
    'Clean music edits': 'Yes, clean edits',
    'DJ music requests': 'No slow stretch longer than two songs.',
    'Open dancing songs': JSON.stringify(openDancing),
    'Last song of the night with guests': 'Don\'t Stop Believin\' – Journey',
    'Last song of the night notes': 'End on the chorus.',
    'Private last dance wanted': 'Yes',
    'Private last dance': 'God Only Knows – The Beach Boys',
    'Do not play songs': JSON.stringify([{ title: 'Chicken Dance', artist: '', mustPlay: false }]),
  },
}

const infoHtml = sheetDocumentHtml(infoSheetNodes(detail), false)
const cheatHtml = sheetDocumentHtml(cheatSheetNodes(detail), true)
writeFileSync('/tmp/info-sheet.html', infoHtml)
writeFileSync('/tmp/cheat-sheet.html', cheatHtml)
for (const expected of ['9:30 PM', '10:00 PM', 'Password protected', 'olive-cream', 'https://lauraandcarmen.example']) {
  if (!infoHtml.includes(expected)) throw new Error(`Info sheet is missing ${expected}`)
}
if (infoHtml.includes('1899')) throw new Error('Info sheet still shows a Sheets time date')
console.log('wrote previews')
