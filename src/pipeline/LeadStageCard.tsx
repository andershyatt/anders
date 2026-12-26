import { useState } from 'react'
import { brochureLink } from '../planner/config'
import {
  coupleLabel,
  eventLine,
  leadCardLines,
  leadStageOf,
  nextStepFor,
  showsBrochureLink,
  stageTone,
} from './leadStage'
import type { PipelineCouple } from './types'

function CopyBrochureLink({ token }: { token: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="pipeline-pill pipeline-brochure-link"
      onClick={() => {
        void navigator.clipboard.writeText(brochureLink(token)).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        })
      }}
    >
      {copied ? 'Copied!' : 'Copy Brochure Link'}
    </button>
  )
}

export default function LeadStageCard({
  couple,
  collapsed,
}: {
  couple: PipelineCouple
  collapsed: boolean
}) {
  const stage = leadStageOf(couple.bookingStatus)
  const tone = stageTone(stage)
  const lines = leadCardLines(couple)
  return (
    <div className={`pipeline-lead-card${stage === 'Archive' ? ' is-archive' : ''}${collapsed ? ' is-collapsed' : ''}`}>
      <span className={`pipeline-lead-card__stage is-${tone}`}>{stage}</span>
      <h2>{coupleLabel(couple)}</h2>
      <p className="pipeline-lead-card__event">{eventLine(couple)}</p>
      <ul className="pipeline-lead-card__lines">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="pipeline-lead-card__next">
        {stage === 'Archive' ? nextStepFor(stage) : `Next: ${nextStepFor(stage)}`}
      </p>
      {showsBrochureLink(stage) && couple.token ? (
        <div className="pipeline-lead-card__copy">
          <CopyBrochureLink token={couple.token} />
        </div>
      ) : null}
    </div>
  )
}
