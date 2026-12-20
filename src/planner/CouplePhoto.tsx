import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { uploadCouplePhoto } from './api'
import { DEFAULT_COUPLE_PHOTO } from './couplePhotoFrame'
import { PhotoTooLargeError, blobToBase64, prepareCouplePhoto } from './preparePhoto'
import { photoKeyFromSource, writeCachedPhoto } from '../photoCache'

const SUBTITLE = 'Wedding Music'
const LEAD =
  "Let's dive into the music! And all the logistical details. Start with what you know, and fill in the rest along the way. Save your changes and come back anytime."

interface CouplePhotoProps {
  token: string
  savedValue: string
  savedDataUrl: string | null
  title: string
  meta: string
  uploadsDisabled?: boolean
}

export default function CouplePhoto({ token, savedValue, savedDataUrl, title, meta, uploadsDisabled = false }: CouplePhotoProps) {
  const [localPreview, setLocalPreview] = useState<string | null>(null)
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string | null>(null)
  const [acceptedRemote, setAcceptedRemote] = useState<string | null>(null)
  const [rejectedRemote, setRejectedRemote] = useState<string | null>(null)
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'thankyou' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const blobUrl = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
    }
  }, [])

  const remote = uploadedDataUrl || savedDataUrl || null
  const remoteOk = remote && remote !== rejectedRemote ? remote : null

  useEffect(() => {
    if (!remoteOk) return
    let cancelled = false
    const image = new Image()
    image.onload = () => {
      if (!cancelled) setAcceptedRemote(remoteOk)
    }
    image.onerror = () => {
      if (!cancelled) setRejectedRemote(remoteOk)
    }
    image.src = remoteOk
    return () => {
      cancelled = true
    }
  }, [remoteOk])

  const replacePreview = (next: string | null) => {
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
    blobUrl.current = next
    setLocalPreview(next)
  }

  const remoteReady = Boolean(remoteOk && acceptedRemote === remoteOk)
  const freshRemoteReady = Boolean(uploadedDataUrl && acceptedRemote === uploadedDataUrl)
  const shown = freshRemoteReady ? uploadedDataUrl : localPreview || (remoteReady ? remoteOk : null)
  const alreadyReceived = savedValue.trim() !== ''
  const showReceived = !shown && phase !== 'uploading' && phase !== 'error' && (alreadyReceived || phase === 'thankyou')
  const usingDefault = !shown && !showReceived

  const onFile = (file: File | undefined) => {
    if (!file || uploadsDisabled) return
    setPhase('uploading')
    setMessage('')
    setUploadedDataUrl(null)
    void (async () => {
      let prepared
      try {
        prepared = await prepareCouplePhoto(file)
      } catch (error) {
        setPhase('error')
        setMessage(
          error instanceof PhotoTooLargeError
            ? 'That photo is larger than 8 MB. Please choose a smaller one.'
            : "We couldn't read that photo. Please try a different one.",
        )
        return
      }

      replacePreview(prepared.previewUrl)

      const data = await blobToBase64(prepared.blob)
      const result = await uploadCouplePhoto(token, {
        filename: prepared.filename,
        mimeType: prepared.mimeType,
        data,
      })
      if (!result.ok) {
        setPhase('error')
        setMessage("We couldn't send that photo. Please try again.")
        return
      }
      if (result.photo.dataUrl) {
        setUploadedDataUrl(result.photo.dataUrl)
        void writeCachedPhoto(token, photoKeyFromSource(result.photo.url), result.photo.dataUrl)
      }
      setPhase('thankyou')
      setMessage('Photo received, thank you!')
    })()
  }

  const fileInput = (id: string) => (
    <input
      ref={inputRef}
      id={id}
      type="file"
      accept="image/*"
      disabled={phase === 'uploading' || uploadsDisabled}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        onFile(file)
      }}
    />
  )

  if (usingDefault) {
    const frameStyle = DEFAULT_COUPLE_PHOTO.src ? { backgroundImage: `url(${DEFAULT_COUPLE_PHOTO.src})` } : undefined
    return (
      <div className="planner-hero-wrap">
        <section className={`planner-hero is-request${DEFAULT_COUPLE_PHOTO.src ? ' has-photo-src' : ''}`} aria-label="Couple photo" style={frameStyle}>
          <div className="planner-photo-card">
            <h2>{DEFAULT_COUPLE_PHOTO.title}</h2>
            <p>{DEFAULT_COUPLE_PHOTO.body}</p>
            <label className={`planner-photo-add${phase === 'uploading' ? ' is-disabled' : ''}`}>
              {phase === 'uploading' ? 'Sending…' : DEFAULT_COUPLE_PHOTO.action}
              {fileInput('couple-default-photo')}
            </label>
          </div>
        </section>
        {phase === 'error' && (
          <p className="planner-photo__status planner-photo__status--error" role="alert">
            {message}
          </p>
        )}
        <header className="planner-welcome">
          <h1>{title}</h1>
          <p className="planner-subtitle">{SUBTITLE}</p>
          {meta && <p className="planner-meta">{meta}</p>}
          <p className="planner-lead">{LEAD}</p>
        </header>
      </div>
    )
  }

  if (shown) {
    return (
      <div className="planner-hero-wrap">
        <section className="planner-hero" aria-label="Couple photo">
          <img
            className="planner-hero__image"
            src={shown}
            alt="Photo of the couple"
            onError={() => {
              if (shown === localPreview) replacePreview(null)
              else setRejectedRemote(shown)
            }}
          />
          <div className="planner-hero__shade">
            <div className="planner-hero__copy">
              <h1>{title}</h1>
              <p className="planner-subtitle">{SUBTITLE}</p>
              {meta && <p className="planner-meta">{meta}</p>}
            </div>
          </div>
          <label className={`planner-hero__pick${phase === 'uploading' ? ' is-disabled' : ''}`}>
            <span className="sr-only">Change photo</span>
            {fileInput('couple-photo-file')}
          </label>
        </section>
        {phase === 'error' && (
          <p className="planner-photo__status planner-photo__status--error" role="alert">
            {message}
          </p>
        )}
        <p className="planner-lead">{LEAD}</p>
      </div>
    )
  }

  return (
    <>
      <header className="planner-welcome">
        <h1>{title}</h1>
        <p className="planner-subtitle">{SUBTITLE}</p>
        {meta && <p className="planner-meta">{meta}</p>}
        <p className="planner-lead">{LEAD}</p>
      </header>
      <section className="planner-section planner-photo" aria-labelledby="couple-photo-heading">
        <h2 id="couple-photo-heading">Couple photo request</h2>
        {phase === 'uploading' && <p className="planner-photo__status">Sending your photo…</p>}
        {phase === 'thankyou' && <p className="planner-photo__status">Photo received, thank you!</p>}
        {showReceived && phase !== 'thankyou' && <p className="planner-photo__status">Photo received</p>}
        {phase === 'error' && (
          <p className="planner-photo__status planner-photo__status--error" role="alert">
            {message}
          </p>
        )}
        <label className={`btn planner-photo__pick${phase === 'uploading' ? ' is-disabled' : ''}`}>
          {phase === 'uploading' ? 'Sending…' : 'Replace photo'}
          {fileInput('couple-photo-replace')}
        </label>
      </section>
    </>
  )
}
