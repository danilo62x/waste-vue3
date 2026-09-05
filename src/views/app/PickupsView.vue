<template>
  <div>
    <PageHeader :title="t('pickups.title')" :subtitle="t('pickups.subtitle')" />

    <FilterBar v-model:search="search" :search-placeholder="t('common.search')">
      <FilterSelect :value="status" :label="t('pickups.filterStatus')" @update:value="onFilter('status', $event)">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`pickupStatus.${s}`) }}</option>
      </FilterSelect>
      <FilterSelect
        :value="generatorId"
        :label="t('pickups.filterClient')"
        @update:value="onFilter('generatorId', $event)"
      >
        <option value="">{{ t('common.all') }}</option>
        <option v-for="generator in sortedGenerators" :key="generator.id" :value="String(generator.id)">
          {{ generator.name }}
        </option>
      </FilterSelect>
      <FilterSelect
        :value="materialId"
        :label="t('pickups.filterMaterial')"
        @update:value="onFilter('materialId', $event)"
      >
        <option value="">{{ t('common.all') }}</option>
        <option v-for="material in waste.materials" :key="material.id" :value="String(material.id)">
          {{ material.name }}
        </option>
      </FilterSelect>

      <template #action>
        <span class="text-xs text-muted">
          {{
            tab === 0
              ? t('common.itemsCount', { count: requestRows.length }, requestRows.length)
              : t('common.stopsCount', { count: routeRows.length }, routeRows.length)
          }}
        </span>
      </template>
    </FilterBar>

    <Tabs :model-value="tab" :tabs="tabItems" @update:model-value="onTab">
      <!-- ---- Solicitações ---- -->
      <div v-if="tab === 0">
        <div v-if="requestRows.length" class="surface-card overflow-hidden rounded-2xl border">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[62rem] text-left">
              <thead>
                <tr class="border-b border-themed">
                  <th :class="th">{{ t('pickups.columns.code') }}</th>
                  <th :class="th">{{ t('pickups.columns.client') }}</th>
                  <th :class="th">{{ t('pickups.columns.kind') }}</th>
                  <th :class="th">{{ t('pickups.columns.materials') }}</th>
                  <th :class="`${th} text-right`">{{ t('pickups.columns.kg') }}</th>
                  <th :class="th">{{ t('pickups.columns.window') }}</th>
                  <th :class="th">{{ t('pickups.columns.date') }}</th>
                  <th :class="th">{{ t('pickups.columns.status') }}</th>
                  <th :class="`${th} text-right`">{{ t('common.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="request in pagedRequests" :key="request.id" class="border-b border-themed last:border-0">
                  <td :class="`${td} font-mono font-semibold whitespace-nowrap text-heading`">{{ request.code }}</td>
                  <td :class="td">
                    <div class="max-w-[16rem]">
                      <span class="block truncate font-medium text-heading">{{ request.company }}</span>
                      <span class="block truncate text-xs text-muted">
                        {{ request.contactName }} · {{ request.city }}/{{ request.uf }}
                      </span>
                      <span
                        v-if="request.generatorId === null"
                        class="mt-1 inline-flex items-center gap-1 rounded-full bg-blue-light-50 px-2 py-0.5 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
                      >
                        <IconBase name="globe" :size="11" :stroke-width="2.2" />
                        {{ t('pickups.fromSite') }}
                      </span>
                    </div>
                  </td>
                  <td :class="`${td} whitespace-nowrap text-muted`">{{ t(`kind.${request.kind}`) }}</td>
                  <td :class="`${td} max-w-[14rem] truncate text-muted`">{{ materialsLabel(request.materialIds) }}</td>
                  <td :class="`${td} text-right font-medium whitespace-nowrap text-heading`">
                    {{ formatKg(request.estimatedKg, lang) }}
                  </td>
                  <td :class="`${td} whitespace-nowrap text-muted`">
                    {{ request.windowFrom }}–{{ request.windowTo }}
                  </td>
                  <td :class="`${td} whitespace-nowrap text-muted`">
                    {{ formatDayLabel(request.preferredDate, lang) }}
                  </td>
                  <td :class="td">
                    <StatusPill kind="pickup" :status="request.status" size="sm" />
                  </td>
                  <td :class="td">
                    <div class="flex items-center justify-end gap-1">
                      <button
                        v-if="request.status === 'solicitada' || request.status === 'cancelada'"
                        type="button"
                        :title="t('pickups.schedule')"
                        :aria-label="t('pickups.schedule')"
                        :class="iconButton"
                        @click="schedule(request)"
                      >
                        <IconBase name="calendar" :size="15" />
                      </button>
                      <button
                        v-if="request.status !== 'cancelada' && request.status !== 'coletada'"
                        type="button"
                        :title="t('pickups.cancel')"
                        :aria-label="t('pickups.cancel')"
                        :class="`${iconButton} hover:border-error-300 hover:text-error-500`"
                        @click="cancel(request)"
                      >
                        <IconBase name="ban" :size="15" />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div v-else class="surface-card rounded-2xl border">
          <EmptyState icon="package" :title="t('pickups.empty')" :description="t('pickups.emptyDesc')">
            <template #action>
              <button
                type="button"
                class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
                @click="clearFilters"
              >
                {{ t('common.clearFilters') }}
              </button>
            </template>
          </EmptyState>
        </div>
      </div>

      <!-- ---- Coletas já achatadas das rotas ---- -->
      <div v-else>
        <div v-if="routeRows.length" class="surface-card overflow-hidden rounded-2xl border">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[54rem] text-left">
              <thead>
                <tr class="border-b border-themed">
                  <th :class="th">{{ t('pickups.columns.route') }}</th>
                  <th :class="`${th} text-right`">{{ t('pickups.columns.order') }}</th>
                  <th :class="th">{{ t('pickups.columns.client') }}</th>
                  <th :class="`${th} text-right`">{{ t('pickups.columns.kg') }}</th>
                  <th :class="th">{{ t('pickups.columns.window') }}</th>
                  <th :class="th">{{ t('pickups.columns.date') }}</th>
                  <th :class="th">{{ t('pickups.columns.status') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in pagedRouteRows"
                  :key="`${row.routeId}-${row.stopId}`"
                  class="border-b border-themed last:border-0"
                >
                  <td :class="`${td} whitespace-nowrap`">
                    <RouterLink
                      :to="`/app/rota/${row.routeId}`"
                      class="font-mono font-semibold text-heading transition hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {{ row.routeCode }}
                    </RouterLink>
                  </td>
                  <td :class="`${td} text-right whitespace-nowrap text-muted`">{{ row.order }}</td>
                  <td :class="td">
                    <div class="max-w-[18rem]">
                      <span class="block truncate text-heading">{{ generatorOf(row.generatorId)?.name ?? '—' }}</span>
                      <span class="block truncate text-xs text-muted">
                        {{
                          generatorOf(row.generatorId)
                            ? `${generatorOf(row.generatorId)!.address.district} · ${generatorOf(row.generatorId)!.address.city}`
                            : '—'
                        }}
                      </span>
                    </div>
                  </td>
                  <td :class="`${td} text-right font-medium whitespace-nowrap text-heading`">
                    {{ formatKg(row.estimatedKg, lang) }}
                  </td>
                  <td :class="`${td} whitespace-nowrap text-muted`">{{ row.windowFrom }}–{{ row.windowTo }}</td>
                  <td :class="`${td} whitespace-nowrap text-muted`">{{ formatDayLabel(row.date, lang) }}</td>
                  <td :class="td">
                    <StatusPill kind="pickup" :status="row.status" size="sm" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <div v-else class="surface-card rounded-2xl border">
          <EmptyState icon="package" :title="t('pickups.empty')" :description="t('pickups.emptyDesc')">
            <template #action>
              <button
                type="button"
                class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
                @click="clearFilters"
              >
                {{ t('common.clearFilters') }}
              </button>
            </template>
          </EmptyState>
        </div>
      </div>
    </Tabs>

    <div v-if="totalPages > 1" class="mt-6">
      <Pagination :page="current" :total-pages="totalPages" @change="page = $event" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import { generatorById, materialById, pickupRows, slugify } from '@/data/query'
import { formatDayLabel, formatKg } from '@/lib/format'
import type { PickupRequest, PickupStatus } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Pagination from '@/components/ui/Pagination.vue'
import Tabs from '@/components/ui/Tabs.vue'
import StatusPill from '@/components/ws/StatusPill.vue'

const STATUSES: PickupStatus[] = ['solicitada', 'agendada', 'em-rota', 'coletada', 'cancelada']
const PER_PAGE = 12

const th = 'px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted'
const td = 'px-5 py-3 text-sm text-body'
const iconButton =
  'focus-ring rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600 dark:hover:text-brand-400'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('pickups.title'))

const waste = useWasteStore()
const ui = useUiStore()

const tab = ref(0)
const page = ref(1)
const search = ref('')
const status = ref('')
const generatorId = ref('')
const materialId = ref('')

const tabItems = computed(() => [
  { label: t('pickups.tabs.requests'), icon: 'list' },
  { label: t('pickups.tabs.done'), icon: 'truck' },
])

/** Qualquer mexida em filtro volta para a primeira página. */
function onFilter(key: 'status' | 'generatorId' | 'materialId', value: string) {
  if (key === 'status') status.value = value
  else if (key === 'generatorId') generatorId.value = value
  else materialId.value = value
  page.value = 1
}

watch(search, () => {
  page.value = 1
})

function onTab(index: number) {
  tab.value = index
  page.value = 1
}

function clearFilters() {
  search.value = ''
  status.value = ''
  generatorId.value = ''
  materialId.value = ''
  page.value = 1
}

const sortedGenerators = computed(() => [...waste.generators].sort((a, b) => a.name.localeCompare(b.name)))

// ---- Solicitações ------------------------------------------------------
const requestRows = computed(() => {
  const term = slugify(search.value)
  return waste.requests
    .filter((request) => {
      if (status.value && request.status !== status.value) return false
      if (generatorId.value && String(request.generatorId) !== generatorId.value) return false
      if (materialId.value && !request.materialIds.includes(Number(materialId.value))) return false
      if (!term) return true
      return slugify(`${request.code} ${request.company} ${request.contactName} ${request.city}`).includes(term)
    })
    .sort((a, b) => b.preferredDate.localeCompare(a.preferredDate))
})

// ---- Coletas já achatadas das rotas ------------------------------------
const routeRows = computed(() => {
  const term = slugify(search.value)
  return pickupRows(waste.routes).filter((row) => {
    if (status.value && row.status !== status.value) return false
    if (generatorId.value && String(row.generatorId) !== generatorId.value) return false
    if (materialId.value) {
      const generator = generatorById(waste.generators, row.generatorId)
      if (!generator?.materialIds.includes(Number(materialId.value))) return false
    }
    if (!term) return true
    const generator = generatorById(waste.generators, row.generatorId)
    return slugify(`${row.routeCode} ${generator?.name ?? ''}`).includes(term)
  })
})

const total = computed(() => (tab.value === 0 ? requestRows.value.length : routeRows.value.length))
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PER_PAGE)))
const current = computed(() => Math.min(page.value, totalPages.value))

const pagedRequests = computed(() =>
  requestRows.value.slice((current.value - 1) * PER_PAGE, current.value * PER_PAGE)
)
const pagedRouteRows = computed(() => routeRows.value.slice((current.value - 1) * PER_PAGE, current.value * PER_PAGE))

const generatorOf = (id: number) => generatorById(waste.generators, id)

function materialsLabel(ids: number[]) {
  const names = ids
    .map((id) => materialById(waste.materials, id)?.name)
    .filter((name): name is string => Boolean(name))
  if (!names.length) return '—'
  // Lista longa vira contagem: a coluna não pode empurrar a tabela.
  return names.length > 2 ? t('common.materialsCount', { count: names.length }, names.length) : names.join(', ')
}

function schedule(request: PickupRequest) {
  waste.setRequestStatus(request.id, 'agendada')
  ui.notifySuccess(t('pickups.scheduled'))
}

function cancel(request: PickupRequest) {
  waste.setRequestStatus(request.id, 'cancelada')
  ui.notify(t('pickups.canceled'), 'warning')
}
</script>
