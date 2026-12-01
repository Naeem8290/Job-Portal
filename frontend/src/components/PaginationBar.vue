<script setup lang="ts">
const props = defineProps<{
  page: number
  lastPage: number
}>()

const emit = defineEmits<{
  change: [page: number]
}>()

function go(page: number) {
  if (page < 1 || page > props.lastPage || page === props.page) return
  emit('change', page)
}
</script>

<template>
  <nav v-if="lastPage > 1" class="pagination" aria-label="Pagination">
    <button type="button" class="btn btn-ghost" :disabled="page <= 1" @click="go(page - 1)">Previous</button>
    <span class="page-label">Page {{ page }} of {{ lastPage }}</span>
    <button type="button" class="btn btn-ghost" :disabled="page >= lastPage" @click="go(page + 1)">Next</button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

.page-label {
  color: var(--color-muted);
  font-size: 0.9rem;
}
</style>
