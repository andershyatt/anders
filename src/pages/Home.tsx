import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Slideshow from '../components/Slideshow'
import YouTubeEmbed from '../components/YouTubeEmbed'
import DisplayTitle from '../components/DisplayTitle'
import { homeGallery, images } from '../data/media'
import { reviewListings } from '../data/reviews'
import './Home.css'

const plannerShots = [
  {
    src: images.plannerOverview,
    alt: 'The wedding planner section list, with each part collapsed into a progress box',
  },
  {
    src: images.plannerCeremony,
    alt: 'Ceremony questions in the wedding planner, with microphone and music choices',
  },
  {
    src: images.plannerSongs,
    alt: 'Cocktail hour songs in the wedding planner, with must-play songs marked in gold',
  },
]

const homeAbout =
  'Great music makes a gathering feel special. Anders Hyatt Music brings live acoustic performances to weddings and events in the Philadelphia area and beyond, with songs you love and personal requests that make the day your own. And if you want to dance, we switch seamlessly to DJ services, giving you one familiar team throughout the celebration. Add the photo booth for a little extra fun.'

const catherineLead =
  "Anders was the perfect choice for our wedding musician. We had a 70 guest wedding at an indoor-outdoor venue. Our venue had recommended Anders when we explained what we were looking for. Throughout the process, Anders was communicative and helpful. He saw and fully understood our vision for the pre-ceremony, ceremony, cocktail hour and dancing flow. Having instrumental acoustic guitar and violin during the pre-ceremony and ceremony, then acoustic with vocals during the cocktail hour was toward the top of our priority list. Nearly all of our guests were amazed and commented on Anders' performance--they were a huge hit!"

const catherineRest =
  "We had a semi-complicated song sequence for our ceremony and Anders executed it perfectly. And the fact that Anders switches over to DJ-ing for the reception within the same price point is big. He incorporated our requests and read the room to adjust the songs to play to the crowd. Anders was also incredibly helpful in organizing the flow of our reception, speeches, etc. If you want a professional, talented musician who can do it all, Anders is your guy! We can't thank him enough for being such an integral part to our special day!"

