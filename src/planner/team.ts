/** Couple-facing team lines: names and roles only. Pay and paid flags stay off the planner. */
export function plannerTeamLines(team: string): string[] {
  return team
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .filter((line) => !/^\$?\d/.test(line) && !/\b(paid|unpaid|pay)\b\s*[:$]/i.test(line))
}

export function plannerTeamText(parts: {
  team?: string | null
  booked?: string | null
  fieldBooked?: string | null
}): string {
  const team = (parts.team ?? '').trim()
  if (team) return plannerTeamLines(team).join('\n')
  const booked = (parts.booked ?? '').trim()
  if (booked) return plannerTeamLines(booked).join('\n')
  return plannerTeamLines(parts.fieldBooked ?? '').join('\n')
}

export function plannerLoadHasTeam(result: {
  team?: string | null
  basics?: { booked?: string | null } | null
  fields?: Record<string, unknown> | null
}): boolean {
  const field = result.fields?.['Who did you book?']
  return Boolean(
    plannerTeamText({
      team: result.team,
      booked: result.basics?.booked,
      fieldBooked: typeof field === 'string' ? field : '',
    }),
  )
}
