import { createContext, useState, useEffect, useCallback, useContext as reactUseContext } from 'react'
import { AuthContext } from './AuthContext'
import { loadProgress, saveProgress as saveProgressDb, loadConcepts } from '../lib/progress'

export const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const auth = reactUseContext(AuthContext)
  const [progress, setProgress] = useState({})
  const [concepts, setConcepts] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!auth?.user?.id) {
      setConcepts([])
      setProgress({})
      setLoading(false)
      return
    }

    // Development fallback: static content without Supabase.
    if (auth.user.id.startsWith('dev-')) {
      setLoading(false)
      import('../content').then(m => {
        const BBALL = m.default
        const allConcepts = []
        BBALL.categories.forEach(cat => {
          cat.terms.forEach(term => {
            allConcepts.push({ id: term.en, type: 'term', category: cat.es, ...term })
          })
        })
        setConcepts(allConcepts)
      })
      return
    }

    let cancelled = false
    setLoading(true)

    const loadData = async () => {
      try {
        const [conceptsData, progressData] = await Promise.all([
          loadConcepts(auth.user.id),
          loadProgress(auth.user.id),
        ])
        if (cancelled) return

        setConcepts(conceptsData || [])
        const progressMap = {}
        ;(progressData || []).forEach(p => {
          progressMap[p.concept_id] = p
        })
        setProgress(progressMap)
      } catch (error) {
        if (!cancelled) console.error('Loading English Coach data error:', error)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadData()
    return () => { cancelled = true }
  }, [auth?.user?.id])

  const updateProgress = useCallback(
    async (conceptId, updated) => {
      if (!auth?.user?.id) return
      try {
        const saved = await saveProgressDb(auth.user.id, conceptId, updated)
        setProgress(prev => ({ ...prev, [conceptId]: saved || updated }))
      } catch (error) {
        console.error('Error saving progress:', error)
      }
    },
    [auth?.user?.id]
  )

  const getProgress = useCallback(
    (conceptId) => progress[conceptId] || {
      level: 0,
      streak: 0,
      attempts: 0,
      correct_count: 0,
      next_review: new Date().toISOString(),
    },
    [progress]
  )

  return (
    <ProgressContext.Provider value={{ progress, concepts, loading, updateProgress, getProgress }}>
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  const context = reactUseContext(ProgressContext)
  if (!context) throw new Error('useProgress must be used within ProgressProvider')
  return context
}
