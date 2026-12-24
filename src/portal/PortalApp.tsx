import { useEffect, useMemo, useState } from 'react'
import ThemeToggle from '../lib/ThemeToggle'
import { formatCoupleDate } from '../planner/format'
import { loadPortal, type PortalView } from './api'
import { portalFixture, portalFixtureKind } from './fixtures'
import { contractStatusCopy, moneyLabel, paymentStatusCopy } from './summary'
import './portal.css'

type Status = { kind: 'loading' } | { kind: 'missing' } | { kind: 'invalid' } | { kind: 'unavailable' } | { kind: 'ready'; portal: PortalView }

function tokenFromLocation(): string {
  return new URLSearchParams(window.location.search).get('c')?.trim() ?? ''
}

function plannerHref(portal: PortalView, fixture: string, hash: string): string {
  const url = new URL('/planner/', window.location.origin)
  if (fixture) url.searchParams.set('fixture', fixture)
  else url.searchParams.set('c', portal.token)
  url.searchParams.set('from', 'portal')
  if (hash) url.hash = hash
  return `${url.pathname}${url.search}${url.hash}`
}

function PaymentRow({ label, amount, paid, due }: { label: string; amount: string; paid: boolean; due: string }) {
  if (!amount) return null
  return (
    <div className="portal-pay">
      <div>
        <p className="portal-pay__label">{label}</p>
        <p className="portal-pay__amount">{amount}</p>
        {due && !paid ? <p className="portal-pay__due">Due {due}</p> : null}
      </div>
      <span className={`portal-pill${paid ? ' is-paid' : ' is-due'}`}>{paymentStatusCopy(paid, 'Due')}</span>
    </div>
  )
}

