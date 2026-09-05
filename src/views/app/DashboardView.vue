<template>
  <div>
    <PageHeader :title="t('dashboard.title')" :subtitle="t('dashboard.subtitle')" />

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        :label="t('dashboard.kpi.collectedToday')"
        :value="formatKg(collectedToday, lang)"
        :hint="formatDayLabel(today, lang)"
        icon="truck"
        accent="brand"
      />
      <KpiCard
        :label="t('dashboard.kpi.diversion')"
        :value="formatPercent(diversion.rate, lang)"
        :hint="`${formatKg(diversion.divertedKg, lang)} / ${formatKg(diversion.totalKg, lang)}`"
        icon="refresh-cw"
        accent="success"
      />
      <KpiCard
        :label="t('dashboard.kpi.routesRunning')"
        :value="formatNumber(running.length, lang)"
        :hint="t('common.stopsCount', { count: runningStops }, runningStops)"
        icon="map-pin"
        accent="warning"
      />
      <KpiCard
        :label="t('dashboard.kpi.mtrPending')"
        :value="formatNumber(drafts.length, lang)"
        :hint="formatKg(draftKg, lang)"
        icon="file-text"
        accent="info"
      />
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-3">
      <!-- ---- Coleta por dia ---- -->
      <section class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm xl:col-span-2">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.chart.title') }}</h2>
          <p class="text-xs text-muted">{{ t('dashboard.chart.subtitle') }}</p>
        </div>
        <div v-if="byDay.length" class="mt-4">
          <ApexChart type="area" :height="290" :series="daySeries" :options="dayOptions" />
        </div>
        <EmptyState v-else icon="chart" :title="t('common.noResults')" />
      </section>

      <!-- ---- Composição por material ---- -->
      <section class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm">
        <h2 class="text-base font-semibold text-heading">{{ t('dashboard.composition.title') }}</h2>
        <p class="mt-1 text-xs text-muted">{{ t('dashboard.composition.subtitle') }}</p>
        <div v-if="composition.length" class="mt-4">
          <ApexChart type="donut" :height="300" :series="compositionSeries" :options="compositionOptions" />
        </div>
        <EmptyState v-else icon="package" :title="t('common.noResults')" />
      </section>
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-2">
      <!-- ---- Alertas ---- -->
      <section class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.alerts.title') }}</h2>
          <span
            v-if="alerts.length > 0"
            class="rounded-full bg-error-50 px-2.5 py-1 text-xs font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-500"
          >
            {{ t('common.itemsCount', { count: alerts.length }, alerts.length) }}
          </span>
        </div>

        <ul v-if="alerts.length" class="mt-4 divide-y divide-themed">
          <li v-for="alert in alerts" :key="alert.id">
            <RouterLink
              :to="alert.to"
              class="group flex items-center gap-3 py-3 transition hover:bg-gray-50 dark:hover:bg-white/[0.03]"
            >
              <span
                :class="['flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', ALERT_BG[alert.tone]]"
              >
                <IconBase :name="alert.icon" :size="17" :stroke-width="2" />
              </span>
              <p class="min-w-0 flex-1 text-sm text-body group-hover:text-heading">{{ alert.text }}</p>
              <IconBase name="chevron-right" :size="16" class="shrink-0 text-muted" />
            </RouterLink>
          </li>
        </ul>
        <EmptyState
          v-else
          icon="check-circle"
          :title="t('dashboard.alerts.none')"
          :description="t('dashboard.alerts.noneDesc')"
        />
      </section>

      <!-- ---- Rotas de hoje ---- -->
      <section class="surface-card min-w-0 rounded-2xl border p-5 shadow-theme-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.routesToday.title') }}</h2>
          <RouterLink to="/app/rotas" class="text-xs font-medium text-brand-500 transition hover:text-brand-600">
            {{ t('common.viewAll') }}
          </RouterLink>
        </div>

        <ul v-if="todayRoutes.length" class="mt-4 flex flex-col gap-3">
          <li
            v-for="route in todayRoutes"
            :key="route.id"
            :class="[
              'rounded-xl border p-4 transition',
              loadOf(route).overflowFromOrder !== null
                ? 'border-error-300 bg-error-50/40 dark:border-error-500/40 dark:bg-error-500/5'
                : 'border-themed',
            ]"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <RouterLink
                :to="`/app/rota/${route.id}`"
                class="text-sm font-semibold text-heading transition hover:text-brand-600 dark:hover:text-brand-400"
              >
                {{ route.code }}
              </RouterLink>
              <StatusPill kind="route" :status="route.status" size="sm" />
            </div>
            <p class="mt-1 truncate text-xs text-muted">
              {{ vehicleOf(route)?.plate ?? '—' }} · {{ vehicleOf(route)?.model ?? '—' }} · {{ route.driver }} ·
              {{ t('common.stopsCount', { count: route.stops.length }, route.stops.length) }}
            </p>
            <div class="mt-3">
              <LoadGauge :load="loadOf(route)" :lang="lang" size="sm" />
            </div>
          </li>
        </ul>
        <EmptyState
          v-else
          icon="truck"
          :title="t('dashboard.routesToday.empty')"
          :description="t('dashboard.routesToday.emptyDesc')"
        >
          <template #action>
            <RouterLink
              to="/app/rotas"
              class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="truck" :size="17" />
              {{ t('routes.title') }}
            </RouterLink>
          </template>
        </EmptyState>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import {
  collectedByDay,
  collectedKg,
  divergentWeighings,
  diversionRate,
  draftMtrs,
  expiringLicenses,
  kgByMaterial,
  materialById,
  mtrTotalKg,
  overloadedRoutes,
  routeLoad,
  routesOfDay,
  vehicleById,
  weighingCheck,
} from '@/data/query'
import { formatDate, formatDayLabel, formatKg, formatNumber, formatPercent, formatSignedPct } from '@/lib/format'
import type { Range, Route } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import KpiCard from '@/components/ws/KpiCard.vue'
import LoadGauge from '@/components/ws/LoadGauge.vue'
import StatusPill from '@/components/ws/StatusPill.vue'

