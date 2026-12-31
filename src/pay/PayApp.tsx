import { useEffect, useMemo, useState } from 'react'
import {
  confirmStripeCheckout,
  isInvalidLink,
  loadPlanner,
  startStripeCheckout,
  type PlannerLoadSuccess,
} from '../planner/api'
import {
  checkoutMethodForButton,
  firstPaymentConfirmationCopy,
  formatCheckoutMoney,
  payCheckoutOptions,
  payPagePaidCopy,
  payPageShowsPlannerLink,
  payPageSuccessCopy,
  payPageUnderwayCopy,
  paymentIsPending,
  type CheckoutButton,
  type CheckoutKind,
} from '../planner/checkout'
import { plannerDisplayNames } from '../planner/coupleNames'
import { resolveBasics } from '../planner/fields'
import { plannerPaymentWithSync, rememberCheckoutPayment, rememberConfirmedPayment } from '../planner/paymentSync'
import ThemeToggle from '../lib/ThemeToggle'
import { payFixture } from './fixtures'
import { payPageEventDate, payPageSigned, resolvePayPageState } from './payState'
import './pay.css'

type Status = { kind: 'loading' } | { kind: 'invalid' } | { kind: 'unavailable' } | { kind: 'ready' }

function tokenFromLocation(): string {
  return new URLSearchParams(window.location.search).get('c')?.trim() ?? ''
}

function fixtureKindFromLocation(): 'wedding' | 'party' | 'corporate' | '' {
  const value = new URLSearchParams(window.location.search).get('fixture')
  return value === 'wedding' || value === 'party' || value === 'corporate' ? value : ''
}

function sessionIdFromLocation(): string {
  return new URLSearchParams(window.location.search).get('session_id')?.trim() ?? ''
}

function paymentReturnFromLocation(): { kind: CheckoutKind; method: 'ach' | 'card'; cancelled: boolean } | null {
  const params = new URLSearchParams(window.location.search)
  if (params.get('payment') === 'cancelled') {
    return { kind: params.get('kind') === 'balance' ? 'balance' : 'retainer', method: 'card', cancelled: true }
  }
  if (params.get('payment') !== 'success') return null
  return {
    kind: params.get('kind') === 'balance' ? 'balance' : 'retainer',
    method: params.get('method') === 'ach' ? 'ach' : 'card',
    cancelled: false,
  }
}

function buttonLabel(button: CheckoutButton, busy: CheckoutButton | null): string {
  if (busy === button) return 'Opening secure checkout...'
  if (button === 'ach') return 'Pay with ACH'
  if (button === 'apple_pay') return 'Apple Pay'
  return 'Pay by Card'
}

function withPayment(data: PlannerLoadSuccess, payment: PlannerLoadSuccess['payment']): PlannerLoadSuccess {
  return payment ? { ...data, payment } : data
}

