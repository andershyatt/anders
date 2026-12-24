import {
  coupleLabel,
  eventLine,
  leadCardLines,
  leadStageOf,
  nextStepFor,
  stageTone,
} from './leadStage'
import type { PipelineCouple } from './types'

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
    </div>
  )
}
