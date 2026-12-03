import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

// Native <dialog> modal adhering to modern-web-guidance (dialog)
export default function Modal({ open, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onClose?.()
    }
    dialog.addEventListener('close', handleClose)

    // Graceful light-dismiss fallback where HTMLDialogElement.closedBy is unsupported (e.g., Safari)
    let pressedOutside = false
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onPointerDown = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e)
      }
    }
    const onPointerUp = (e) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dialog.close()
      }
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [onClose])

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} {...{ closedby: 'any' }}>
      <div className={`w-full ${maxWidth} mx-auto rounded-2xl bg-white shadow-2xl border border-stone-200 overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-100 bg-forest-50/70">
          <h1 id={titleId} className="text-lg font-bold text-forest-950 font-display">
            {title}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/70 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 max-h-[75vh] overflow-y-auto">{children}</div>
      </div>
    </dialog>
  )
}
