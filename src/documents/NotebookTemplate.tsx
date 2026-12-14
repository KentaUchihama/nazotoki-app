import { Fragment } from 'react'
import type { TemplateProps } from './DocumentViewer.tsx'

export function NotebookTemplate({ doc, title, label, ruby }: TemplateProps) {
  return (
    <>
      <h2>{title}</h2>
      <div className="notebook-date">{label}</div>
      <div className="transcript">
        {doc.body.split('\n\n').map((paragraph, i) => (
          <Fragment key={i}>
            {i > 0 && '\n\n'}
            <p>{ruby(paragraph)}</p>
          </Fragment>
        ))}
      </div>
    </>
  )
}
