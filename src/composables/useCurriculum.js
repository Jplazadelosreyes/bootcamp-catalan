import { ref } from 'vue'

const curriculum = ref(null)
const loadingCurriculum = ref(false)
const curriculumError = ref(null)
const unitCache = new Map()
const refCache = new Map()

let curriculumPromise = null

export function useCurriculum() {
  async function loadCurriculum() {
    if (curriculum.value) return curriculum.value
    if (!curriculumPromise) {
      loadingCurriculum.value = true
      curriculumError.value = null
      curriculumPromise = fetch(`${import.meta.env.BASE_URL}data/curriculum.json`)
        .then((res) => {
          if (!res.ok) throw new Error('No se pudo cargar curriculum.json')
          return res.json()
        })
        .then((data) => {
          curriculum.value = data
          return data
        })
        .catch((err) => {
          curriculumError.value = err.message
          curriculumPromise = null
          throw err
        })
        .finally(() => {
          loadingCurriculum.value = false
        })
    }
    return curriculumPromise
  }

  async function loadUnit(unitId) {
    if (unitCache.has(unitId)) return unitCache.get(unitId)
    const curr = await loadCurriculum()
    const allUnits = curr.levels.flatMap((l) => l.units || [])
    const meta = allUnits.find((u) => u.id === unitId)
    if (!meta) throw new Error(`Unidad "${unitId}" no encontrada en el índice.`)

    const res = await fetch(`${import.meta.env.BASE_URL}${meta.file}`)
    if (!res.ok) throw new Error(`No se pudo cargar ${meta.file}`)
    const data = await res.json()
    unitCache.set(unitId, data)
    return data
  }

  async function loadReference(name) {
    if (refCache.has(name)) return refCache.get(name)
    const res = await fetch(`${import.meta.env.BASE_URL}data/reference/${name}.json`)
    if (!res.ok) throw new Error(`No se pudo cargar referencia ${name}`)
    const data = await res.json()
    refCache.set(name, data)
    return data
  }

  function getAdjacentUnits(unitId) {
    if (!curriculum.value) return { prev: null, next: null }
    const allUnits = curriculum.value.levels.flatMap((l) => l.units || [])
    const idx = allUnits.findIndex((u) => u.id === unitId)
    if (idx === -1) return { prev: null, next: null }
    return {
      prev: idx > 0 ? allUnits[idx - 1] : null,
      next: idx < allUnits.length - 1 ? allUnits[idx + 1] : null,
    }
  }

  return {
    curriculum,
    loadingCurriculum,
    curriculumError,
    loadCurriculum,
    loadUnit,
    loadReference,
    getAdjacentUnits,
  }
}