export default function PayApp() {
  const token = useMemo(() => tokenFromLocation(), [])
  const fixtureKind = useMemo(() => fixtureKindFromLocation(), [])
  const requestedKind = useMemo(() => new URLSearchParams(window.location.search).get('kind'), [])
  const paymentReturn = useMemo(() => paymentReturnFromLocation(), [])
  const sessionId = useMemo(() => sessionIdFromLocation(), [])
  const [status, setStatus] = useState<Status>({ kind: fixtureKind ? 'ready' : token ? 'loading' : 'invalid' })
  const [data, setData] = useState<PlannerLoadSuccess | null>(() => (fixtureKind ? payFixture(fixtureKind) : null))
  const [busy, setBusy] = useState<CheckoutButton | null>(null)
  const [checkoutError, setCheckoutError] = useState('')

  useEffect(() => {
    if (fixtureKind || !token) return
    let cancelled = false
    void (async () => {
      const result = await loadPlanner(token)
      if (cancelled) return
      if (!result.ok) {
        setStatus({ kind: isInvalidLink(result.error) ? 'invalid' : 'unavailable' })
        return
      }
      let next = withPayment(result, plannerPaymentWithSync(token, result.payment))
      if (paymentReturn && !paymentReturn.cancelled && next.payment) {
        const remembered = rememberCheckoutPayment(token, next.payment, paymentReturn.kind, paymentReturn.method)
        next = withPayment(next, remembered)
      }
      if (sessionId) {
        const confirmed = await confirmStripeCheckout(token, sessionId)
        if (cancelled) return
        if (confirmed.ok && confirmed.payment) {
          rememberConfirmedPayment(token, confirmed.payment)
          next = withPayment(next, confirmed.payment)
        }
      } else if (next.payment) {
        rememberConfirmedPayment(token, next.payment)
      }
      setData(next)
      setStatus({ kind: 'ready' })
    })()
    return () => {
      cancelled = true
    }
  }, [fixtureKind, paymentReturn, sessionId, token])

  const basics = data
    ? resolveBasics(data.basics, data.fields, data.couple, data.gigType)
    : null
  const names = data
    ? plannerDisplayNames(data.gigType, basics?.names || data.couple.names || '')
    : ''
  const eventDate = payPageEventDate(basics?.date || data?.couple.date || '')
  const page = resolvePayPageState({
    signed: payPageSigned(data?.contract),
    payment: data?.payment ?? null,
    requestedKind,
  })
  const returnedSuccess = paymentReturn?.cancelled === false
  const pendingKind = page.pendingKind ?? (returnedSuccess && paymentReturn?.method === 'ach' ? paymentReturn.kind : null)
  const hidePayButtons = returnedSuccess || page.mode === 'pending' || page.mode === 'paid'
  const due = page.mode === 'due' && !hidePayButtons ? page.due : null
  const options = due ? payCheckoutOptions(due.amount) : null
  const plannerHref = fixtureKind
    ? `/planner/?fixture=${encodeURIComponent(fixtureKind)}${fixtureKind === 'wedding' && new URLSearchParams(window.location.search).get('due') === 'retainer' ? '&due=retainer' : ''}${new URLSearchParams(window.location.search).get('pending') === 'retainer' ? '&pending=retainer' : ''}`
    : token
      ? `/planner/?c=${encodeURIComponent(token)}`
      : '/planner/'
  const firstPaymentReturn = returnedSuccess && paymentReturn?.kind === 'retainer'
  const firstPaymentPending =
    paymentIsPending(data?.payment?.retainerPaid, data?.payment?.retainerPending) ||
    (firstPaymentReturn && paymentReturn?.method === 'ach' && data?.payment?.retainerPaid !== true)
  const showFirstPaymentConfirm = Boolean(firstPaymentReturn || firstPaymentPending)
  const showPlannerLink = payPageShowsPlannerLink({
    retainerPaid: data?.payment?.retainerPaid,
    retainerPending: data?.payment?.retainerPending,
    paymentReturnKind: returnedSuccess ? paymentReturn?.kind : null,
  })
  const showReturnBanner = Boolean(returnedSuccess) && !firstPaymentReturn
  const showUnderwayPanel = !showReturnBanner && !showFirstPaymentConfirm && page.mode === 'pending' && pendingKind
  const showPaidPanel =
    !showFirstPaymentConfirm &&
    (page.mode === 'paid' || (returnedSuccess && page.mode !== 'pending' && paymentReturn?.method !== 'ach'))
  const showAchReturnPanel =
    !showFirstPaymentConfirm && returnedSuccess && (page.mode === 'pending' || paymentReturn?.method === 'ach')

  async function openCheckout(button: CheckoutButton) {
    if (!due) return
    setCheckoutError('')
    if (fixtureKind || !token) {
      setCheckoutError('Open your personal payment link to pay.')
      return
    }
    setBusy(button)
    const result = await startStripeCheckout(token, due.kind, checkoutMethodForButton(button), 'pay')
    if (!result.ok) {
      setBusy(null)
      setCheckoutError(
        result.error === 'Stripe is not configured yet.'
          ? 'Online payment is not available yet. Please contact Anders.'
          : "We couldn't open checkout. Please try again, or contact Anders.",
      )
      return
    }
    window.location.assign(result.url)
  }

  return (
    <div className="pay">
      <header className="pay-top">
        <p className="pay-top__brand">
          <a href="/">Anders Hyatt Music</a>
        </p>
        <ThemeToggle />
      </header>

      <main className="pay-main">
        {status.kind === 'loading' && <p className="pay-status">Loading your payment details…</p>}

        {status.kind === 'invalid' && (
          <section className="pay-panel">
            <h1>We couldn't open this payment page</h1>
            <p>This payment link doesn't look right, please check the link Anders sent you.</p>
          </section>
        )}

        {status.kind === 'unavailable' && (
          <section className="pay-panel">
            <h1>The payment page didn't load</h1>
            <p>Something went wrong opening your page. Please try again in a moment.</p>
          </section>
        )}

        {status.kind === 'ready' && data && (
          <section className="pay-panel">
            <p className="pay-kicker">Anders Hyatt Music</p>
            <h1>{names || 'Your payment'}</h1>
            {eventDate ? <p className="pay-date">{eventDate}</p> : null}

            {paymentReturn?.cancelled && (
              <p className="pay-banner" role="status">
                Checkout was cancelled. You can choose a payment option below.
              </p>
            )}
            {showReturnBanner && paymentReturn && (
              <p className="pay-banner" role="status">
                {payPageSuccessCopy(paymentReturn.kind, paymentReturn.method)}
              </p>
            )}

            {page.mode === 'unsigned' && (
              <>
                <h2>Payment opens after signing</h2>
                <p>This page is ready once the contract is signed. If you already signed, please try again in a moment.</p>
              </>
            )}

            {page.mode === 'unavailable' && (
              <>
                <h2>Payment details unavailable</h2>
                <p>Please contact Anders if you need help completing this payment.</p>
              </>
            )}

            {showFirstPaymentConfirm && (
              <div className="pay-confirmed">
                <h2>{firstPaymentConfirmationCopy(firstPaymentPending).title}</h2>
                <p>{firstPaymentConfirmationCopy(firstPaymentPending).detail}</p>
              </div>
            )}

            {showPaidPanel && !showAchReturnPanel && (
              <div className="pay-confirmed">
                <h2>{payPagePaidCopy({
                  retainerPaid: data.payment?.retainerPaid === true,
                  balance: data.payment?.balance ?? '',
                  balancePaid: data.payment?.balancePaid === true,
                }).title}</h2>
                <p>
                  {page.paidInFull || (data.payment?.retainerPaid && data.payment?.balancePaid)
                    ? 'Your booking payments are complete. Thank you.'
                    : payPagePaidCopy({
                        retainerPaid: data.payment?.retainerPaid === true,
                        balance: data.payment?.balance ?? '',
                        balancePaid: data.payment?.balancePaid === true,
                      }).detail}
                </p>
              </div>
            )}

            {showAchReturnPanel && paymentReturn && (
              <div className="pay-confirmed">
                <h2>{paymentReturn.kind === 'retainer' ? firstPaymentConfirmationCopy(true).title : 'Paid / Confirmed'}</h2>
                <p>
                  {paymentReturn.kind === 'retainer'
                    ? firstPaymentConfirmationCopy(true).detail
                    : 'Your bank transfer is underway.'}
                </p>
              </div>
            )}

            {showUnderwayPanel && pendingKind && (
              <div className="pay-confirmed">
                <h2>{payPageUnderwayCopy(pendingKind).title}</h2>
                <p>{payPageUnderwayCopy(pendingKind).detail}</p>
              </div>
            )}

            {due && options && (
              <>
                <h2>{due.kind === 'balance' ? 'Remaining balance' : 'First payment'}</h2>
                <p className="pay-lead">
                  {due.kind === 'balance'
                    ? 'Pay the remaining balance to finish your booking payments.'
                    : 'Make the first payment to finalize the booking.'}
                </p>

                <article className="pay-option pay-option--ach">
                  <div className="pay-option__head">
                    <h3>ACH</h3>
                    <span className="pay-discount">{options.ach.discountLabel}</span>
                  </div>
                  <p className="pay-amount">
                    <s>{formatCheckoutMoney(due.amount)}</s>
                    <strong>{formatCheckoutMoney(options.ach.dollars)}</strong>
                  </p>
                  <p className="pay-save">Save {formatCheckoutMoney(options.ach.savings)} with bank transfer</p>
                  <button
                    type="button"
                    className="pay-btn pay-btn--ach"
                    disabled={busy !== null}
                    onClick={() => void openCheckout('ach')}
                  >
                    {buttonLabel('ach', busy)}
                  </button>
                </article>

                <article className="pay-option">
                  <div className="pay-option__head">
                    <h3>Card</h3>
                    <span className="pay-standard">Standard amount</span>
                  </div>
                  <p className="pay-amount">
                    <strong>{formatCheckoutMoney(options.card.dollars)}</strong>
                  </p>
                  <p className="pay-note">Apple Pay is available in Stripe Checkout on eligible Apple devices.</p>
                  <div className="pay-card-buttons">
                    <button
                      type="button"
                      className="pay-btn pay-btn--card"
                      disabled={busy !== null}
                      onClick={() => void openCheckout('card')}
                    >
                      {buttonLabel('card', busy)}
                    </button>
                    <button
                      type="button"
                      className="pay-btn pay-btn--apple"
                      disabled={busy !== null}
                      onClick={() => void openCheckout('apple_pay')}
                    >
                      {buttonLabel('apple_pay', busy)}
                    </button>
                  </div>
                </article>
              </>
            )}

            {checkoutError ? <p className="pay-error">{checkoutError}</p> : null}

            {showPlannerLink ? (
              <p className="pay-planner">
                <a href={plannerHref}>Open your planner</a>
              </p>
            ) : null}
          </section>
        )}
      </main>
    </div>
  )
}
