import { createContext } from 'react'

export type ToastKind = 'success' | 'error'
export interface ToastItem { id: number; message: string; kind: ToastKind }
export interface ToastContextValue { toast: (message: string, kind?: ToastKind) => void }
export const ToastContext = createContext<ToastContextValue | null>(null)
