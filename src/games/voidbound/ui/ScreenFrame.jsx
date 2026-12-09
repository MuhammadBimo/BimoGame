// Kerangka sub-layar menu: judul, tombol kembali, isi yang bisa digulir.
import { useEffect, useRef } from 'react'

export function ScreenFrame({ title, eyebrow, onBack, className = '', children, footer }) {
  const headingRef = useRef(null)
  // pembaca layar & keyboard langsung berada di layar baru
  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [])

  return (
    <section className={`vb-screen ${className}`} aria-labelledby="vb-screen-title">
      <header className="vb-screen-head">
        <button type="button" className="vb-back" onClick={onBack}>‹ BACK</button>
        <div>
          {eyebrow && <p className="vb-screen-eyebrow">{eyebrow}</p>}
          <h2 id="vb-screen-title" ref={headingRef} tabIndex={-1} className="vb-screen-title">{title}</h2>
        </div>
      </header>
      <div className="vb-screen-body">{children}</div>
      {footer && <footer className="vb-screen-foot">{footer}</footer>}
    </section>
  )
}
