import type { TemplateProps } from './DocumentViewer.tsx'

// A drawing and its annotations must come from approved source material.
export function BlueprintTemplate({ doc, title, label, ruby, drawing }: TemplateProps) {
  return (
    <>
      <h2>{title}</h2>
      <div className="draft-label">{label}</div>
      {drawing && (
        <div className="draft-drawing" tabIndex={0} role="region" aria-label={doc.title}>
          {drawing}
        </div>
      )}
      <div className="transcript">{ruby(doc.body)}</div>
    </>
  )
}
