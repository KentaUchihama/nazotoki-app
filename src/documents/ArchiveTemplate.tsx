import { Landmark } from 'lucide-react'
import type { TemplateProps } from './DocumentViewer.tsx'

export function ArchiveTemplate({ doc, title, label, ruby }: TemplateProps) {
  const [subject, description] = doc.body.split('\n\n')
  return (
    <>
      <div className="archive-source">
        <Landmark size={20} />
        {label}
      </div>
      <div className="archive-title">
        <h2>{title}</h2>
        <strong>{doc.version}</strong>
      </div>
      <div className="transcript">
        {description ? (
          <>
            <h3>{ruby(subject)}</h3>
            {'\n\n'}
            <p>{ruby(description)}</p>
          </>
        ) : (
          <p>{ruby(subject)}</p>
        )}
      </div>
    </>
  )
}
