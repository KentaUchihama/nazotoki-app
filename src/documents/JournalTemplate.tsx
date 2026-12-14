import { Fragment } from 'react'
import type { TemplateProps } from './DocumentViewer.tsx'

export function JournalTemplate({ doc, label, title, ruby }: TemplateProps) {
  return (
    <>
      <h2>{title}</h2>
      <div className="journal-date">{label}</div>
      <div className="transcript">
        {doc.body.split('\n\n').map((entry, i) => {
          const [source, ...lines] = entry.split('\n')
          return (
            <Fragment key={i}>
              {i > 0 && '\n\n'}
              <section>
                <h3>{ruby(source)}</h3>
                {lines.map((line, j) => (
                  <p key={j}>
                    {'\n'}
                    {ruby(line)}
                  </p>
                ))}
              </section>
            </Fragment>
          )
        })}
      </div>
    </>
  )
}