const DAY_MS = 86_400_000
const WINDOW_DAYS = 30

/** "YYYY-MM-DD" de um instante — o "agora" da tela sai daqui, uma vez só. */
function dayOf(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

type AlertTone = 'error' | 'warning' | 'info'

interface OpsAlert {
  id: string
  tone: AlertTone
  icon: string
  text: string
  to: string
}

const ALERT_BG: Record<AlertTone, string> = {
  error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
  warning: 'bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-warning-500',
  info: 'bg-blue-light-50 text-blue-light-600 dark:bg-blue-light-500/15 dark:text-blue-light-500',
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('dashboard.title'))

const waste = useWasteStore()

// "Agora" resolvido UMA vez pela semente da base — nada de `Date.now()` no render.
const now = computed(() => waste.seededAt)
const today = computed(() => dayOf(now.value))
const range30 = computed<Range>(() => ({ from: dayOf(now.value - (WINDOW_DAYS - 1) * DAY_MS), to: today.value }))

const ctx = computed(() => ({ weighings: waste.weighings, routes: waste.routes, materials: waste.materials }))

// ---- KPIs -------------------------------------------------------------
const collectedToday = computed(() => collectedKg(ctx.value, { from: today.value, to: today.value }))
const diversion = computed(() => diversionRate(ctx.value, range30.value))
const running = computed(() => waste.routes.filter((r) => r.status === 'em-curso'))
const drafts = computed(() => draftMtrs(waste.mtrs))
const runningStops = computed(() => running.value.reduce((acc, r) => acc + r.stops.length, 0))
const draftKg = computed(() => drafts.value.reduce((acc, m) => acc + mtrTotalKg(m), 0))

// ---- Coleta por dia ---------------------------------------------------
const byDay = computed(() => collectedByDay(ctx.value, range30.value))

const daySeries = computed<ApexOptions['series']>(() => [
  { name: t('dashboard.chart.title'), data: byDay.value.map((d) => Math.round(d.kg)) },
])

const dayOptions = computed<ApexOptions>(() => ({
  chart: { id: 'ws-collected-by-day' },
  colors: ['#12b76a'],
  xaxis: {
    categories: byDay.value.map((d) => formatDayLabel(d.date, lang.value)),
    labels: { rotate: 0, hideOverlappingLabels: true },
    tickAmount: 8,
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: { labels: { formatter: (v: number) => formatNumber(Math.round(v), lang.value) } },
  fill: { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.03 } },
  tooltip: { y: { formatter: (v: number) => formatKg(v, lang.value) } },
}))

// ---- Composição por material -----------------------------------------
const composition = computed(() => {
  const map = kgByMaterial(ctx.value, range30.value)
  return [...map.entries()]
    .map(([materialId, kg]) => ({ material: materialById(waste.materials, materialId), kg }))
    .filter((row): row is { material: NonNullable<typeof row.material>; kg: number } => Boolean(row.material))
    .sort((a, b) => b.kg - a.kg)
})

const compositionSeries = computed(() => composition.value.map((row) => Math.round(row.kg)))

const compositionOptions = computed<ApexOptions>(() => ({
  chart: { id: 'ws-composition' },
  labels: composition.value.map((row) => row.material.name),
  colors: composition.value.map((row) => row.material.color),
  stroke: { width: 0 },
  legend: { position: 'bottom', itemMargin: { horizontal: 8, vertical: 3 } },
  plotOptions: { pie: { donut: { size: '62%' } } },
  tooltip: { y: { formatter: (v: number) => formatKg(v, lang.value) } },
}))

// ---- Alertas ----------------------------------------------------------
// Toda linha aqui sai de uma regra de `query.ts`: capacidade estourada,
// rateio fora da tolerância, licença vencendo e manifesto em rascunho.
const alerts = computed<OpsAlert[]>(() => {
  const out: OpsAlert[] = []

  for (const route of overloadedRoutes(waste.routes, waste.vehicles)) {
    const load = routeLoad(route, waste.vehicles)
    out.push({
      id: `overload-${route.id}`,
      tone: 'error',
      icon: 'alert-triangle',
      text: t('dashboard.alerts.overload', {
        route: route.code,
        kg: formatKg(load.overflowKg, lang.value),
        order: load.overflowFromOrder,
      }),
      to: `/app/rota/${route.id}`,
    })
  }

  for (const weighing of divergentWeighings(waste.weighings)) {
    const check = weighingCheck(weighing)
    out.push({
      id: `divergence-${weighing.id}`,
      tone: 'warning',
      icon: 'calculator',
      text: t('dashboard.alerts.divergence', {
        ticket: weighing.ticket,
        pct: formatSignedPct(check.diffPct, lang.value),
      }),
      to: '/app/balanca',
    })
  }

  for (const destination of expiringLicenses(waste.destinations, now.value, 45)) {
    out.push({
      id: `license-${destination.id}`,
      tone: 'warning',
      icon: 'shield-check',
      text: t('dashboard.alerts.license', {
        name: destination.name,
        date: formatDate(destination.licenseUntil, lang.value),
      }),
      to: '/app/configuracoes',
    })
  }

  if (drafts.value.length) {
    out.push({
      id: 'drafts',
      tone: 'info',
      icon: 'file-text',
      text: t('dashboard.alerts.drafts', { count: drafts.value.length }, drafts.value.length),
      to: '/app/mtr',
    })
  }

  return out
})

// ---- Rotas de hoje ----------------------------------------------------
const todayRoutes = computed(() => routesOfDay(waste.routes, today.value))

const loadOf = (route: Route) => routeLoad(route, waste.vehicles)
const vehicleOf = (route: Route) => vehicleById(waste.vehicles, route.vehicleId)
</script>
