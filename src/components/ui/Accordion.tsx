import { useId, useState } from 'react'

export interface AccordionItem {
  q: string
  a: string
}

export function Accordion({ items, defaultOpen = 0 }: { items: AccordionItem[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen)
  const base = useId()

  return (
    <div className="accordion">
      {items.map((item, i) => {
        const isOpen = open === i
        const buttonId = `${base}-trigger-${i}`
        const panelId = `${base}-panel-${i}`
        return (
          <div className="accordion__item" key={item.q}>
            <button
              type="button"
              id={buttonId}
              className="accordion__trigger"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span className="accordion__index" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{item.q}</h3>
              <span className="accordion__icon" aria-hidden="true" />
            </button>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              className={`accordion__panel ${isOpen ? 'is-open' : ''}`}
            >
              <div className="accordion__inner">
                <p>{item.a}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
