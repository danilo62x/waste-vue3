<template>
  <span
    :class="['inline-flex items-center gap-1 rounded-md border font-semibold', pad, STYLES[wasteClass]]"
    :title="t(`wasteClass.${wasteClass}_desc`)"
  >
    {{ t(`wasteClass.${wasteClass}`) }}
    <span v-if="withDescription" class="font-normal opacity-80">· {{ t(`wasteClass.${wasteClass}_desc`) }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { WasteClass } from '@/data/types'

const STYLES: Record<WasteClass, string> = {
  I: 'border-error-200 bg-error-50 text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400',
  'II-A':
    'border-warning-200 bg-warning-50 text-warning-700 dark:border-warning-500/30 dark:bg-warning-500/10 dark:text-warning-400',
  'II-B':
    'border-blue-light-200 bg-blue-light-50 text-blue-light-700 dark:border-blue-light-500/30 dark:bg-blue-light-500/10 dark:text-blue-light-500',
}

/** Classe do resíduo pela NBR 10004 — é ela que a licença do destinador limita. */
const props = withDefaults(
  defineProps<{
    wasteClass: WasteClass
    /** Mostra "Classe I · Perigoso" em vez de só "Classe I". */
    withDescription?: boolean
    size?: 'sm' | 'md'
  }>(),
  { withDescription: false, size: 'md' }
)

const { t } = useI18n()

const pad = computed(() => (props.size === 'sm' ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'))
</script>
