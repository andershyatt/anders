import { VENUE_FAQ_INTRO, VENUE_FAQ_TITLE, venueFaqAnswers } from './venueFaq'

export default function VenueFaq({
  eventType,
  startTime,
  team,
}: {
  eventType: string
  startTime: string
  team: string
}) {
  const answers = venueFaqAnswers({ eventType, startTime, team })
  return (
    <section className="planner-venue-faq" aria-label={VENUE_FAQ_TITLE}>
      <h3>{VENUE_FAQ_TITLE}</h3>
      <p className="planner-venue-faq__intro">{VENUE_FAQ_INTRO}</p>
      <dl>
        <div>
          <dt>Arrival time</dt>
          <dd>{answers.arrival}</dd>
        </div>
        <div>
          <dt>Certificate of insurance</dt>
          <dd>{answers.coi}</dd>
        </div>
        <div>
          <dt>Do you need a table?</dt>
          <dd>{answers.table}</dd>
        </div>
        <div>
          <dt>Dietary restrictions or allergies</dt>
          <dd>
            <ul>
              {answers.dietary.map((person) => (
                <li key={person.name}>
                  {person.name}: {person.note}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>
    </section>
  )
}
