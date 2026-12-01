<script setup lang="ts">
import { fetchInternships } from '@/api/listings'
import ListingCard from '@/components/ListingCard.vue'
import ListingSearchPanel from '@/components/ListingSearchPanel.vue'
import LoadingState from '@/components/LoadingState.vue'
import EmptyState from '@/components/EmptyState.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import { useListingSearch } from '@/composables/useListingSearch'

const {
  items,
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
} = useListingSearch(fetchInternships)
</script>

<template>
  <div class="container page">
    <header class="page-header">
      <h1>Internships</h1>
      <p>Early-career opportunities with mentorship and real product work.</p>
    </header>

    <ListingSearchPanel
      variant="internship"
      v-model:search="search"
      v-model:location="location"
      v-model:work-mode="workMode"
      v-model:experience-min="experienceMin"
      v-model:experience-max="experienceMax"
      v-model:salary-min="salaryMin"
      v-model:salary-max="salaryMax"
      v-model:stipend-min="stipendMin"
      v-model:stipend-max="stipendMax"
      v-model:duration-months="durationMonths"
      v-model:paid="paid"
      v-model:posted-within="postedWithin"
      v-model:sort-by="sortBy"
      v-model:sort-order="sortOrder"
      v-model:filters-open="filtersOpen"
      :chips="chips"
      :total="total"
      :loading="loading"
      @apply="applyFilters()"
      @clear="clearAll()"
      @remove-chip="removeChip"
    >
      <LoadingState v-if="loading" label="Loading internships…" />
      <div v-else-if="error" class="error-banner">
        <p>{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="load()">Retry</button>
      </div>
      <EmptyState
        v-else-if="!items.length"
        title="No internships found"
        description="Try adjusting your filters or search terms."
      />
      <div v-else class="grid-listings">
        <ListingCard v-for="item in items" :key="item.id" :listing="item" base-path="internships" />
      </div>
      <PaginationBar :page="page" :last-page="lastPage" @change="setPage" />
    </ListingSearchPanel>
  </div>
</template>
