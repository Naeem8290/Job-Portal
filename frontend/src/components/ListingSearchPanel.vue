<script setup lang="ts">
defineProps<{
  variant: 'job' | 'internship'
  search: string
  location: string
  workMode: string
  experienceMin: string
  experienceMax: string
  salaryMin: string
  salaryMax: string
  stipendMin: string
  stipendMax: string
  durationMonths: string
  paid: string
  postedWithin: string
  sortBy: string
  sortOrder: string
  filtersOpen: boolean
  chips: { key: string; label: string }[]
  total: number
  loading: boolean
}>()

const emit = defineEmits<{
  'update:search': [value: string]
  'update:location': [value: string]
  'update:workMode': [value: string]
  'update:experienceMin': [value: string]
  'update:experienceMax': [value: string]
  'update:salaryMin': [value: string]
  'update:salaryMax': [value: string]
  'update:stipendMin': [value: string]
  'update:stipendMax': [value: string]
  'update:durationMonths': [value: string]
  'update:paid': [value: string]
  'update:postedWithin': [value: string]
  'update:sortBy': [value: string]
  'update:sortOrder': [value: string]
  'update:filtersOpen': [value: boolean]
  apply: []
  clear: []
  removeChip: [key: string]
}>()
</script>

<template>
  <div class="listing-search">
    <div class="toolbar card">
      <label class="grow">
        Search
        <input
          :value="search"
          type="search"
          placeholder="Title, skill, or company…"
          aria-label="Search listings"
          @input="emit('update:search', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <label>
        Sort by
        <select
          :value="sortBy"
          aria-label="Sort by"
          @change="emit('update:sortBy', ($event.target as HTMLSelectElement).value); emit('apply')"
        >
          <option value="published_at">Date posted</option>
          <option value="title">Title</option>
          <option v-if="variant === 'job'" value="salary_max">Salary (high field)</option>
          <option v-if="variant === 'job'" value="salary_min">Salary (low field)</option>
          <option v-if="variant === 'internship'" value="stipend_max">Stipend (high)</option>
          <option v-if="variant === 'internship'" value="stipend_min">Stipend (low)</option>
          <option value="experience_min">Experience</option>
          <option v-if="variant === 'internship'" value="duration_months">Duration</option>
        </select>
      </label>
      <label>
        Order
        <select
          :value="sortOrder"
          aria-label="Sort order"
          @change="emit('update:sortOrder', ($event.target as HTMLSelectElement).value); emit('apply')"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </label>
      <button type="button" class="btn btn-ghost filters-toggle" @click="emit('update:filtersOpen', !filtersOpen)">
        {{ filtersOpen ? 'Hide filters' : 'Filters' }}
      </button>
    </div>

    <div class="layout">
      <aside class="filters card" :class="{ open: filtersOpen }" aria-label="Listing filters">
        <h2 class="filters-title">Filters</h2>
        <label>
          Location
          <input
            :value="location"
            type="text"
            placeholder="City or state"
            @input="emit('update:location', ($event.target as HTMLInputElement).value)"
          />
        </label>
        <label>
          Work mode
          <select :value="workMode" @change="emit('update:workMode', ($event.target as HTMLSelectElement).value)">
            <option value="">Any</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>
        </label>
        <div class="row">
          <label>
            Exp min
            <input
              :value="experienceMin"
              type="number"
              min="0"
              @input="emit('update:experienceMin', ($event.target as HTMLInputElement).value)"
            />
          </label>
          <label>
            Exp max
            <input
              :value="experienceMax"
              type="number"
              min="0"
              @input="emit('update:experienceMax', ($event.target as HTMLInputElement).value)"
            />
          </label>
        </div>
        <template v-if="variant === 'job'">
          <div class="row">
            <label>
              Salary min
              <input
                :value="salaryMin"
                type="number"
                min="0"
                @input="emit('update:salaryMin', ($event.target as HTMLInputElement).value)"
              />
            </label>
            <label>
              Salary max
              <input
                :value="salaryMax"
                type="number"
                min="0"
                @input="emit('update:salaryMax', ($event.target as HTMLInputElement).value)"
              />
            </label>
          </div>
        </template>
        <template v-else>
          <div class="row">
            <label>
              Stipend min
              <input
                :value="stipendMin"
                type="number"
                min="0"
                @input="emit('update:stipendMin', ($event.target as HTMLInputElement).value)"
              />
            </label>
            <label>
              Stipend max
              <input
                :value="stipendMax"
                type="number"
                min="0"
                @input="emit('update:stipendMax', ($event.target as HTMLInputElement).value)"
              />
            </label>
          </div>
          <label>
            Duration (months)
            <input
              :value="durationMonths"
              type="number"
              min="1"
              max="36"
              @input="emit('update:durationMonths', ($event.target as HTMLInputElement).value)"
            />
          </label>
          <label>
            Paid / unpaid
            <select :value="paid" @change="emit('update:paid', ($event.target as HTMLSelectElement).value)">
              <option value="">Any</option>
              <option value="true">Paid</option>
              <option value="false">Unpaid</option>
            </select>
          </label>
        </template>
        <label>
          Date posted
          <select :value="postedWithin" @change="emit('update:postedWithin', ($event.target as HTMLSelectElement).value)">
            <option value="">Any time</option>
            <option value="1d">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </label>
        <div class="actions">
          <button type="button" class="btn btn-primary" @click="emit('apply')">Apply filters</button>
          <button type="button" class="btn btn-ghost" @click="emit('clear')">Clear all</button>
        </div>
      </aside>

      <div class="results">
        <div class="results-meta">
          <p v-if="!loading">{{ total }} result{{ total === 1 ? '' : 's' }}</p>
          <p v-else>Searching…</p>
          <div v-if="chips.length" class="chips" role="list">
            <button
              v-for="chip in chips"
              :key="chip.key + chip.label"
              type="button"
              class="chip"
              role="listitem"
              @click="emit('removeChip', chip.key)"
            >
              {{ chip.label }} ×
            </button>
            <button type="button" class="chip clear" @click="emit('clear')">Clear all</button>
          </div>
        </div>
        <slot />
      </div>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: end;
  margin-bottom: 1rem;
  padding: 1rem;
}

