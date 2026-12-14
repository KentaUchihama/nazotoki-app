import type { TemplateProps } from './DocumentViewer.tsx'

export function NewspaperTemplate({ doc, title, label, ruby }: TemplateProps) {
  const [headlines, lead, ...article] = doc.body.split('\n\n')
  const [headline, subtitle] = headlines.split('\n')
  return (
    <>
      <div className="masthead">
        <h2>{title}</h2>
        <div>{label}</div>
      </div>
      <div className="transcript">
        <div className="news-lead">
          <h3>
            {ruby(headline)}
            {'\n'}
            <span>{ruby(subtitle)}</span>
          </h3>
          {'\n\n'}
          <p>{ruby(lead)}</p>
        </div>
        {'\n\n'}
        <div className="news-story">{ruby(article.join('\n\n'))}</div>
      </div>
    </>
  )
}
