<script setup lang="ts">
import { ref } from 'vue'
import ReportModal from '@/components/ReportModal.vue'

const props = defineProps<{
  targetType: 'listing' | 'company'
  targetId: number | string
  targetLabel?: string
}>()

const open = ref(false)
</script>

<template>
  <button type="button" class="btn btn-ghost" @click="open = true">Report</button>
  <ReportModal
    :open="open"
    :target-type="props.targetType"
    :target-id="props.targetId"
    :target-label="props.targetLabel"
    @close="open = false"
  />
</template>
