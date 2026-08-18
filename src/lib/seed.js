import { supabase } from './supabase'
import BBALL from '../content'

const CONCEPTS_TABLE = 'ec_concepts'

export async function seedConcepts() {
  const concepts = []

  BBALL.categories.forEach((cat) => {
    cat.terms.forEach((term) => {
      concepts.push({
        user_id: null,
        type: 'term',
        category: cat.es,
        en: term.en,
        es: term.es,
        say: term.say || '',
        note: term.note || null,
        status: 'approved',
      })
    })
  })

  BBALL.phraseGroups.forEach((group) => {
    group.items.forEach((item) => {
      concepts.push({
        user_id: null,
        type: 'phrase',
        category: group.es,
        en: item.en,
        es: item.es,
        say: item.say || '',
        note: null,
        status: 'approved',
      })
    })
  })

  BBALL.drills.forEach((drill) => {
    concepts.push({
      user_id: null,
      type: 'drill',
      category: 'Ejercicios',
      en: drill.en,
      es: drill.es,
      say: '',
      note: drill.meta,
      status: 'approved',
    })
  })

  // Base content already exists in production. This seed is only a fallback
  // for fresh environments; ignore duplicates if the schema has a matching key.
  const { error } = await supabase
    .from(CONCEPTS_TABLE)
    .upsert(concepts, { onConflict: 'en' })

  if (error) {
    console.warn('Seed skipped:', error.message)
    return 0
  }

  return concepts.length
}
