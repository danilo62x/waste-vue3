<template>
  <span :class="['inline-flex items-center gap-1.5 rounded-full font-medium', pad, STYLES[stream]]">
    <IconBase v-if="withIcon" :name="ICONS[stream]" :size="size === 'sm' ? 11 : 13" :stroke-width="2.2" />
    {{ t(`stream.${stream}`) }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import type { Stream } from '@/data/types'

const STYLES: Record<Stream, string> = {
  reciclavel: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400',
  organico: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
  rejeito: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  perigoso: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
}

const ICONS: Record<Stream, string> = {
  reciclavel: 'refresh-cw',
  organico: 'sparkles',
  rejeito: 'trash',
  perigoso: 'alert-triangle',
}

const props = withDefaults(
  defineProps<{
    stream: Stream
    size?: 'sm' | 'md'
    withIcon?: boolean
  }>(),
  { size: 'md', withIcon: true }
)

const { t } = useI18n()

const pad = computed(() => (props.size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'))
</script>
