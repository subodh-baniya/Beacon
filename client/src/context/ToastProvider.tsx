import { useCallback, useState, type ReactNode } from 'react'
import { Check, CircleAlert, X } from 'lucide-react'
import { ToastContext, type ToastItem } from './toast-context'

type ToastKind = 'success' | 'error'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random()
    setItems((current) => [...current, { id, message, kind }])
    window.setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), 4500)
  }, [])

  return <ToastContext.Provider value={{ toast }}>
    {children}
    <div aria-live="polite" aria-atomic="false" className="fixed right-4 top-4 z-100 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2">
      {items.map((item) => <div key={item.id} role={item.kind === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-lg ${item.kind === 'error' ? 'border-rose-200 text-rose-800' : 'border-emerald-200 text-emerald-900'}`}>
        {item.kind === 'error' ? <CircleAlert size={18} className="mt-0.5 shrink-0" /> : <Check size={18} className="mt-0.5 shrink-0" />}
        <span className="min-w-0 flex-1">{item.message}</span>
        <button type="button" aria-label="Dismiss notification" onClick={() => setItems((current) => current.filter((toastItem) => toastItem.id !== item.id))}><X size={16} /></button>
      </div>)}
    </div>
  </ToastContext.Provider>
}
