import { Postmark } from '../Ornament.tsx'
import { SignalTable } from '../cargo/Signal.tsx'
import { signalCaption } from '../materials.ts'
import { postmarkRoute } from '../q01Geometry.ts'
import type { TemplateProps } from './DocumentViewer.tsx'

export function LetterTemplate({ id, doc, title, label, ruby }: TemplateProps) {
  const signature = doc.body.lastIndexOf('\n\n')
  const [letter, closing] = doc.body.slice(0, signature).split(signalCaption)
  return (
    <>
      <h2>{title}</h2>
      {id === 'last' && <div className="archive-credit">{label}</div>}
      <div className="stationery">
        {id === 'first' && <Postmark route={postmarkRoute} />}
        {id !== 'last' && <div className="letter-date">{label}</div>}
        <div className="transcript">
          {ruby(letter)}
          {closing && (
            <>
              <SignalTable />
              {ruby(closing)}
            </>
          )}
          {'\n\n'}
          <span className="autograph">{ruby(doc.body.slice(signature + 2))}</span>
        </div>
      </div>
    </>
  )
}
