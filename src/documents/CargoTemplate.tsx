import { Fragment } from 'react'
import type { TemplateProps } from './DocumentViewer.tsx'

// Full-width spaces separate columns and also occur within the destination field.
// Keep the original separators in the transcript without printing empty columns.
function fieldsFor(row: string, manifest: boolean) {
  const parts = row.split(/(　+)/)
  const start = manifest ? 4 : 2
  return [...parts.slice(0, start), parts.slice(start).join('')]
}

export function CargoTemplate({ id, doc, label, title, ruby }: TemplateProps) {
  const sections = doc.body.split('\n\n')
  const note = sections.pop()!
  const list = id === 'manifest'
  return (
    <>
      <h2>{title}</h2>
      <div className="cargo-date">{label}</div>
      <div className="transcript">
        <div className="ledger-scroll" tabIndex={0} role="region" aria-label={doc.title}>
          {sections.map((section, index) => (
            <Fragment key={index}>
              {index > 0 && '\n\n'}
              <table>
                <tbody>
                  {section.split('\n').map((row, r) => {
                    const fields = fieldsFor(row, list)
                    return (
                      <tr key={r}>
                        {fields.map((value, c) => {
                          if (c % 2) return null
                          const Cell = !list && c === 0 ? 'th' : 'td'
                          return (
                            <Cell key={c} scope={Cell === 'th' ? 'row' : undefined}>
                              {r > 0 && c === 0 && '\n'}
                              {ruby(value)}
                              {fields[c + 1] && <span hidden>{fields[c + 1]}</span>}
                            </Cell>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </Fragment>
          ))}
        </div>
        {'\n\n'}
        <p>{ruby(note)}</p>
      </div>
    </>
  )
}
