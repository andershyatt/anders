import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Slideshow from '../components/Slideshow'
import YouTubeEmbed from '../components/YouTubeEmbed'
import DisplayTitle from '../components/DisplayTitle'
import { homeDjBand, homeGallery, homeLiveBand, images, srcSet, type ResponsiveSource } from '../data/media'
import { reviewListings } from '../data/reviews'
import './Home.css'

const homeAbout =
  'Great music makes a gathering feel special. Anders Hyatt Music brings live acoustic performances to weddings and events in the Philadelphia area and beyond, with songs you love and personal requests that make the day your own. And if you want to dance, we switch seamlessly to DJ services, giving you one familiar team throughout the celebration. Add the photo booth for a little extra fun.'

const catherineLead =
  "Anders was the perfect choice for our wedding musician. We had a 70 guest wedding at an indoor-outdoor venue. Our venue had recommended Anders when we explained what we were looking for. Throughout the process, Anders was communicative and helpful. He saw and fully understood our vision for the pre-ceremony, ceremony, cocktail hour and dancing flow. Having instrumental acoustic guitar and violin during the pre-ceremony and ceremony, then acoustic with vocals during the cocktail hour was toward the top of our priority list. Nearly all of our guests were amazed and commented on Anders' performance--they were a huge hit!"

const catherineRest =
  "We had a semi-complicated song sequence for our ceremony and Anders executed it perfectly. And the fact that Anders switches over to DJ-ing for the reception within the same price point is big. He incorporated our requests and read the room to adjust the songs to play to the crowd. Anders was also incredibly helpful in organizing the flow of our reception, speeches, etc. If you want a professional, talented musician who can do it all, Anders is your guy! We can't thank him enough for being such an integral part to our special day!"

type Poster = 'a' | 'b' | 'c'

/** Temporary preview only. Remove ?poster= before this PR is merged. */
function posterFromSearch(value: string | null): Poster | null {
  return value === 'a' || value === 'b' || value === 'c' ? value : null
}

function BandHeading({ text, stacked }: { text: string; stacked: boolean }) {
  if (!stacked) return <strong>{text}</strong>
  const [first, ...rest] = text.split(' ')
  return (
    <strong>
      {first}
      <br />
      {rest.join(' ')}
    </strong>
  )
}

function BandPhoto({
  webp,
  jpg,
  alt,
  loading,
}: {
  webp: readonly ResponsiveSource[]
  jpg: readonly ResponsiveSource[]
  alt: string
  loading?: 'eager' | 'lazy'
}) {
  return (
    <picture className="home-band__picture">
      <source type="image/webp" srcSet={srcSet(webp)} sizes="100vw" />
      <source type="image/jpeg" srcSet={srcSet(jpg)} sizes="100vw" />
      <img
        className="home-band__img"
        src={jpg[jpg.length - 1]?.src ?? jpg[0].src}
        alt={alt}
        loading={loading}
        decoding="async"
      />
    </picture>
  )
}

export default function Home() {
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const poster = posterFromSearch(searchParams.get('poster'))
  const catherineQuote = quoteOpen ? `${catherineLead} ${catherineRest}` : catherineLead

  return (
    <div className={poster ? `home home--poster-${poster}` : 'home'}>
      <h1 className="sr-only">Anders Hyatt Music</h1>

      <section className="home-band home-band--live" aria-labelledby="live-music-heading">
        <BandPhoto
          webp={homeLiveBand.webp}
          jpg={homeLiveBand.jpg}
          alt="Anders Hyatt singing and playing acoustic guitar"
        />
        <div className="home-band__copy">
          <p id="live-music-heading">
            <BandHeading text="LIVE MUSIC" stacked={poster === 'b'} />
          </p>
          <div className="home-band__lines">
            <p>
              <em>Weddings: Ceremony, Cocktail Hour, Dinner, First Dance, Parent Dances</em>
            </p>
            <p>
              <em>Private parties, corporate events, wineries, breweries, restaurants and bars</em>
            </p>
            <p>
              <em>Solo, duo and trio options</em>
            </p>
            <div className="home-band__actions">
              <Link to="/live-music/" className="home-btn">
                Learn more
              </Link>
              <Link to="/song-list/" className="home-btn">
                Live song list
              </Link>
            </div>
          </div>
        </div>
        <p className="home-band__credit">Photo: Amy Cerrato Photography</p>
      </section>

      <section className="home-band home-band--dj" aria-labelledby="dj-heading">
        <BandPhoto
          webp={homeDjBand.webp}
          jpg={homeDjBand.jpg}
          alt="Anders Hyatt on the microphone, and guests dancing seen from the DJ booth"
          loading="lazy"
        />
        <div className="home-band__copy">
          <p id="dj-heading">
            <BandHeading text="DJ SERVICES" stacked={poster === 'b'} />
          </p>
          <div className="home-band__lines">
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

      <div className="home-wrap">
        <header className="home-intro">
          <DisplayTitle as="h2" page single>
            Live Music & DJ
          </DisplayTitle>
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
          <ul className="home-planner__shots">
            <li>
              <img
                src={images.plannerOverview}
                alt="The wedding planner section list, with each part collapsed into a progress box"
              />
            </li>
            <li>
              <img
                src={images.plannerCeremony}
                alt="Ceremony questions in the wedding planner, with microphone and music choices"
              />
            </li>
            <li>
              <img
                src={images.plannerSongs}
                alt="Cocktail hour songs in the wedding planner, with must-play songs marked in gold"
              />
            </li>
          </ul>
        </section>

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
