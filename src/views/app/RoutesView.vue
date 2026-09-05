<template>
  <div>
    <PageHeader :title="t('routes.title')" :subtitle="t('routes.subtitle')">
      <template #action>
        <button
          type="button"
          class="inline-flex h-11 items-center gap-2 rounded-lg border border-error-300 bg-error-50 px-4 text-sm font-medium text-error-600 transition hover:bg-error-100 dark:border-error-500/40 dark:bg-error-500/10 dark:text-error-500 dark:hover:bg-error-500/20"
          @click="onlyOverloaded = true"
        >
          <IconBase name="alert-triangle" :size="17" :stroke-width="2" />
          {{ t('routes.overflowTitle') }}
          <span class="rounded-full bg-error-500 px-2 py-0.5 text-xs font-bold text-white">
            {{ totalOverloaded }}
          </span>
        </button>
      </template>
    </PageHeader>

    <FilterBar :searchable="false">
      <FilterSelect :label="t('routes.filterDate')" :value="date" @update:value="date = $event">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="d in dates" :key="d" :value="d">{{ formatDayLabel(d, lang) }}</option>
      </FilterSelect>

      <FilterSelect :label="t('routes.filterVehicle')" :value="vehicleId" @update:value="vehicleId = $event">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="v in waste.vehicles" :key="v.id" :value="String(v.id)">{{ v.plate }} — {{ v.model }}</option>
      </FilterSelect>

      <FilterSelect :label="t('routes.filterStatus')" :value="status" @update:value="status = $event">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`routeStatus.${s}`) }}</option>
      </FilterSelect>

      <label class="flex items-center gap-2 text-sm text-muted">
        <SwitchToggle v-model="onlyOverloaded" size="sm" />
        <span class="whitespace-nowrap">{{ t('routes.onlyOverloaded') }}</span>
      </label>

      <template v-if="hasFilters" #action>
        <button
          type="button"
          class="text-sm font-medium text-brand-500 transition hover:text-brand-600"
          @click="clearFilters"
        >
          {{ t('common.clearFilters') }}
        </button>
      </template>
    </FilterBar>

    <!-- Resumo do filtro: quantas rotas e quantas passam do teto do veículo. -->
    <div class="mb-5 flex flex-wrap items-center gap-2 text-xs">
      <span class="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
        {{ t('common.routesCount', { count: filtered.length }, filtered.length) }}
      </span>
      <span
        class="inline-flex items-center gap-1.5 rounded-full bg-error-50 px-3 py-1 font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500"
      >
        <IconBase name="alert-triangle" :size="13" :stroke-width="2.2" />
        {{ t('routes.overflowTitle') }}: {{ overCount }}
      </span>
      <span
        class="inline-flex items-center gap-1.5 rounded-full bg-success-50 px-3 py-1 font-medium text-success-700 dark:bg-success-500/15 dark:text-success-500"
      >
        <IconBase name="check-circle" :size="13" :stroke-width="2.2" />
        {{ t('routes.withinCapacity') }}: {{ filtered.length - overCount }}
      </span>
    </div>

    <template v-if="pageRows.length">
      <div class="surface-card overflow-hidden rounded-2xl border shadow-theme-sm">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[68rem] text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
                <th class="px-5 py-3 font-medium">{{ t('routes.columns.code') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('routes.columns.date') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('routes.columns.vehicle') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('routes.columns.driver') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('routes.columns.stops') }}</th>
                <th class="w-72 px-5 py-3 font-medium">{{ t('routes.columns.load') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('routes.columns.status') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in pageRows"
                :key="row.route.id"
                :class="['border-b border-themed last:border-0', row.over ? 'bg-error-50/50 dark:bg-error-500/[0.07]' : '']"
              >
                <td class="px-5 py-3">
                  <div :class="['border-l-2 pl-3', row.over ? 'border-error-500' : 'border-transparent']">
                    <RouterLink
                      :to="`/app/rota/${row.route.id}`"
                      class="font-semibold text-heading transition hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {{ row.route.code }}
                    </RouterLink>
                    <span
                      v-if="row.over"
                      class="mt-1 flex w-fit items-center gap-1 rounded-full bg-error-500 px-2 py-0.5 text-[11px] font-semibold text-white"
                    >
                      <IconBase name="alert-triangle" :size="11" :stroke-width="2.4" />
                      {{ t('routes.overflowTitle') }}
                    </span>
                  </div>
                </td>
                <td class="px-5 py-3 whitespace-nowrap text-body">{{ formatDayLabel(row.route.date, lang) }}</td>
                <td class="px-5 py-3">
                  <span class="block font-medium text-body">{{ vehicleOf(row.route)?.plate ?? '—' }}</span>
                  <span class="block truncate text-xs text-muted">{{ vehicleOf(row.route)?.model ?? '—' }}</span>
                </td>
                <td class="max-w-[12rem] truncate px-5 py-3 text-body">{{ row.route.driver }}</td>
                <td class="px-5 py-3 whitespace-nowrap text-body">
                  {{ t('common.stopsCount', { count: row.route.stops.length }, row.route.stops.length) }}
                </td>
                <td class="px-5 py-3">
                  <LoadGauge :load="row.load" :lang="lang" size="sm" />
                </td>
                <td class="px-5 py-3">
                  <StatusPill kind="route" :status="row.route.status" size="sm" />
                </td>
                <td class="px-5 py-3">
                  <div class="flex justify-end">
                    <RouterLink
                      :to="`/app/rota/${row.route.id}`"
                      class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-xs font-medium whitespace-nowrap text-body transition hover:border-brand-300 hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {{ t('routes.open') }}
                      <IconBase name="chevron-right" :size="14" />
                    </RouterLink>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!--
        A mesma leitura em cartão para telas pequenas fica cara; a tabela
        rola na horizontal e o resumo do estouro vem repetido abaixo.
      -->
      <ul v-if="overCount > 0" class="mt-4 flex flex-col gap-2">
        <li
          v-for="row in pageOverRows"
          :key="row.route.id"
          class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-error-300 bg-error-50/60 px-4 py-3 text-sm dark:border-error-500/40 dark:bg-error-500/10"
        >
          <IconBase name="alert-triangle" :size="16" :stroke-width="2.2" class="text-error-500" />
          <RouterLink :to="`/app/rota/${row.route.id}`" class="font-semibold text-error-600 dark:text-error-500">
            {{ row.route.code }}
          </RouterLink>
          <span class="text-error-600 dark:text-error-500">
            {{ t('routes.overflowText', { kg: formatKg(row.load.overflowKg, lang), order: row.load.overflowFromOrder }) }}
          </span>
          <span class="ml-auto text-xs font-medium text-error-600 dark:text-error-500">
            {{ formatKg(row.load.total, lang) }} / {{ formatKg(row.load.capacity, lang) }} ·
            {{ formatPct(row.load.ratio * 100, lang, 0) }}
          </span>
        </li>
      </ul>

      <div v-if="totalPages > 1" class="mt-6">
        <Pagination :page="page" :total-pages="totalPages" @change="page = $event" />
      </div>
    </template>

    <div v-else class="surface-card rounded-2xl border">
      <EmptyState icon="truck" :title="t('routes.empty')" :description="t('routes.emptyDesc')">
        <template v-if="hasFilters" #action>
          <button
            type="button"
            class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="clearFilters"
          >
            <IconBase name="refresh-cw" :size="17" />
            {{ t('common.clearFilters') }}
          </button>
        </template>
      </EmptyState>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { routeLoad, vehicleById } from '@/data/query'
import { formatDayLabel, formatKg, formatPct } from '@/lib/format'
import type { Route, RouteLoad, RouteStatus } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Pagination from '@/components/ui/Pagination.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import LoadGauge from '@/components/ws/LoadGauge.vue'
import StatusPill from '@/components/ws/StatusPill.vue'

const PAGE_SIZE = 12
const STATUSES: RouteStatus[] = ['planejada', 'em-curso', 'concluida']

interface RouteRow {
  route: Route
  load: RouteLoad
  over: boolean
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('routes.title'))

const waste = useWasteStore()

const date = ref('')
const vehicleId = ref('')
const status = ref('')
const onlyOverloaded = ref(false)
const page = ref(1)

// Toda a lista já vem com a carga resolvida: a ocupação é o que a tela
// ordena, filtra e destaca, então calcular uma vez evita `routeLoad` por célula.
const rows = computed<RouteRow[]>(() =>
  [...waste.routes]
    .sort((a, b) => b.date.localeCompare(a.date) || a.vehicleId - b.vehicleId)
    .map((route) => {
      const load = routeLoad(route, waste.vehicles)
      return { route, load, over: load.overflowFromOrder !== null }
    })
)

const totalOverloaded = computed(() => rows.value.filter((r) => r.over).length)

const dates = computed(() => [...new Set(rows.value.map((r) => r.route.date))])

const filtered = computed(() =>
  rows.value.filter((row) => {
    if (date.value && row.route.date !== date.value) return false
    if (vehicleId.value && String(row.route.vehicleId) !== vehicleId.value) return false
    if (status.value && row.route.status !== status.value) return false
    if (onlyOverloaded.value && !row.over) return false
    return true
  })
)

const overCount = computed(() => filtered.value.filter((r) => r.over).length)

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const pageRows = computed(() => filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))
const pageOverRows = computed(() => pageRows.value.filter((row) => row.over))

// Trocou o filtro, volta para a primeira página — senão a lista some.
watch([date, vehicleId, status, onlyOverloaded], () => {
  page.value = 1
})

const hasFilters = computed(() => Boolean(date.value || vehicleId.value || status.value || onlyOverloaded.value))

function clearFilters() {
  date.value = ''
  vehicleId.value = ''
  status.value = ''
  onlyOverloaded.value = false
}

const vehicleOf = (route: Route) => vehicleById(waste.vehicles, route.vehicleId)
</script>
