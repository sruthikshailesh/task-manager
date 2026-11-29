import { useEffect } from 'react'

type ConfirmDialogProps = {
  open: boolean
  message: string
  onConfirm: () => void
  onCancel: () => void
  pending?: boolean
  error?: string | null
}

export default function ConfirmDialog({
  open,
  message,
  onConfirm,
  onCancel,
  pending = false,
  error = null,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !pending) onCancel()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, pending, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/40 px-4 py-4 backdrop-blur-sm motion-safe:animate-overlay-in"
      onClick={() => {
        if (!pending) onCancel()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Confirm deletion"
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-xl motion-safe:animate-dialog-in sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="break-words text-ink">{message}</p>
        {error ? <p className="mt-3 break-words text-sm text-danger">{error}</p> : null}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="min-h-11 w-full rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending}
            className="min-h-11 w-full rounded-lg bg-danger px-4 text-sm font-semibold text-white shadow-sm hover:opacity-90 motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto"
          >
            {pending ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}
