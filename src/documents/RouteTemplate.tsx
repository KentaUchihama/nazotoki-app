import { Fragment, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export function RouteTemplate({ stops }: { stops: { icon: LucideIcon; label: ReactNode }[] }) {
  return (
    <div className="freight-line">
      {stops.map(({ icon: Icon, label }, i) => (
        <Fragment key={i}>
          {i > 0 && <i />}
          <span>
            <Icon />
            {label}
          </span>
        </Fragment>
      ))}
    </div>
  )
}
