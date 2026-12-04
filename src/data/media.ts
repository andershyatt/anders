import djBooth1200Jpg from '../assets/images/home-dj-booth-1200.jpg'
import djBooth1200Webp from '../assets/images/home-dj-booth-1200.webp'
import djBooth1920Jpg from '../assets/images/home-dj-booth-1920.jpg'
import djBooth1920Webp from '../assets/images/home-dj-booth-1920.webp'
import liveAnders1200Jpg from '../assets/images/home-live-anders-1200.jpg'
import liveAnders1200Webp from '../assets/images/home-live-anders-1200.webp'
import liveAnders1920Jpg from '../assets/images/home-live-anders-1920.jpg'
import liveAnders1920Webp from '../assets/images/home-live-anders-1920.webp'

/** Resolve image paths under src/assets/images/ (populated by fetch-assets script). */
export const asset = (name: string): string =>
  new URL(`../assets/images/${name}`, import.meta.url).href

export interface ResponsiveSource {
  src: string
  width: number
}

export function srcSet(sources: readonly ResponsiveSource[]): string {
  return sources.map((source) => `${source.src} ${source.width}w`).join(', ')
}

/** Homepage cards sit in a 1000px column, about two-thirds of that width. */
export const homeCardSizes = '(max-width: 600px) 86vw, 640px'

/** Live photo at the DJ stitch ratio: full width of the 2:3 original, bottom trimmed. */
export const homeLivePhoto = {
  webp: [
    { src: liveAnders1200Webp, width: 1200 },
    { src: liveAnders1920Webp, width: 1920 },
  ],
  jpg: [
    { src: liveAnders1200Jpg, width: 1200 },
    { src: liveAnders1920Jpg, width: 1920 },
  ],
} as const

/** Black-and-white DJ stitch at its own ratio: mic photo, thin bar, dance floor. */
export const homeDjPhoto = {
  webp: [
    { src: djBooth1200Webp, width: 1200 },
    { src: djBooth1920Webp, width: 1920 },
  ],
  jpg: [
    { src: djBooth1200Jpg, width: 1200 },
    { src: djBooth1920Jpg, width: 1920 },
  ],
} as const

export const images = {
  logo: asset('logo.png'),
  heroHome: asset('hero-home.jpg'),
  heroGuitar: asset('hero-guitar.jpg'),
  heroDj: asset('dj-hero.jpg'),
  liveMusicFeature: asset('live-music-feature.jpeg'),
  photoBoothBanner: asset('photo-booth-banner.jpg'),
  duoAngella: asset('duo-angella-01.jpg'),
  duoBen: asset('duo-ben-01.jpg'),
  homeLiveMusic: asset('home-live-music.jpg'),
  homeDj: asset('dj-rane-four.jpg'),
  homeBanner: asset('home-banner.jpg'),
  plannerOverview: asset('planner-overview.jpg'),
  plannerCeremony: asset('planner-ceremony.jpg'),
  plannerSongs: asset('planner-songs.jpg'),
  badgeZola: asset('badge-zola.jpg'),
  badgeTk: asset('badge-tk.png'),
  badgeBow: asset('badge-bow.png'),
} as const

/** Locally cached YouTube poster frame (see scripts/fetch-assets.mjs). */
export const videoPoster = (videoId: string): string => asset(`yt-${videoId}.jpg`)

export const homeGallery: string[] = Array.from({ length: 15 }, (_, i) =>
  asset(`home-gallery-${String(i + 1).padStart(2, '0')}.jpg`),
)

export const djGallery: string[] = Array.from({ length: 14 }, (_, i) =>
  asset(`dj-gallery-${String(i + 1).padStart(2, '0')}.jpg`),
)

export const photoBoothGallery: string[] = [
  images.photoBoothBanner,
  asset('photo-booth-01.jpg'),
  asset('photo-booth-02.jpg'),
  asset('photo-booth-03.jpg'),
  asset('photo-booth-04.jpg'),
]
