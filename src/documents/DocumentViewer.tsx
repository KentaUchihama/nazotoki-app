import { useState, type ComponentType, type ReactNode } from 'react'
import { Maximize2, Minimize2, Minus, Plus, ALargeSmall } from 'lucide-react'
import type { DocumentTemplate, Doc, Material } from '../materials.ts'
import { LetterTemplate } from './LetterTemplate.tsx'
import { NewspaperTemplate } from './NewspaperTemplate.tsx'
import { NotebookTemplate } from './NotebookTemplate.tsx'
import { ArchiveTemplate } from './ArchiveTemplate.tsx'
import { PlanTemplate } from './PlanTemplate.tsx'
import { JournalTemplate } from './JournalTemplate.tsx'
import { CargoTemplate } from './CargoTemplate.tsx'
import { ExperimentTemplate } from './ExperimentTemplate.tsx'
import { BlueprintTemplate } from './BlueprintTemplate.tsx'
import './documents.css'

export type TemplateProps = {
  id: Doc
  doc: Material
  label: ReactNode
  title: ReactNode
  ruby: (text: string) => ReactNode
  drawing?: ReactNode
}

export const templates: Record<DocumentTemplate, ComponentType<TemplateProps>> = {
  letter: LetterTemplate,
  press: NewspaperTemplate,
  notebook: NotebookTemplate,
  archive: ArchiveTemplate,
  plan: PlanTemplate,
  journal: JournalTemplate,
  route: BlueprintTemplate,
  cargo: CargoTemplate,
  experiment: ExperimentTemplate,
  blueprint: BlueprintTemplate,
}

export function DocumentViewer({ doc, children }: { doc: Material; children: ReactNode }) {
  const [expanded, expand] = useState(false)
  const [horizontal, setHorizontal] = useState(false)
  const [size, resize] = useState(0)
  const viewLabel = expanded ? '元の大きさに戻す' : '全画面表示'
  return (
    <div className="document-viewer" data-expanded={expanded}>
      <div className="reading-tools" role="group" aria-label="資料の表示設定">
        <button aria-label="文字を小さく" disabled={size === 0} onClick={() => resize(size - 1)}>
          <Minus size={18} />
        </button>
        <button aria-label="文字サイズを標準に戻す" onClick={() => resize(0)}>
          {size === 0 ? <ALargeSmall size={23} /> : <span>{100 + size * 25}%</span>}
        </button>
        <button aria-label="文字を大きく" disabled={size === 2} onClick={() => resize(size + 1)}>
          <Plus size={18} />
        </button>
        {doc.template === 'press' && (
          <button className="writing-mode" onClick={() => setHorizontal(!horizontal)}>
            {horizontal ? '縦書き' : '横書き'}
          </button>
        )}
        <button aria-label={viewLabel} title={viewLabel} onClick={() => expand(!expanded)}>
          {expanded ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
        </button>
      </div>
      <div className="document-desk" data-horizontal={horizontal} style={{ fontSize: 16 + 4 * size }}>
        {children}
      </div>
    </div>
  )
}