function PlannerPreviews({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [index, setIndex] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const touchX = useRef(0)
  const count = plannerShots.length

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') setIndex((current) => (current + 1) % count)
      if (event.key === 'ArrowLeft') setIndex((current) => (current - 1 + count) % count)
      if (event.key !== 'Tab' || !dialogRef.current) return
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>('button')]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [count, onClose, open])

  if (!open) return null
  const shot = plannerShots[index]

  return (
    <div className="home-modal" onClick={onClose}>
      <div
        ref={dialogRef}
        className="home-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="home-modal__bar">
          <button ref={closeRef} type="button" className="home-btn home-modal__back" onClick={onClose}>
            <span className="home-modal__back-label">Back</span>
            <span className="home-modal__close-label">Close</span>
          </button>
          <p id={titleId}>Planner previews</p>
          <p className="home-modal__count">
            {index + 1} of {count}
          </p>
        </div>
        <figure
          className="home-modal__figure"
          onTouchStart={(event) => {
            touchX.current = event.changedTouches[0].clientX
          }}
          onTouchEnd={(event) => {
            const delta = event.changedTouches[0].clientX - touchX.current
            if (delta > 48) setIndex((current) => (current - 1 + count) % count)
            if (delta < -48) setIndex((current) => (current + 1) % count)
          }}
        >
          <img src={shot.src} alt={shot.alt} />
        </figure>
        <div className="home-modal__nav">
          <button
            type="button"
            className="home-btn"
            onClick={() => setIndex((current) => (current - 1 + count) % count)}
          >
            Previous
          </button>
          <button type="button" className="home-btn" onClick={() => setIndex((current) => (current + 1) % count)}>
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [previewsOpen, setPreviewsOpen] = useState(false)
  const [previewSession, setPreviewSession] = useState(0)
  const closePreviews = useCallback(() => setPreviewsOpen(false), [])
  const catherineQuote = quoteOpen ? `${catherineLead} ${catherineRest}` : catherineLead

  return (
    <div className="home">
      <h1 className="sr-only">Anders Hyatt Music</h1>
      <div className="home-wrap">
        <section className="home-split" aria-labelledby="live-music-heading">
          <div className="home-split__media">
            <img src={images.homeLiveMusic} alt="Anders Hyatt singing and playing acoustic guitar" />
          </div>
          <div className="home-split__copy">
            <div className="home-split__card">
              <p id="live-music-heading">
                <strong>LIVE MUSIC</strong>
              </p>
              <p>
                <em>Weddings: Ceremony, Cocktail Hour, Dinner, Special Dances</em>
              </p>
              <p>
                <em>Corporate events, parties, restaurants, and bars</em>
              </p>
              <p>
                <em>Solo, duo and trio options</em>
              </p>
              <div className="home-split__actions">
                <Link to="/live-music/" className="home-btn">
                  Learn more
                </Link>
                <Link to="/song-list/" className="home-btn">
                  Live song list
                </Link>
              </div>
              <p className="home-split__credit">Photo: Amy Cerrato Photography</p>
            </div>
          </div>
        </section>

        <section className="home-split home-split--image-right" aria-labelledby="dj-heading">
          <div className="home-split__media">
            <img
              src={images.homeDj}
              alt="Anders Hyatt on the microphone, and guests dancing seen from the DJ booth"
            />
          </div>
          <div className="home-split__copy">
            <div className="home-split__card">
              <p id="dj-heading">
                <strong>DJ SERVICES</strong>
              </p>
              <p>
                <em>Weddings: Dinner, Reception, Dancing</em>
              </p>
              <p>
                <em>Private Parties, Corporate events</em>
              </p>
              <p>
                <em>Emcee services included</em>
              </p>
              <Link to="/dj/" className="home-btn">
                Learn more
              </Link>
            </div>
          </div>
        </section>

        <header className="home-intro">
          <DisplayTitle as="h2" page single>
            Live Music & DJ
          </DisplayTitle>
          <p className="home-intro__sub">
            <em>The best of both worlds</em>
          </p>
          <p className="home-intro__about copy-lg">{homeAbout}</p>
        </header>

        <div className="home-ctas">
          <Link to="/connect/" className="home-btn home-btn--block">
            GET A QUOTE
          </Link>
          <Link to="/song-list/" className="home-btn home-btn--block">
            LIVE SONG LIST
          </Link>
        </div>

        <img
          className="home-banner"
          src={images.homeBanner}
          alt="A couple celebrating at a wedding reception"
        />

        <figure className="home-quote">
          <blockquote>
            <p>“{catherineQuote}”</p>
          </blockquote>
          <button
            type="button"
            className="home-quote__more"
            aria-expanded={quoteOpen}
            onClick={() => setQuoteOpen((open) => !open)}
          >
            {quoteOpen ? 'Read less' : 'Read more'}
          </button>
          <figcaption>
            — Catherine A
            {' / '}
            <a href={reviewListings.google} target="_blank" rel="noopener noreferrer">
              Google
            </a>
          </figcaption>
        </figure>

        <Slideshow images={homeGallery} altPrefix="Anders Hyatt Music" />

        <div className="home-video">
          <YouTubeEmbed
            videoId="9IO4wOveS2U"
            title="Anders Hyatt Music promo video"
            showCaption={false}
          />
        </div>

        <section className="home-planner" aria-label="Wedding planning, made easy">
          <DisplayTitle as="h2">Wedding planning, made easy</DisplayTitle>
          <p className="home-planner__copy">
            When you book Anders, you get your own private wedding planner — a simple place to
            build your timeline, pick songs for the ceremony, cocktail hour, dinner, and dancing,
            and keep all the music details in one spot. Thinking of booking us for your wedding?
            Request a free trial of the planner first.
          </p>
          <p className="home-planner__action">
            <button
              type="button"
              className="home-btn"
              onClick={() => {
                setPreviewSession((session) => session + 1)
                setPreviewsOpen(true)
              }}
            >
              See previews
            </button>
          </p>
        </section>
        <PlannerPreviews key={previewSession} open={previewsOpen} onClose={closePreviews} />

        <div className="home-reviews-title">
          <DisplayTitle as="h2">Reviews</DisplayTitle>
        </div>
        <h2 className="home-reviews-heading">From the people who’ve hired us</h2>
        <div className="home-ratings">
          <p>
            5.0 from{' '}
            <a
              href={reviewListings.google}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="79 Google reviews"
            >
              79
            </a>{' '}
            Google reviews
          </p>
          <p>
            <a
              href={reviewListings.theKnot}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="121 reviews on The Knot"
            >
              121
            </a>{' '}
            on The Knot
          </p>
          <p>
            <a
              href={reviewListings.weddingWire}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="62 reviews on WeddingWire"
            >
              62
            </a>{' '}
            on WeddingWire
          </p>
          <p>
            <a
              href={reviewListings.zola}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="43 reviews on Zola"
            >
              43
            </a>{' '}
            on Zola
          </p>
        </div>
        <ul className="home-badges">
          <li>
            <a
              href={reviewListings.zola}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Anders Hyatt Music reviews on Zola"
            >
              <img src={images.badgeZola} alt="As seen on Zola" />
            </a>
          </li>
          <li>
            <a
              href={reviewListings.theKnot}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Anders Hyatt Music reviews on The Knot"
            >
              <img src={images.badgeTk} alt="The Knot Hall of Fame 2026" />
            </a>
          </li>
          <li>
            <a
              href={reviewListings.weddingWire}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Anders Hyatt Music reviews on WeddingWire"
            >
              <img src={images.badgeBow} alt="WeddingWire Couples' Choice Award 2026" />
            </a>
          </li>
        </ul>
      </div>
    </div>
  )
}
