import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ListingQuery } from '@/api/listings'
import type { Listing, Paginated, PaginationMeta } from '@/types'
import { getApiErrorMessage } from '@/utils/errors'
import { lastPageFromMeta, normalizeList, pageFromMeta } from '@/utils/pagination'

type FetchFn = (params?: ListingQuery) => Promise<Paginated<Listing> | Listing[]>

export function useListingSearch(fetchFn: FetchFn, defaults: Partial<ListingQuery> = {}) {
  const route = useRoute()
  const router = useRouter()

  const items = ref<Listing[]>([])
  const meta = ref<PaginationMeta>({})
  const loading = ref(false)
  const error = ref<string | null>(null)
  const filtersOpen = ref(false)

  const search = ref('')
  const location = ref('')
  const workMode = ref('')
  const experienceMin = ref('')
  const experienceMax = ref('')
  const salaryMin = ref('')
  const salaryMax = ref('')
  const stipendMin = ref('')
  const stipendMax = ref('')
  const durationMonths = ref('')
  const paid = ref('')
  const postedWithin = ref('')
  const sortBy = ref(defaults.sortBy || 'published_at')
  const sortOrder = ref(defaults.sortOrder || 'desc')
  const page = ref(1)

  let requestId = 0
  let searchTimer: ReturnType<typeof setTimeout> | null = null
  let syncingFromUrl = false

  function readFromQuery() {
    syncingFromUrl = true
    const q = route.query
    search.value = typeof q.search === 'string' ? q.search : ''
    location.value = typeof q.location === 'string' ? q.location : ''
    workMode.value = typeof q.workMode === 'string' ? q.workMode : ''
    experienceMin.value = typeof q.experienceMin === 'string' ? q.experienceMin : ''
    experienceMax.value = typeof q.experienceMax === 'string' ? q.experienceMax : ''
    salaryMin.value = typeof q.salaryMin === 'string' ? q.salaryMin : ''
    salaryMax.value = typeof q.salaryMax === 'string' ? q.salaryMax : ''
    stipendMin.value = typeof q.stipendMin === 'string' ? q.stipendMin : ''
    stipendMax.value = typeof q.stipendMax === 'string' ? q.stipendMax : ''
    durationMonths.value = typeof q.durationMonths === 'string' ? q.durationMonths : ''
    paid.value = typeof q.paid === 'string' ? q.paid : ''
    postedWithin.value = typeof q.postedWithin === 'string' ? q.postedWithin : ''
    sortBy.value = typeof q.sortBy === 'string' ? q.sortBy : defaults.sortBy || 'published_at'
    sortOrder.value = typeof q.sortOrder === 'string' ? q.sortOrder : defaults.sortOrder || 'desc'
    page.value = q.page ? Number(q.page) || 1 : 1
    syncingFromUrl = false
  }

  function toParams(): ListingQuery {
    const params: ListingQuery = {
      page: page.value,
      sortBy: sortBy.value || 'published_at',
      sortOrder: (sortOrder.value as 'asc' | 'desc') || 'desc',
    }
    if (search.value.trim()) params.search = search.value.trim()
    if (location.value.trim()) params.location = location.value.trim()
    if (workMode.value) params.workMode = workMode.value
    if (experienceMin.value !== '') params.experienceMin = Number(experienceMin.value)
    if (experienceMax.value !== '') params.experienceMax = Number(experienceMax.value)
    if (salaryMin.value !== '') params.salaryMin = Number(salaryMin.value)
    if (salaryMax.value !== '') params.salaryMax = Number(salaryMax.value)
    if (stipendMin.value !== '') params.stipendMin = Number(stipendMin.value)
    if (stipendMax.value !== '') params.stipendMax = Number(stipendMax.value)
    if (durationMonths.value !== '') params.durationMonths = Number(durationMonths.value)
    if (paid.value) params.paid = paid.value
    if (postedWithin.value) params.postedWithin = postedWithin.value
    return params
  }

  async function syncUrl() {
    if (syncingFromUrl) return
    const params = toParams()
    const query: Record<string, string> = {}
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue
      if (key === 'page' && Number(value) === 1) continue
      if (key === 'sortBy' && value === 'published_at') continue
      if (key === 'sortOrder' && value === 'desc') continue
      query[key] = String(value)
    }
    await router.replace({ query })
  }

  async function load() {
    const id = ++requestId
    loading.value = true
    error.value = null
    try {
      const payload = await fetchFn(toParams())
      if (id !== requestId) return
      const normalized = normalizeList<Listing>(payload)
      items.value = normalized.items
      meta.value = normalized.meta
      page.value = pageFromMeta(normalized.meta, page.value)
    } catch (err) {
      if (id !== requestId) return
      error.value = getApiErrorMessage(err, 'Unable to load listings')
      items.value = []
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  async function refresh() {
    await syncUrl()
    await load()
  }

  function scheduleSearchReload() {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      page.value = 1
      void refresh()
    }, 350)
  }

  function applyFilters() {
    page.value = 1
    void refresh()
    filtersOpen.value = false
  }

  function clearAll() {
    search.value = ''
    location.value = ''
    workMode.value = ''
    experienceMin.value = ''
    experienceMax.value = ''
    salaryMin.value = ''
    salaryMax.value = ''
    stipendMin.value = ''
    stipendMax.value = ''
    durationMonths.value = ''
    paid.value = ''
    postedWithin.value = ''
    sortBy.value = defaults.sortBy || 'published_at'
    sortOrder.value = defaults.sortOrder || 'desc'
    page.value = 1
    void refresh()
  }

  function setPage(next: number) {
    page.value = next
    void refresh()
  }

  const total = computed(() => meta.value.total ?? items.value.length)
  const lastPage = computed(() => lastPageFromMeta(meta.value, 1))

  const chips = computed(() => {
    const list: { key: string; label: string }[] = []
    if (search.value.trim()) list.push({ key: 'search', label: `Search: ${search.value.trim()}` })
    if (location.value.trim()) list.push({ key: 'location', label: `Location: ${location.value.trim()}` })
    if (workMode.value) list.push({ key: 'workMode', label: `Mode: ${workMode.value}` })
    if (experienceMin.value !== '') list.push({ key: 'experienceMin', label: `Exp min: ${experienceMin.value}` })
    if (experienceMax.value !== '') list.push({ key: 'experienceMax', label: `Exp max: ${experienceMax.value}` })
    if (salaryMin.value !== '') list.push({ key: 'salaryMin', label: `Salary min: ${salaryMin.value}` })
    if (salaryMax.value !== '') list.push({ key: 'salaryMax', label: `Salary max: ${salaryMax.value}` })
    if (stipendMin.value !== '') list.push({ key: 'stipendMin', label: `Stipend min: ${stipendMin.value}` })
    if (stipendMax.value !== '') list.push({ key: 'stipendMax', label: `Stipend max: ${stipendMax.value}` })
    if (durationMonths.value !== '') list.push({ key: 'durationMonths', label: `Duration: ${durationMonths.value} mo` })
    if (paid.value === 'true') list.push({ key: 'paid', label: 'Paid' })
    if (paid.value === 'false') list.push({ key: 'paid', label: 'Unpaid' })
    if (postedWithin.value) list.push({ key: 'postedWithin', label: `Posted: ${postedWithin.value}` })
    return list
  })

  function removeChip(key: string) {
    const map: Record<string, () => void> = {
      search: () => (search.value = ''),
      location: () => (location.value = ''),
      workMode: () => (workMode.value = ''),
      experienceMin: () => (experienceMin.value = ''),
      experienceMax: () => (experienceMax.value = ''),
      salaryMin: () => (salaryMin.value = ''),
      salaryMax: () => (salaryMax.value = ''),
      stipendMin: () => (stipendMin.value = ''),
      stipendMax: () => (stipendMax.value = ''),
      durationMonths: () => (durationMonths.value = ''),
      paid: () => (paid.value = ''),
      postedWithin: () => (postedWithin.value = ''),
    }
    map[key]?.()
    page.value = 1
    void refresh()
  }

  onMounted(() => {
    readFromQuery()
    void load()
  })

  watch(
    () => route.query,
    () => {
      if (syncingFromUrl) return
      readFromQuery()
      void load()
    },
  )

  watch(search, () => {
    if (syncingFromUrl) return
    scheduleSearchReload()
  })

  return {
    items,
    meta,
    loading,
    error,
    filtersOpen,
    search,
    location,
    workMode,
    experienceMin,
    experienceMax,
    salaryMin,
    salaryMax,
    stipendMin,
    stipendMax,
    durationMonths,
    paid,
    postedWithin,
    sortBy,
    sortOrder,
    page,
    total,
    lastPage,
    chips,
    load,
    applyFilters,
    clearAll,
    setPage,
    removeChip,
    refresh,
  }
}
