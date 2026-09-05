<template>
  <div class="w-full">
    <div v-if="!compact" class="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs">
      <span class="font-medium text-heading">
        {{ formatKg(load.total, lang) }}
        <span class="font-normal text-muted"> / {{ formatKg(load.capacity, lang) }}</span>
      </span>
      <span :class="over ? 'font-semibold text-error-600 dark:text-error-500' : 'text-muted'">
        {{ formatPct(load.ratio * 100, lang, 0) }}
      </span>
    </div>

    <div :class="['relative w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800', height]">
      <div
        :class="['absolute inset-y-0 left-0', over ? 'bg-warning-500' : 'bg-brand-500']"
        :style="{ width: `${Math.min(100, okWidth)}%` }"
      />
      <div v-if="over" class="absolute inset-y-0 bg-error-500" :style="{ left: `${okWidth}%`, width: `${overWidth}%` }" />
      <span
        v-if="over"
        class="absolute inset-y-0 w-px bg-gray-900 dark:bg-white"
        :style="{ left: `${okWidth}%` }"
        aria-hidden="true"
      />
    </div>

    <div v-if="!compact" class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <span
        v-if="over"
        class="inline-flex items-center gap-1.5 font-medium text-error-600 dark:text-error-500"
      >
        <IconBase name="alert-triangle" :size="13" :stroke-width="2.2" />
        {{ t('routes.overflowText', { kg: formatKg(load.overflowKg, lang), order: load.overflowFromOrder }) }}
      </span>
      <span v-else class="inline-flex items-center gap-1.5 text-success-600 dark:text-success-500">
        <IconBase name="check-circle" :size="13" :stroke-width="2.2" />
        {{ t('route.load.free') }}: {{ formatKg(load.capacity - load.total, lang) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatKg, formatPct } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import type { RouteLoad } from '@/data/types'

/**
 * Barra de ocupação da carga. Quando a rota estoura, a barra ganha a faixa
 * vermelha do excedente e a marca do teto fica visível — é a leitura rápida
 * de "passou daqui".
 */
const props = withDefaults(
  defineProps<{
    load: RouteLoad
    lang?: string
    size?: 'sm' | 'md'
    /** Esconde os rótulos e deixa só a barra — usado dentro da tabela. */
    compact?: boolean
  }>(),
  { lang: 'pt-BR', size: 'md', compact: false }
)

const { t } = useI18n()

const over = computed(() => props.load.overflowFromOrder !== null)

// Dentro da capacidade a barra é proporcional ao teto. Estourando, o teto
// vira uma marca em `capacity/total` e o resto é excedente.
const okWidth = computed(() =>
  over.value
    ? (props.load.capacity / props.load.total) * 100
    : props.load.capacity > 0
      ? (props.load.total / props.load.capacity) * 100
      : 0
)

const overWidth = computed(() => (over.value ? 100 - okWidth.value : 0))

const height = computed(() => (props.size === 'sm' ? 'h-2' : 'h-3'))
</script>
