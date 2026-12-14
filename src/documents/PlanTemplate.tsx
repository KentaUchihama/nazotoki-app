import type { TemplateProps } from './DocumentViewer.tsx'

export function PlanTemplate({ doc, title, label, ruby }: TemplateProps) {
  const [outline, status, margin] = doc.body.split('\n\n')
  return (
    <>
      <div className="plan-label">{label}</div>
      <h2>{title}</h2>
      <div className="transcript">
        <p>{ruby(outline)}</p>
        {'\n\n'}
        <p className="plan-status">{ruby(status)}</p>
        {'\n\n'}
        <aside className="hand">{ruby(margin)}</aside>
      </div>
    </>
  )
}