.toolbar label,
.filters label {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  font-size: 0.85rem;
  color: var(--color-muted);
}

.toolbar input,
.toolbar select,
.filters input,
.filters select {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 0.55rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font: inherit;
  color: var(--color-text);
  background: #fff;
}

/* Native arrows sit flush to the edge — custom chevron with inset */
.toolbar select,
.filters select {
  appearance: none;
  padding-right: 2rem;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8' fill='none'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748b' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.65rem center;
  background-size: 0.75rem;
}

.grow {
  flex: 1 1 220px;
  min-width: 0;
}

.filters-toggle {
  display: none;
}

.layout {
  display: grid;
  grid-template-columns: minmax(240px, 280px) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}

.filters {
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  position: sticky;
  top: 5rem;
  min-width: 0;
  overflow: hidden;
}

.filters-title {
  margin: 0;
  font-size: 1.1rem;
}

.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 0.5rem;
  width: 100%;
}

.row label {
  min-width: 0;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.25rem;
}

.results-meta {
  margin-bottom: 0.75rem;
}

.results-meta p {
  margin: 0 0 0.5rem;
  color: var(--color-muted);
  font-size: 0.95rem;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.chip {
  border: 1px solid var(--color-border);
  background: #fff;
  color: var(--color-navy);
  border-radius: 999px;
  padding: 0.25rem 0.7rem;
  font-size: 0.8rem;
  cursor: pointer;
}

.chip.clear {
  border-color: var(--color-teal);
  color: var(--color-teal-dark);
}

@media (max-width: 860px) {
  .filters-toggle {
    display: inline-flex;
  }

  .layout {
    grid-template-columns: 1fr;
  }

  .filters {
    display: none;
    position: static;
  }

  .filters.open {
    display: flex;
  }
}
</style>
