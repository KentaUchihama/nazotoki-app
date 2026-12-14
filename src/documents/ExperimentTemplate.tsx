import { Fragment } from 'react'
import type { TemplateProps } from './DocumentViewer.tsx'

export function ExperimentTemplate({ doc, label, title, ruby }: TemplateProps) {
  return (
    <>
      <div className="experiment-source">{label}</div>
      <h2>{title}</h2>
      <div className="transcript">
        {doc.body.split('\n\n').map((entry, i) => {
          const [date, ...lines] = entry.split('\n')
          return (
            <Fragment key={i}>
              {i > 0 && '\n\n'}
              {entry.startsWith('「') ? (
                <blockquote>{ruby(entry)}</blockquote>
              ) : (
                <section>
                  <h3>{ruby(date)}</h3>
                  {'\n'}
                  <p>{ruby(lines.join('\n'))}</p>
                </section>
              )}
            </Fragment>
          )
        })}
      </div>
    </>
  )
}