export default function PortalApp() {
  const token = useMemo(() => tokenFromLocation(), [])
  const fixture = useMemo(() => portalFixtureKind(), [])
  const [status, setStatus] = useState<Status>(() => {
    if (fixture === 'invalid') return { kind: 'invalid' }
    if (fixture) {
      const portal = portalFixture(fixture)
      return portal ? { kind: 'ready', portal } : { kind: 'invalid' }
    }
    return token ? { kind: 'loading' } : { kind: 'missing' }
  })

  useEffect(() => {
    if (fixture || !token) return
    let cancelled = false
    void loadPortal(token).then((result) => {
      if (cancelled) return
      if (result.ok) setStatus({ kind: 'ready', portal: result.portal })
      else if (result.error === 'invalid_token') setStatus({ kind: 'invalid' })
      else setStatus({ kind: 'unavailable' })
    })
    return () => {
      cancelled = true
    }
  }, [fixture, token])

  const portal = status.kind === 'ready' ? status.portal : null
  const when = portal?.date ? formatCoupleDate(portal.date) : ''
  const welcome = [when, portal?.venue].filter(Boolean).join(' · ')

  return (
    <div className="portal">
      <header className="portal-top">
        <p className="portal-top__brand">
          <span>Anders Hyatt Music</span>
          <span className="portal-top__sep" aria-hidden="true">
            ·
          </span>
          <span>Your portal</span>
        </p>
        <ThemeToggle />
      </header>

      <main className="portal-main">
        {fixture && status.kind === 'ready' ? (
          <p className="portal-example">Example data for review. This is not a real couple.</p>
        ) : null}

        {status.kind === 'loading' && <p className="portal-status">Opening your portal…</p>}

        {status.kind === 'missing' && (
          <section className="portal-card">
            <h1>This page is private</h1>
            <p>Open the personal link Anders sent you. That link is only for you.</p>
          </section>
        )}

        {status.kind === 'invalid' && (
          <section className="portal-card">
            <h1>We couldn't open this portal</h1>
            <p>This portal link doesn't look right. Please check the link Anders sent you.</p>
          </section>
        )}

        {status.kind === 'unavailable' && (
          <section className="portal-card">
            <h1>Your portal didn't load</h1>
            <p>Something went wrong opening your page. Please try again in a moment.</p>
          </section>
        )}

        {portal && (
          <>
            <section className="portal-hero">
              <p className="portal-kicker">{portal.eventType || 'Your event'}</p>
              <h1>{portal.names || 'Welcome'}</h1>
              {welcome ? <p className="portal-hero__meta">{welcome}</p> : null}
              <p className="portal-hero__copy">
                This is your private page for the contract, payments, timeline, and song requests. Only you can see it
                with this link.
              </p>
              {portal.bookingStatus === 'Booked' || portal.bookingStatus === 'Completed' ? (
                <p className="portal-booked">You are booked.</p>
              ) : (
                <p className="portal-booked is-pending">We are still confirming your date.</p>
              )}
            </section>

            <section className="portal-card" aria-labelledby="portal-contract">
              <h2 id="portal-contract">Your contract</h2>
              <p>{contractStatusCopy(portal.contractStatus)}</p>
              {portal.contractLink ? (
                <p>
                  <a className="portal-button" href={portal.contractLink} target="_blank" rel="noopener noreferrer">
                    Open your contract
                  </a>
                </p>
              ) : null}
              {portal.contractPendingBackend ? (
                <p className="portal-note">If your contract is missing here, Anders can still send it to you directly.</p>
              ) : null}
            </section>

            <section className="portal-card" aria-labelledby="portal-payments">
              <h2 id="portal-payments">Your payments</h2>
              {portal.payment ? (
                <>
                  <PaymentRow
                    label="Retainer"
                    amount={moneyLabel(portal.payment.retainer)}
                    paid={portal.payment.retainerPaid}
                    due=""
                  />
                  <PaymentRow
                    label="Final balance"
                    amount={moneyLabel(portal.payment.balance)}
                    paid={portal.payment.balancePaid}
                    due={portal.payment.balanceDueDate ? formatCoupleDate(portal.payment.balanceDueDate) : ''}
                  />
                  {portal.payment.retainerPaid && portal.payment.balancePaid ? (
                    <p className="portal-note">You are all set on payments.</p>
                  ) : (
                    <p className="portal-note">Questions about a payment? Just let Anders know.</p>
                  )}
                </>
              ) : (
                <p>Payment details will show here once they are on file.</p>
              )}
            </section>

            <section className="portal-card" aria-labelledby="portal-timeline">
              <h2 id="portal-timeline">Your timeline</h2>
              {portal.timeline.length > 0 ? (
                <ol className="portal-timeline">
                  {portal.timeline.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              ) : (
                <p>You have not added a timeline yet.</p>
              )}
              {portal.timelinePdf?.url ? (
                <p>
                  <a href={portal.timelinePdf.url} target="_blank" rel="noopener noreferrer">
                    Open your timeline PDF
                  </a>
                </p>
              ) : null}
              <p>
                <a className="portal-button portal-button--ghost" href={plannerHref(portal, fixture, 'timeline')}>
                  Update your timeline in the planner
                </a>
              </p>
            </section>

            <section className="portal-card" aria-labelledby="portal-songs">
              <h2 id="portal-songs">Your song requests</h2>
              {portal.songs.length > 0 || portal.songLists.length > 0 ? (
                <>
                  {portal.songs.length > 0 ? (
                    <dl className="portal-songs">
                      {portal.songs.map((song) => (
                        <div key={`${song.label}-${song.value}`}>
                          <dt>{song.label}</dt>
                          <dd>{song.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {portal.songLists.length > 0 ? (
                    <ul className="portal-counts">
                      {portal.songLists.map((list) => (
                        <li key={list.label}>
                          {list.label}: {list.count} {list.count === 1 ? 'song' : 'songs'}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </>
              ) : (
                <p>You have not added song requests yet.</p>
              )}
              <p>
                <a className="portal-button portal-button--ghost" href={plannerHref(portal, fixture, 'cocktail-hour')}>
                  Update your song requests in the planner
                </a>
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
