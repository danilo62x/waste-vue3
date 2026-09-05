<template>
  <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-sm text-muted">{{ label }}</p>
        <p class="mt-2 truncate text-2xl font-bold text-heading">{{ value }}</p>
        <p v-if="hint" class="mt-1 text-xs text-muted">{{ hint }}</p>
      </div>
      <span :class="['flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', BG[accent]]">
        <IconBase :name="icon" :size="20" :class="FG[accent]" />
      </span>
    </div>
    <div v-if="$slots.footer" class="mt-4 border-t border-themed pt-3 text-xs text-muted">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import IconBase from '@/components/ui/IconBase.vue'

type Accent = 'brand' | 'success' | 'warning' | 'error' | 'info' | 'earth'

const BG: Record<Accent, string> = {
  brand: 'bg-brand-50 dark:bg-brand-500/15',
  success: 'bg-success-50 dark:bg-success-500/15',
  warning: 'bg-warning-50 dark:bg-warning-500/15',
  error: 'bg-error-50 dark:bg-error-500/15',
  info: 'bg-blue-light-50 dark:bg-blue-light-500/15',
  earth: 'bg-earth-50 dark:bg-earth-500/15',
}

const FG: Record<Accent, string> = {
  brand: 'text-brand-500',
  success: 'text-success-600',
  warning: 'text-warning-600',
  error: 'text-error-500',
  info: 'text-blue-light-500',
  earth: 'text-earth-600',
}

/** Cartão de número da operação — o valor sempre chega pronto de `query.ts`. */
withDefaults(
  defineProps<{
    label: string
    value: string
    icon: string
    accent?: Accent
    hint?: string
  }>(),
  { accent: 'brand' }
)
</script>
