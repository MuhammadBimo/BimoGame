import { useEffect, useId, useRef } from 'react'

// <dialog> bawaan: fokus terkunci dan Escape menutup tanpa kode tambahan.
export function Modal({ open, title, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className="modal" aria-labelledby={titleId} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <h2 id={titleId} className="text-xl">{title}</h2>
      {open && children}
    </dialog>
  )
}
