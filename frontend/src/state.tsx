/* eslint-disable react-refresh/only-export-components -- context module exports its provider, hook and theme helpers together */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import type { Analysis, Meta } from './types'

export type Theme = 'light' | 'dark'

const KEYS = {
  theme: 'auditor_theme',
  active: 'auditor_active_analysis',
  simulate: 'auditor_simulate_ai',
  reviewer: 'auditor_reviewer',
}

export const readTheme = (): Theme => (localStorage.getItem(KEYS.theme) === 'dark' ? 'dark' : 'light')

export function applyTheme(t: Theme) {
  document.documentElement.classList.toggle('dark', t === 'dark')
  document.documentElement.style.colorScheme = t
}

interface AppState {
  meta: Meta | null
  metaError: string
  theme: Theme
  setTheme: (t: Theme) => void
  activeId: string | null
  setActiveId: (id: string | null) => void
  analysis: Analysis | null
  analysisLoading: boolean
  analysisError: string
  reloadAnalysis: () => Promise<void>
  simulateAi: boolean
  setSimulateAi: (v: boolean) => void
  reviewer: string
  setReviewer: (v: string) => void
  notice: string
  clearNotice: () => void
}

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [metaError, setMetaError] = useState('')
  const [theme, setThemeState] = useState<Theme>(readTheme)
  const [activeId, setActiveState] = useState<string | null>(localStorage.getItem(KEYS.active))
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [analysisLoading, setLoading] = useState(false)
  const [analysisError, setAnalysisError] = useState('')
  const [simulateAi, setSim] = useState(localStorage.getItem(KEYS.simulate) === 'true')
  const [reviewer, setRev] = useState(localStorage.getItem(KEYS.reviewer) ?? '')
  const [notice, setNotice] = useState('')
  const clearNotice = useCallback(() => setNotice(''), [])

  useEffect(() => { api.meta().then(setMeta).catch((e) => setMetaError(e.message)) }, [])
  useEffect(() => { applyTheme(theme) }, [theme])

  const setTheme = useCallback((t: Theme) => { localStorage.setItem(KEYS.theme, t); setThemeState(t) }, [])
  const setActiveId = useCallback((id: string | null) => {
    if (id) localStorage.setItem(KEYS.active, id)
    else localStorage.removeItem(KEYS.active)
    setActiveState(id)
  }, [])
  const setSimulateAi = useCallback((v: boolean) => { localStorage.setItem(KEYS.simulate, String(v)); setSim(v) }, [])
  const setReviewer = useCallback((v: string) => { localStorage.setItem(KEYS.reviewer, v); setRev(v) }, [])

  const reloadAnalysis = useCallback(async () => {
    if (!activeId) { setAnalysis(null); setAnalysisError(''); return }
    setLoading(true); setAnalysisError('')
    try {
      setAnalysis(await api.analysis(activeId))
    } catch (e) {
      const err = e as { status?: number; message: string }
      if (err.status === 404) {
        localStorage.removeItem(KEYS.active); setActiveState(null); setAnalysis(null)
        setNotice('The selected analysis was not found (it may have been deleted). Choose another one or load a demo scenario.')
      }
      else setAnalysisError(err.message)
    } finally { setLoading(false) }
  }, [activeId])

  useEffect(() => { setAnalysis(null); reloadAnalysis() }, [reloadAnalysis])

  return (
    <Ctx.Provider value={{ meta, metaError, theme, setTheme, activeId, setActiveId, analysis, analysisLoading, analysisError, reloadAnalysis, simulateAi, setSimulateAi, reviewer, setReviewer, notice, clearNotice }}>
      {children}
    </Ctx.Provider>
  )
}

export function useApp() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useApp outside AppProvider')
  return c
}
