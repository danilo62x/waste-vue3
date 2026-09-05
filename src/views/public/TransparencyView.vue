<template>
  <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-title-sm font-bold text-heading">{{ t('transparency.title') }}</h1>
        <p class="mt-2 max-w-2xl text-base text-muted">{{ t('transparency.subtitle') }}</p>
      </div>
      <span
        class="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-400"
      >
        <IconBase name="calendar" :size="14" />
        {{ t('transparency.period') }}
      </span>
    </header>

    <!-- ---- Os quatro números do período ---- -->
    <section class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        :label="t('transparency.kpi.diverted')"
        :value="formatTons(diversion.divertedKg, lang)"
        icon="refresh-cw"
        accent="brand"
        :hint="t('transparency.period')"
      />
      <KpiCard
        :label="t('transparency.kpi.total')"
        :value="formatTons(diversion.totalKg, lang)"
        icon="truck"
        accent="earth"
        :hint="t('common.routesCount', { count: routeCount }, routeCount)"
      />
      <KpiCard
        :label="t('transparency.kpi.rate')"
        :value="formatPercent(diversion.rate, lang)"
        icon="chart"
        accent="success"
        :hint="`${formatTons(diversion.divertedKg, lang)} / ${formatTons(diversion.totalKg, lang)}`"
      />
      <KpiCard
        :label="t('transparency.kpi.co2')"
        :value="formatTons(co2Kg, lang)"
        icon="sparkles"
        accent="info"
        :hint="t('materials.co2Note')"
      />
    </section>

    <!-- ---- Toneladas desviadas por mês ---- -->
    <section class="surface-card mt-6 rounded-2xl border p-5 shadow-theme-sm sm:p-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="min-w-0">
          <h2 class="text-lg font-semibold text-heading">{{ t('transparency.monthTitle') }}</h2>
          <p class="mt-1 text-sm text-muted">{{ t('transparency.monthSubtitle') }}</p>
        </div>
        <p class="text-xs text-muted">{{ t('transparency.period') }}</p>
      </div>
      <div class="mt-4">
        <ApexChart type="bar" :series="monthSeries" :options="monthOptions" :height="330" />
      </div>
    </section>

    <div class="mt-6 grid gap-6 lg:grid-cols-5">
      <!-- ---- Composição por material ---- -->
      <section class="surface-card rounded-2xl border p-5 shadow-theme-sm sm:p-6 lg:col-span-3">
        <h2 class="text-lg font-semibold text-heading">{{ t('transparency.compositionTitle') }}</h2>
        <p class="mt-1 text-sm text-muted">{{ t('transparency.compositionSubtitle') }}</p>
        <div class="mt-4">
          <ApexChart
            type="bar"
            :series="compositionSeries"
            :options="compositionOptions"
            :height="Math.max(260, composition.length * 38)"
          />
        </div>

        <ul class="mt-4 divide-y divide-themed border-t border-themed">
          <li v-for="row in composition" :key="row.material.id" class="flex items-center gap-3 py-2.5">
            <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ backgroundColor: row.material.color }" />
            <span class="min-w-0 flex-1 truncate text-sm text-heading">{{ row.material.name }}</span>
            <StreamPill :stream="row.material.stream" size="sm" :with-icon="false" />
            <span class="w-20 shrink-0 text-right text-sm text-body">{{ formatTons(row.kg, lang) }}</span>
            <span class="w-12 shrink-0 text-right text-xs text-muted">{{ formatPercent(row.share, lang) }}</span>
          </li>
        </ul>
      </section>

      <!-- ---- Participação por fluxo ---- -->
      <section class="surface-card rounded-2xl border p-5 shadow-theme-sm sm:p-6 lg:col-span-2">
        <h2 class="text-lg font-semibold text-heading">{{ t('transparency.streamTitle') }}</h2>
        <p class="mt-1 text-sm text-muted">{{ t('transparency.period') }}</p>
        <div class="mt-4">
          <DiversionDonut :result="diversion" :lang="lang" :height="300" />
        </div>
      </section>
    </div>

    <!-- ---- Metodologia ---- -->
    <section class="surface-card mt-6 rounded-2xl border p-5 shadow-theme-sm sm:p-6">
      <div class="flex items-start gap-4">
        <span
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15"
        >
          <IconBase name="info" :size="20" />
        </span>
        <div class="min-w-0">
          <h2 class="text-lg font-semibold text-heading">{{ t('transparency.methodTitle') }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            <template v-for="(part, i) in methodParts" :key="i">
              <code
                v-if="part.code"
                class="mx-1 rounded-md bg-brand-50 px-1.5 py-0.5 text-[13px] font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-400"
              >
                {{ part.value }}
              </code>
              <span v-else>{{ part.value }}</span>
            </template>
          </p>
          <p class="mt-3 text-xs text-muted">{{ t('materials.co2Note') }} · {{ t('common.estimate') }}</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import {
  co2Avoided,
  diversionByMonth,
  diversionRate,
  kgByMaterial,
  lastMonths,
  materialById,
  monthRange,
  routesInRange,
} from '@/data/query'
import { formatMonth, formatPercent, formatTons } from '@/lib/format'
import type { DiversionContext } from '@/data/query'
import type { Range } from '@/data/types'
import ApexChart from '@/components/ui/ApexChart.vue'
import IconBase from '@/components/ui/IconBase.vue'
import KpiCard from '@/components/ws/KpiCard.vue'
import DiversionDonut from '@/components/ws/DiversionDonut.vue'
import StreamPill from '@/components/ws/StreamPill.vue'

/** Divide o texto do método nos trechos entre crases para destacar a fórmula. */
function formulaParts(text: string): { value: string; code: boolean }[] {
  return text.split('`').map((value, i) => ({ value, code: i % 2 === 1 }))
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('transparency.title'))

const waste = useWasteStore()

const ctx = computed<DiversionContext>(() => ({
  weighings: waste.weighings,
  routes: waste.routes,
  materials: waste.materials,
}))

// "Agora" resolvido UMA vez: os 12 meses e o período saem daqui.
const months = computed(() => lastMonths(waste.seededAt, 12))
const range = computed<Range>(() => ({
  from: monthRange(months.value[0]).from,
  to: monthRange(months.value[months.value.length - 1]).to,
}))

const diversion = computed(() => diversionRate(ctx.value, range.value))
const co2Kg = computed(() => co2Avoided(ctx.value, range.value))
const routeCount = computed(() => routesInRange(waste.routes, range.value).length)
const byMonth = computed(() => diversionByMonth(ctx.value, months.value))

/** Composição do período: kg por material cruzado com o cadastro (nome e cor). */
const composition = computed(() => {
  const byMaterial = kgByMaterial(ctx.value, range.value)
  const total = [...byMaterial.values()].reduce((acc, kg) => acc + kg, 0)
  return [...byMaterial.entries()]
    .map(([materialId, kg]) => ({ material: materialById(waste.materials, materialId), kg }))
    .filter((row) => row.material !== undefined && row.kg > 0)
    .map((row) => ({ material: row.material!, kg: row.kg, share: total > 0 ? row.kg / total : 0 }))
    .sort((a, b) => b.kg - a.kg)
})

// ---- Séries do gráfico mensal (desviado × aterrado, em toneladas) ----
const monthSeries = computed<ApexOptions['series']>(() => [
  {
    name: t('transparency.kpi.diverted'),
    data: byMonth.value.map((m) => Number((m.divertedKg / 1000).toFixed(2))),
  },
  {
    name: t('destinationKind.aterro'),
    data: byMonth.value.map((m) => Number(((m.totalKg - m.divertedKg) / 1000).toFixed(2))),
  },
])

const monthOptions = computed<ApexOptions>(() => ({
  chart: { type: 'bar', stacked: true },
  colors: ['#1f9d55', '#98a2b3'],
  plotOptions: { bar: { columnWidth: '55%', borderRadius: 4, borderRadiusApplication: 'end' } },
  xaxis: {
    categories: byMonth.value.map((m) => formatMonth(m.month, lang.value)),
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: { labels: { formatter: (value: number) => formatTons(value * 1000, lang.value) } },
  tooltip: { y: { formatter: (value: number) => formatTons(value * 1000, lang.value) } },
  legend: { position: 'top', horizontalAlign: 'left' },
  stroke: { width: 0 },
}))

// ---- Composição por material (barra horizontal, cor de cada material) ----
const compositionSeries = computed<ApexOptions['series']>(() => [
  {
    name: t('common.weight'),
    data: composition.value.map((row) => Number((row.kg / 1000).toFixed(2))),
  },
])

const compositionOptions = computed<ApexOptions>(() => ({
  chart: { type: 'bar' },
  colors: composition.value.map((row) => row.material.color),
  plotOptions: { bar: { horizontal: true, distributed: true, borderRadius: 4, barHeight: '65%' } },
  xaxis: {
    categories: composition.value.map((row) => row.material.name),
    labels: { formatter: (value: string) => formatTons(Number(value) * 1000, lang.value) },
  },
  legend: { show: false },
  tooltip: { y: { formatter: (value: number) => formatTons(value * 1000, lang.value) } },
  grid: { xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
}))

const methodParts = computed(() => formulaParts(t('transparency.methodText')))
</script>
