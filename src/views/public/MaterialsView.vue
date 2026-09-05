<template>
  <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
    <header class="max-w-3xl">
      <h1 class="text-title-sm font-bold text-heading">{{ t('materials.title') }}</h1>
      <p class="mt-3 text-base leading-relaxed text-muted">{{ t('materials.subtitle') }}</p>
    </header>

    <!-- ---- Busca e filtro por fluxo ---- -->
    <div class="mt-8">
      <FilterBar v-model:search="term" :search-placeholder="t('materials.searchPlaceholder')">
        <FilterSelect :value="stream" :label="t('materials.filterStream')" @update:value="stream = $event as StreamFilter">
          <option value="todos">{{ t('common.all') }}</option>
          <option v-for="s in STREAMS" :key="s" :value="s">{{ t(`stream.${s}`) }}</option>
        </FilterSelect>

        <button
          v-if="term || stream !== 'todos'"
          type="button"
          class="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-sm text-body transition hover:border-brand-400 hover:text-brand-600"
          @click="clear"
        >
          <IconBase name="x" :size="14" />
          {{ t('common.clearFilters') }}
        </button>

        <template #action>
          <span class="text-sm text-muted">
            {{ t('common.materialsCount', { count: results.length }, results.length) }}
          </span>
        </template>
      </FilterBar>
    </div>

    <!-- ---- Grade de materiais ---- -->
    <div v-if="results.length === 0" class="surface-card rounded-2xl border">
      <EmptyState icon="search" :title="t('materials.empty')" :description="t('materials.emptyDesc')">
        <template #action>
          <button
            type="button"
            class="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="clear"
          >
            <IconBase name="refresh-cw" :size="15" />
            {{ t('common.clearFilters') }}
          </button>
        </template>
      </EmptyState>
    </div>
    <template v-else>
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <MaterialCard v-for="material in results" :key="material.id" :material="material" :lang="lang" />
      </div>

      <p class="mt-5 text-xs text-muted">
        {{ t('materials.accepted') }}:
        {{ t('common.materialsCount', { count: acceptedCount }, acceptedCount) }}
      </p>
    </template>

    <!-- ---- Notas de preço e de CO₂ ---- -->
    <section class="mt-12 grid gap-5 lg:grid-cols-2">
      <div class="surface-card rounded-2xl border p-6">
        <h2 class="flex items-center gap-2 text-base font-semibold text-heading">
          <IconBase name="banknote" :size="18" class="text-success-600 dark:text-success-500" />
          {{ t('materials.price') }}
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-body">{{ t('materials.priceNote') }}</p>
        <dl class="mt-5 space-y-2 text-sm">
          <div class="flex items-center justify-between gap-3 border-t border-themed pt-2">
            <dt class="text-muted">{{ t('materials.priceCredit') }}</dt>
            <dd class="font-medium text-success-600 dark:text-success-500">
              {{ t('common.materialsCount', { count: creditCount }, creditCount) }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-3 border-t border-themed pt-2">
            <dt class="text-muted">{{ t('materials.priceDebit') }}</dt>
            <dd class="font-medium text-heading">
              {{ t('common.materialsCount', { count: debitCount }, debitCount) }}
            </dd>
          </div>
          <div class="flex items-center justify-between gap-3 border-t border-themed pt-2">
            <dt class="text-muted">{{ t('materials.priceZero') }}</dt>
            <dd class="font-medium text-heading">
              {{ t('common.materialsCount', { count: zeroCount }, zeroCount) }}
            </dd>
          </div>
        </dl>
      </div>

      <div class="surface-card rounded-2xl border p-6">
        <h2 class="flex items-center gap-2 text-base font-semibold text-heading">
          <IconBase name="sparkles" :size="18" class="text-brand-500" />
          {{ t('materials.co2') }}
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-body">{{ t('materials.co2Note') }}</p>
        <p class="mt-5 border-t border-themed pt-4 text-sm text-muted">{{ t('transparency.methodText') }}</p>
      </div>
    </section>

    <!-- ---- Tabela-resumo: preço e CO₂e por tonelada lado a lado ---- -->
    <section v-if="results.length > 0" class="mt-12">
      <h2 class="text-xl font-bold text-heading">{{ t('materials.title') }}</h2>
      <p class="mt-1 text-sm text-muted">{{ t('materials.price') }} · {{ t('materials.co2') }}</p>

      <div class="surface-card mt-5 overflow-x-auto rounded-2xl border">
        <table class="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
              <th class="px-5 py-3 font-medium">{{ t('common.material') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('common.stream') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('common.class') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('materials.price') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('materials.co2') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="material in results" :key="material.id" class="border-b border-themed last:border-0">
              <td class="px-5 py-3">
                <span class="font-medium text-heading">{{ material.name }}</span>
                <span
                  v-if="!material.accepted"
                  class="ml-2 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                >
                  <IconBase name="ban" :size="11" :stroke-width="2.4" />
                  {{ t('materials.notAccepted') }}
                </span>
              </td>
              <td class="px-5 py-3">
                <StreamPill :stream="material.stream" size="sm" />
              </td>
              <td class="px-5 py-3">
                <ClassBadge :waste-class="material.wasteClass" size="sm" />
              </td>
              <td
                :class="[
                  'px-5 py-3 text-right font-medium tabular-nums',
                  material.pricePerTon < 0 ? 'text-success-600 dark:text-success-500' : 'text-heading',
                ]"
              >
                {{ material.pricePerTon === 0 ? '—' : formatSignedCurrency(material.pricePerTon, lang) }}
              </td>
              <td class="px-5 py-3 text-right text-body tabular-nums">
                <!-- Fator por kg × 1.000 = CO₂e evitado por tonelada desviada. -->
                {{ formatKg(material.co2FactorPerKg * 1000, lang) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="mt-3 text-xs text-muted">{{ t('materials.priceNote') }} {{ t('materials.co2Note') }}</p>
    </section>

    <!-- ---- Chamada ---- -->
    <section class="mt-12 overflow-hidden rounded-3xl bg-brand-500 px-6 py-10 text-center sm:px-12">
      <h2 class="mx-auto max-w-2xl text-2xl font-bold text-white">{{ t('home.cta.title') }}</h2>
      <p class="mx-auto mt-3 max-w-xl text-sm text-white/80">{{ t('home.cta.text') }}</p>
      <RouterLink
        to="/agendar"
        class="focus-ring mt-7 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
      >
        <IconBase name="truck" :size="16" />
        {{ t('materials.cta') }}
      </RouterLink>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { materialBySlug, searchMaterials } from '@/data/query'
import { formatKg, formatSignedCurrency } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import MaterialCard from '@/components/ws/MaterialCard.vue'
import StreamPill from '@/components/ws/StreamPill.vue'
import ClassBadge from '@/components/ws/ClassBadge.vue'
import type { Stream } from '@/data/types'

type StreamFilter = 'todos' | Stream

const STREAMS: Stream[] = ['reciclavel', 'organico', 'rejeito', 'perigoso']

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('materials.title'))

const route = useRoute()
const waste = useWasteStore()

const term = ref('')
const stream = ref<StreamFilter>('todos')

// `/materiais?material=papelao` chega dos cartões e do rodapé: a busca já
// entra preenchida com o nome do material, não com o slug.
watch(
  () => route.query.material,
  (slug) => {
    if (!slug) return
    const found = materialBySlug(waste.materials, String(slug))
    if (found) term.value = found.name
  },
  { immediate: true }
)

const results = computed(() => {
  const found = searchMaterials(waste.materials, term.value)
  return stream.value === 'todos' ? found : found.filter((m) => m.stream === stream.value)
})

const acceptedCount = computed(() => results.value.filter((m) => m.accepted).length)
const creditCount = computed(() => results.value.filter((m) => m.pricePerTon < 0).length)
const debitCount = computed(() => results.value.filter((m) => m.pricePerTon > 0).length)
const zeroCount = computed(() => results.value.filter((m) => m.pricePerTon === 0).length)

function clear() {
  term.value = ''
  stream.value = 'todos'
}
</script>
