<template>
  <div>
    <PageHeader :title="t('reports.title')" :subtitle="t('reports.subtitle')">
      <template #action>
        <label class="flex items-center gap-2 text-sm text-muted">
          <span class="whitespace-nowrap">{{ t('reports.month') }}</span>
          <select
            :value="activeMonth"
            class="focus-ring h-11 rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            @change="month = ($event.target as HTMLSelectElement).value"
          >
            <option v-for="m in monthsDesc" :key="m" :value="m">{{ formatMonth(m, lang) }}</option>
          </select>
        </label>
      </template>
    </PageHeader>

    <div class="surface-card rounded-2xl border p-5">
      <Tabs v-model="tab" :tabs="tabItems">
        <!-- ---- 1) Desvio de aterro por cliente — derivado das pesagens ---- -->
        <section v-if="tab === 0">
          <header class="mb-4">
            <h2 class="text-base font-semibold text-heading">{{ t('reports.diversion.title') }}</h2>
            <p class="mt-0.5 text-sm text-muted">{{ t('reports.diversion.subtitle') }}</p>
          </header>

          <div v-if="diversionRows.length" class="overflow-x-auto">
            <table class="w-full min-w-[48rem] text-left text-sm">
              <thead>
                <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
                  <th class="px-4 py-3 font-medium">{{ t('reports.diversion.columns.client') }}</th>
                  <th class="px-4 py-3 text-right font-medium">{{ t('reports.diversion.columns.total') }}</th>
                  <th class="px-4 py-3 text-right font-medium">{{ t('reports.diversion.columns.diverted') }}</th>
                  <th class="w-64 px-4 py-3 font-medium">{{ t('reports.diversion.columns.rate') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in diversionRows" :key="row.generator.id" class="border-b border-themed last:border-0">
                  <td class="px-4 py-3">
                    <p class="max-w-[18rem] truncate font-medium text-heading">{{ row.generator.name }}</p>
                    <p class="truncate text-xs text-muted">
                      {{ t(`kind.${row.generator.kind}`) }} · {{ row.generator.address.city }}/{{
                        row.generator.address.uf
                      }}
                    </p>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap text-muted">
                    {{ formatTons(row.result.totalKg, lang) }}
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap text-body">
                    {{ formatTons(row.result.divertedKg, lang) }}
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-3">
                      <div class="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                        <div
                          class="h-full rounded-full bg-brand-500"
                          :style="{ width: `${Math.min(100, Math.round(row.result.rate * 100))}%` }"
                        />
                      </div>
                      <span class="w-12 shrink-0 text-right font-semibold text-heading">
                        {{ formatPercent(row.result.rate, lang) }}
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="py-12 text-center text-sm text-muted">{{ t('reports.diversion.empty') }}</p>
        </section>

        <!-- ---- 2) Receita × custo por material ---- -->
        <section v-else-if="tab === 1" class="space-y-6">
          <header>
            <h2 class="text-base font-semibold text-heading">{{ t('reports.finance.title') }}</h2>
            <p class="mt-0.5 text-sm text-muted">{{ t('reports.finance.subtitle') }}</p>
          </header>

          <template v-if="finance.lines.length">
            <div class="grid gap-4 sm:grid-cols-3">
              <KpiCard
                :label="t('reports.finance.credits')"
                :value="formatCurrency(finance.credits, lang)"
                icon="banknote"
                accent="success"
              />
              <KpiCard
                :label="t('reports.finance.debits')"
                :value="formatCurrency(finance.debits, lang)"
                icon="receipt"
                accent="warning"
              />
              <!-- O resultado do mês pode fechar negativo — e isso é a favor do cliente. -->
              <KpiCard
                :label="t('reports.finance.net')"
                :value="formatSignedCurrency(finance.net, lang)"
                icon="calculator"
                :accent="favorsClient ? 'success' : 'brand'"
                :hint="favorsClient ? t('reports.finance.favorClient') : t('reports.finance.favorCompany')"
              />
            </div>

            <div
              :class="[
                'rounded-xl border p-4',
                favorsClient
                  ? 'border-success-200 bg-success-50 dark:border-success-500/30 dark:bg-success-500/10'
                  : 'border-themed bg-gray-50 dark:bg-white/5',
              ]"
            >
              <p
                :class="[
                  'flex items-center gap-2 text-sm font-semibold',
                  favorsClient ? 'text-success-700 dark:text-success-500' : 'text-heading',
                ]"
              >
                <IconBase :name="favorsClient ? 'check-circle' : 'info'" :size="16" />
                {{ favorsClient ? t('reports.finance.favorClient') : t('reports.finance.favorCompany') }}
                <span class="font-bold">{{ formatSignedCurrency(finance.net, lang) }}</span>
              </p>
              <p class="mt-1 text-xs text-muted">{{ t('reports.finance.note') }}</p>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full min-w-[40rem] text-left text-sm">
                <thead>
                  <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
                    <th class="px-4 py-3 font-medium">{{ t('reports.finance.columns.material') }}</th>
                    <th class="px-4 py-3 text-right font-medium">{{ t('reports.finance.columns.kg') }}</th>
                    <th class="px-4 py-3 text-right font-medium">{{ t('common.perTon') }}</th>
                    <th class="px-4 py-3 text-right font-medium">{{ t('reports.finance.columns.value') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="line in finance.lines" :key="line.materialId" class="border-b border-themed last:border-0">
                    <td class="px-4 py-3">
                      <div class="flex items-center gap-2">
                        <StreamPill v-if="line.material" :stream="line.material.stream" size="sm" :with-icon="false" />
                        <span class="font-medium text-heading">{{ line.material?.name }}</span>
                      </div>
                    </td>
                    <td class="px-4 py-3 text-right whitespace-nowrap text-muted">{{ formatKg(line.kg, lang) }}</td>
                    <td class="px-4 py-3 text-right whitespace-nowrap text-muted">
                      {{ formatSignedCurrency(line.material?.pricePerTon ?? 0, lang) }}
                    </td>
                    <td
                      :class="[
                        'px-4 py-3 text-right font-semibold whitespace-nowrap',
                        line.value < 0 ? 'text-success-600 dark:text-success-500' : 'text-body',
                      ]"
                    >
                      {{ formatSignedCurrency(line.value, lang) }}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr class="border-t border-themed">
                    <td class="px-4 py-3 font-semibold text-heading" colspan="3">{{ t('reports.finance.net') }}</td>
                    <td
                      :class="[
                        'px-4 py-3 text-right text-base font-bold whitespace-nowrap',
                        favorsClient ? 'text-success-600 dark:text-success-500' : 'text-heading',
                      ]"
                    >
                      {{ formatSignedCurrency(finance.net, lang) }}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div>
              <h3 class="mb-3 text-sm font-semibold text-heading">{{ t('reports.finance.byClient') }}</h3>
              <ul class="divide-y divide-themed rounded-xl border border-themed">
                <li
                  v-for="row in byClient"
                  :key="row.generator.id"
                  class="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-heading">{{ row.generator.name }}</p>
                    <p class="truncate text-xs text-muted">
                      {{ t('reports.finance.credits') }} {{ formatCurrency(row.settlement.credits, lang) }} ·
                      {{ t('reports.finance.debits') }} {{ formatCurrency(row.settlement.debits, lang) }}
                    </p>
                  </div>
                  <span
                    :class="[
                      'shrink-0 text-sm font-bold',
                      row.settlement.total < 0 ? 'text-success-600 dark:text-success-500' : 'text-heading',
                    ]"
                  >
                    {{ formatSignedCurrency(row.settlement.total, lang) }}
                  </span>
                </li>
              </ul>
            </div>
          </template>
          <p v-else class="py-12 text-center text-sm text-muted">{{ t('reports.finance.empty') }}</p>
        </section>

        <!-- ---- 3) Produtividade das rotas concluídas ---- -->
        <section v-else>
          <header class="mb-4">
            <h2 class="text-base font-semibold text-heading">{{ t('reports.productivity.title') }}</h2>
            <p class="mt-0.5 text-sm text-muted">{{ t('reports.productivity.subtitle') }}</p>
          </header>

          <div v-if="productivityRows.length" class="overflow-x-auto">
            <table class="w-full min-w-[56rem] text-left text-sm">
              <thead>
                <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
                  <th class="px-4 py-3 font-medium">{{ t('reports.productivity.columns.route') }}</th>
                  <th class="px-4 py-3 font-medium">{{ t('reports.productivity.columns.date') }}</th>
                  <th class="px-4 py-3 font-medium">{{ t('reports.productivity.columns.vehicle') }}</th>
                  <th class="px-4 py-3 text-right font-medium">{{ t('reports.productivity.columns.stops') }}</th>
                  <th class="px-4 py-3 text-right font-medium">{{ t('reports.productivity.columns.net') }}</th>
                  <th class="px-4 py-3 text-right font-medium">{{ t('reports.productivity.columns.perStop') }}</th>
                  <th class="px-4 py-3 text-right font-medium">{{ t('reports.productivity.columns.perHour') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in productivityRows" :key="row.route.id" class="border-b border-themed last:border-0">
                  <td class="px-4 py-3">
                    <p class="font-medium text-heading">{{ row.route.code }}</p>
                    <p class="truncate text-xs text-muted">{{ row.route.driver }}</p>
                  </td>
                  <td class="px-4 py-3 whitespace-nowrap text-muted">{{ formatDayLabel(row.route.date, lang) }}</td>
                  <td class="px-4 py-3">
                    <p class="text-body">{{ vehicleOf(row.route.vehicleId)?.plate ?? '—' }}</p>
                    <p class="truncate text-xs text-muted">{{ vehicleOf(row.route.vehicleId)?.model }}</p>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap text-muted">
                    <span class="font-medium text-body">{{ row.stats.doneStops }}</span>/{{ row.stats.stops }}
                  </td>
                  <td class="px-4 py-3 text-right font-medium whitespace-nowrap text-heading">
                    {{ formatKg(row.stats.netKg, lang) }}
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap text-muted">
                    {{ formatKg(row.stats.kgPerStop, lang) }}
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap text-muted">
                    {{ formatNumber(Math.round(row.stats.kgPerHour), lang) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="py-12 text-center text-sm text-muted">{{ t('reports.productivity.empty') }}</p>
        </section>
      </Tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import {
  diversionRate,
  kgByMaterial,
  lastMonths,
  materialById,
  monthRange,
  routeProductivity,
  routesInRange,
  settlementByGenerator,
  vehicleById,
} from '@/data/query'
import {
  formatCurrency,
  formatDayLabel,
  formatKg,
  formatMonth,
  formatNumber,
  formatPercent,
  formatSignedCurrency,
  formatTons,
} from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import IconBase from '@/components/ui/IconBase.vue'
import KpiCard from '@/components/ws/KpiCard.vue'
import StreamPill from '@/components/ws/StreamPill.vue'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('reports.title'))

const waste = useWasteStore()

const tab = ref(0)
const month = ref('')

const tabItems = computed(() => [
  { label: t('reports.tabs.diversion'), icon: 'refresh-cw' },
  { label: t('reports.tabs.finance'), icon: 'banknote' },
  { label: t('reports.tabs.productivity'), icon: 'truck' },
])

const ctx = computed(() => ({ weighings: waste.weighings, routes: waste.routes, materials: waste.materials }))
// "Agora" resolvido UMA vez: tudo abaixo é determinístico a partir daqui.
const months = computed(() => lastMonths(waste.seededAt, 12))
const monthsDesc = computed(() => [...months.value].reverse())
const activeMonth = computed(() => month.value || months.value[months.value.length - 1])
const range = computed(() => monthRange(activeMonth.value))

// ---- 1) Desvio de aterro por cliente — derivado das pesagens -----------
const diversionRows = computed(() =>
  waste.generators
    .map((generator) => ({ generator, result: diversionRate(ctx.value, range.value, generator.id) }))
    .filter((row) => row.result.totalKg > 0)
    .sort((a, b) => b.result.rate - a.result.rate)
)

// ---- 2) Receita × custo por material ------------------------------------
const finance = computed(() => {
  const byMaterial = kgByMaterial(ctx.value, range.value)
  const lines = [...byMaterial.entries()]
    .map(([materialId, kg]) => {
      const material = materialById(waste.materials, materialId)
      return { materialId, material, kg, value: (kg / 1000) * (material?.pricePerTon ?? 0) }
    })
    .filter((line) => line.material)
    .sort((a, b) => a.value - b.value)

  let credits = 0
  let debits = 0
  for (const line of lines) {
    if (line.value < 0) credits += -line.value
    else debits += line.value
  }
  return { lines, credits, debits, net: debits - credits }
})

const byClient = computed(() => settlementByGenerator(ctx.value, waste.generators, activeMonth.value).slice(0, 10))

// ---- 3) Produtividade das rotas concluídas ------------------------------
const productivityRows = computed(() =>
  routesInRange(waste.routes, range.value)
    .filter((route) => route.status === 'concluida')
    .map((route) => ({ route, stats: routeProductivity(route, waste.weighings) }))
    .sort((a, b) => b.stats.netKg - a.stats.netKg)
)

const favorsClient = computed(() => finance.value.net < 0)

const vehicleOf = (id: number) => vehicleById(waste.vehicles, id)
</script>
