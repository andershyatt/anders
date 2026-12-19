/** Sheet options only. A saved value that is no longer on the list stays visible until it is changed. */
export default function LeadSourceSelect({
  id,
  value,
  options,
  onChange,
  disabled = false,
}: {
  id: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const unavailable = options.length === 0
  const offList = value.trim() !== '' && !options.includes(value)
  return (
    <select id={id} value={value} disabled={unavailable || disabled} onChange={(event) => onChange(event.target.value)}>
      <option value="">{unavailable ? 'Lead sources unavailable' : 'Select a lead source'}</option>
      {offList && <option value={value}>{`${value} (not in list)`}</option>}
      {options.map((source) => (
        <option key={source} value={source}>
          {source}
        </option>
      ))}
    </select>
  )
}
