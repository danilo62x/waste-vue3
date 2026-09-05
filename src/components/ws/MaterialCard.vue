<template>
  <article
    :class="[
      'surface-card group flex flex-col overflow-hidden rounded-2xl border transition hover:shadow-theme-md',
      material.accepted ? '' : 'opacity-90',
    ]"
  >
    <div class="relative h-40 w-full overflow-hidden">
      <img
        :src="wsImage(material.imageSeed, 640, 400)"
        :alt="material.name"
        loading="lazy"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
      />
      <span class="absolute top-3 left-3">
        <StreamPill :stream="material.stream" size="sm" />
      </span>
      <span
        v-if="!material.accepted"
        class="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-gray-900/80 px-2.5 py-1 text-[11px] font-medium text-white"
      >
        <IconBase name="ban" :size="12" :stroke-width="2.4" />
        {{ t('materials.notAccepted') }}
      </span>
    </div>

    <div class="flex flex-1 flex-col p-5">
      <div class="flex items-start justify-between gap-3">
        <h3 class="text-base font-semibold text-heading">{{ material.name }}</h3>
        <ClassBadge :waste-class="material.wasteClass" size="sm" />
      </div>

      <template v-if="!compact">
        <p class="mt-3 text-xs tracking-wider text-muted uppercase">{{ t('materials.howToPrepare') }}</p>
        <p class="mt-1 text-sm text-body">{{ material.howToPrepare }}</p>

        <p class="mt-4 text-xs tracking-wider text-muted uppercase">{{ t('materials.destination') }}</p>
        <p class="mt-1 text-sm text-body">{{ material.destination }}</p>

        <div
          v-if="!material.accepted && material.refusalReason"
          class="mt-4 rounded-lg border border-warning-200 bg-warning-50/70 p-3 dark:border-warning-500/30 dark:bg-warning-500/10"
        >
          <p class="text-xs font-semibold text-warning-700 dark:text-warning-500">{{ t('materials.why') }}</p>
          <p class="mt-1 text-xs text-body">{{ material.refusalReason }}</p>
        </div>
      </template>

      <div class="mt-auto flex items-end justify-between gap-3 pt-5">
        <div>
          <p class="text-xs text-muted">
            {{ free ? t('materials.priceZero') : credit ? t('materials.priceCredit') : t('materials.priceDebit') }}
          </p>
          <p
            :class="[
              'text-lg font-bold',
              credit ? 'text-success-600 dark:text-success-500' : free ? 'text-muted' : 'text-heading',
            ]"
          >
            {{ free ? '—' : formatCurrency(Math.abs(material.pricePerTon), lang) }}
            <span v-if="!free" class="text-xs font-normal text-muted"> /t</span>
          </p>
        </div>
        <RouterLink
          v-if="material.accepted"
          :to="`/agendar?material=${material.slug}`"
          class="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
        >
          <IconBase name="truck" :size="14" />
          {{ t('nav.schedule') }}
        </RouterLink>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import StreamPill from './StreamPill.vue'
import ClassBadge from './ClassBadge.vue'
import { wsImage } from '@/data/mock'
import { formatCurrency } from '@/lib/format'
import type { Material } from '@/data/types'

/**
 * Cartão de material. O preço por tonelada aparece com o sinal invertido em
 * palavra: negativo = "pagamos ao gerador", porque o número sozinho confunde.
 */
const props = withDefaults(
  defineProps<{
    material: Material
    lang?: string
    /** Versão compacta usada na home. */
    compact?: boolean
  }>(),
  { lang: 'pt-BR', compact: false }
)

const { t } = useI18n()

const credit = computed(() => props.material.pricePerTon < 0)
const free = computed(() => props.material.pricePerTon === 0)
</script>
