<template>
  <div v-if="!wsRoute || !load">
    <PageHeader :title="t('routes.title')" :subtitle="t('routes.subtitle')" />
    <div class="surface-card rounded-2xl border">
      <EmptyState icon="truck" :title="t('routes.empty')" :description="t('routes.emptyDesc')">
        <template #action>
          <RouterLink
            to="/app/rotas"
            class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="chevron-left" :size="17" />
            {{ t('route.back') }}
          </RouterLink>
        </template>
      </EmptyState>
    </div>
  </div>

  <div v-else>
    <PageHeader
      :title="wsRoute.code"
      :subtitle="t('route.subtitle', { vehicle: vehicle?.plate ?? '—', driver: wsRoute.driver })"
      :crumbs="[{ label: t('routes.title'), href: '/app/rotas', icon: 'truck' }, { label: wsRoute.code }]"
    >
      <template #action>
        <RouterLink
          to="/app/rotas"
          class="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-300 hover:text-brand-600 dark:hover:text-brand-400"
        >
          <IconBase name="chevron-left" :size="17" />
          {{ t('route.back') }}
        </RouterLink>
      </template>
    </PageHeader>

    <!-- ---- Ocupação da carga ---- -->
    <section
      :class="[
        'surface-card rounded-2xl border p-5 shadow-theme-sm',
        over ? 'border-error-300 dark:border-error-500/40' : '',
      ]"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-heading">{{ t('route.load.title') }}</h2>
          <p class="mt-0.5 text-xs text-muted">
            {{ formatDayLabel(wsRoute.date, lang) }} · {{ vehicle?.model ?? '—' }} ·
            {{ t('common.stopsCount', { count: wsRoute.stops.length }, wsRoute.stops.length) }}
          </p>
        </div>
        <StatusPill kind="route" :status="wsRoute.status" />
      </div>

      <div class="mt-5 grid gap-4 sm:grid-cols-3">
        <div class="rounded-xl border border-themed p-4">
          <p class="text-xs text-muted">{{ t('route.load.used') }}</p>
          <p class="mt-1 text-xl font-bold text-heading">{{ formatKg(load.total, lang) }}</p>
        </div>
        <div class="rounded-xl border border-themed p-4">
          <p class="text-xs text-muted">{{ t('route.load.capacity') }}</p>
          <p class="mt-1 text-xl font-bold text-heading">{{ formatKg(load.capacity, lang) }}</p>
          <p class="mt-0.5 text-xs text-muted">{{ vehicle?.plate ?? '—' }}</p>
        </div>
        <div
          :class="[
            'rounded-xl border p-4',
            over
              ? 'border-error-300 bg-error-50/60 dark:border-error-500/40 dark:bg-error-500/10'
              : 'border-success-200 bg-success-50/60 dark:border-success-500/30 dark:bg-success-500/10',
          ]"
        >
          <p :class="['text-xs', over ? 'text-error-600 dark:text-error-500' : 'text-success-700 dark:text-success-500']">
            {{ over ? t('route.load.over') : t('route.load.free') }}
          </p>
          <p
            :class="[
              'mt-1 text-xl font-bold',
              over ? 'text-error-600 dark:text-error-500' : 'text-success-700 dark:text-success-500',
            ]"
          >
            {{ formatKg(over ? load.overflowKg : load.capacity - load.total, lang) }}
          </p>
          <p class="mt-0.5 text-xs text-muted">{{ formatPct(load.ratio * 100, lang, 0) }}</p>
        </div>
      </div>

      <div class="mt-5">
        <LoadGauge :load="load" :lang="lang" />
      </div>
    </section>

    <div class="mt-6">
      <Tabs v-model="tab" :tabs="tabItems">
        <!-- ---- Aba: paradas ---- -->
        <div v-if="tab === 0" class="grid gap-6 xl:grid-cols-5">
          <section class="min-w-0 xl:col-span-3">
            <div class="mb-3">
              <h2 class="text-base font-semibold text-heading">{{ t('route.stops.title') }}</h2>
              <p class="mt-0.5 text-xs text-muted">{{ t('route.stops.subtitle') }}</p>
            </div>

            <RouteStopList
              v-if="orderedStops.length"
              :stops="wsRoute.stops"
              :load="load"
              :generators="waste.generators"
              :lang="lang"
              :editable="editable"
              removable
              @reorder="onReorder"
              @remove="onRemoveStop"
            />
            <div v-else class="surface-card rounded-2xl border">
              <EmptyState icon="map-pin" :title="t('route.stops.empty')" :description="t('route.stops.emptyDesc')" />
            </div>
          </section>

          <!-- ---- Encaixar parada: aqui mora a recusa de capacidade ---- -->
          <section class="surface-card min-w-0 self-start rounded-2xl border p-5 shadow-theme-sm xl:col-span-2">
            <h2 class="text-base font-semibold text-heading">{{ t('route.add.title') }}</h2>
            <p class="mt-0.5 text-xs text-muted">
              {{ t('route.load.capacity') }}: {{ formatKg(load.capacity, lang) }} · {{ vehicle?.plate ?? '—' }}
            </p>

            <form class="mt-4 space-y-4" @submit.prevent="submitStop">
              <div>
                <label for="add-generator" class="mb-1.5 block text-sm font-medium text-heading">
                  {{ t('route.add.generator') }}
                </label>
                <select id="add-generator" v-model="genId" :class="control">
                  <option v-for="g in activeGenerators" :key="g.id" :value="String(g.id)">
                    {{ g.name }} — {{ g.address.district }}
                  </option>
                </select>
              </div>

              <div>
                <label for="add-kg" class="mb-1.5 block text-sm font-medium text-heading">{{ t('route.add.kg') }}</label>
                <input id="add-kg" v-model="kg" type="number" :min="0" :step="10" :class="control" />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label for="add-from" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('route.add.from') }}
                  </label>
                  <input id="add-from" v-model="from" type="time" :class="control" />
                </div>
                <div>
                  <label for="add-to" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('route.add.to') }}
                  </label>
                  <input id="add-to" v-model="to" type="time" :class="control" />
                </div>
              </div>

              <div>
                <label for="add-note" class="mb-1.5 block text-sm font-medium text-heading">
                  {{ t('route.add.note') }} <span class="font-normal text-muted">({{ t('common.optional') }})</span>
                </label>
                <textarea
                  id="add-note"
                  v-model="note"
                  :rows="2"
                  class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body outline-none transition focus:border-brand-300"
                />
              </div>

              <button
                type="submit"
                class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="plus" :size="17" />
                {{ t('route.add.cta') }}
              </button>
            </form>

            <div
              v-if="refusal && !refusal.ok"
              role="alert"
              class="mt-5 rounded-2xl border-2 border-error-400 bg-error-50 p-4 dark:border-error-500/60 dark:bg-error-500/10"
            >
              <div class="flex items-start gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-error-500 text-white">
                  <IconBase name="ban" :size="20" :stroke-width="2.2" />
                </span>
                <div class="min-w-0">
                  <h3 class="text-sm font-bold text-error-600 dark:text-error-500">
                    {{ t('route.add.refusedTitle') }}
                  </h3>
                  <p class="mt-1.5 text-sm leading-relaxed text-error-600 dark:text-error-500">
                    {{
                      t('route.add.refusedText', {
                        total: formatKg(refusal.wouldBe, lang),
                        over: formatKg(refusal.overflowKg, lang),
                        capacity: formatKg(refusal.capacity, lang),
                        vehicle: vehicle?.plate ?? '—',
                        order: refusal.fromOrder,
                      })
                    }}
                  </p>
                  <p class="mt-2 inline-flex items-start gap-1.5 text-xs text-error-600/90 dark:text-error-500/90">
                    <IconBase name="info" :size="13" :stroke-width="2.2" class="mt-px" />
                    {{ t('route.add.refusedHint') }}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- ---- Aba: mapa ---- -->
        <section v-else-if="tab === 1" class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h2 class="text-base font-semibold text-heading">{{ t('route.map.title') }}</h2>
          <p class="mt-0.5 text-xs text-muted">{{ t('route.map.subtitle') }}</p>
          <div class="mt-4">
            <RouteMapSvg :load="load" :generators="waste.generators" :height="360" />
          </div>
        </section>

        <!-- ---- Aba: execução ---- -->
        <div v-else class="grid gap-6 xl:grid-cols-5">
          <section class="surface-card min-w-0 self-start rounded-2xl border p-5 shadow-theme-sm xl:col-span-2">
            <h2 class="text-base font-semibold text-heading">{{ t('route.run.title') }}</h2>
            <p class="mt-0.5 text-xs text-muted">{{ t('route.run.subtitle') }}</p>

            <div class="mt-4">
              <div class="flex items-center justify-between text-xs font-medium text-muted">
                <span>{{ t('route.run.progress', { done: doneChecks, total: CHECKS.length }) }}</span>
                <span class="text-heading">{{ formatPct((doneChecks / CHECKS.length) * 100, lang, 0) }}</span>
              </div>
              <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <span
                  class="block h-full rounded-full bg-brand-500 transition-all"
                  :style="{ width: `${(doneChecks / CHECKS.length) * 100}%` }"
                />
              </div>
            </div>

            <ul class="mt-4 flex flex-col gap-1">
              <li v-for="key in CHECKS" :key="key">
                <label
                  class="flex cursor-pointer items-start gap-3 rounded-lg p-2.5 transition hover:bg-gray-50 dark:hover:bg-white/[0.03]"
                >
                  <input v-model="checked[key]" type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-brand-500" />
                  <span :class="['text-sm', checked[key] ? 'text-muted line-through' : 'text-body']">
                    {{ t(`route.run.checklist.${key}`) }}
                  </span>
                </label>
              </li>
            </ul>
          </section>

          <section class="min-w-0 xl:col-span-3">
            <div class="mb-3">
              <h2 class="text-base font-semibold text-heading">{{ t('route.stops.title') }}</h2>
              <p class="mt-0.5 text-xs text-muted">{{ t('route.stops.status') }}</p>
            </div>

            <ul v-if="orderedStops.length" class="flex flex-col gap-2">
              <li
                v-for="stop in orderedStops"
                :key="stop.id"
                :class="[
                  'surface-card flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center',
                  pointOf(stop.id)?.over ? 'border-error-300 dark:border-error-500/40' : '',
                ]"
              >
                <span
                  :class="[
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                    pointOf(stop.id)?.over
                      ? 'bg-error-500 text-white'
                      : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400',
                  ]"
                >
                  {{ stop.order }}
                </span>

                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-heading">
                    {{ generatorOf(stop.generatorId)?.name ?? '—' }}
                  </p>
                  <p class="mt-0.5 truncate text-xs text-muted">
                    {{ stop.windowFrom }}–{{ stop.windowTo }} · {{ formatKg(stop.estimatedKg, lang) }}
                  </p>
                </div>

                <div class="flex shrink-0 flex-wrap items-center gap-2">
                  <StatusPill kind="pickup" :status="stop.status" size="sm" />
                  <button
                    type="button"
                    :disabled="stop.status === 'coletada'"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-xs font-medium text-success-600 transition hover:bg-success-50 disabled:opacity-40 dark:text-success-500 dark:hover:bg-success-500/10"
                    @click="markStop(stop.id, 'coletada')"
                  >
                    <IconBase name="check-circle" :size="14" :stroke-width="2.2" />
                    {{ t('route.run.markCollected') }}
                  </button>
                  <button
                    type="button"
                    :disabled="stop.status === 'cancelada'"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-themed px-3 py-2 text-xs font-medium text-muted transition hover:text-error-600 disabled:opacity-40 dark:hover:text-error-500"
                    @click="markStop(stop.id, 'cancelada')"
                  >
                    <IconBase name="ban" :size="14" :stroke-width="2.2" />
                    {{ t('route.run.markSkipped') }}
                  </button>
                </div>
              </li>
            </ul>
            <div v-else class="surface-card rounded-2xl border">
              <EmptyState icon="map-pin" :title="t('route.stops.empty')" :description="t('route.stops.emptyDesc')" />
            </div>
          </section>
        </div>
      </Tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore, type AddStopResult } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import { generatorById, routeById, routeLoad, vehicleById } from '@/data/query'
import { formatDayLabel, formatKg, formatPct } from '@/lib/format'
import type { PickupStatus } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Tabs from '@/components/ui/Tabs.vue'
import LoadGauge from '@/components/ws/LoadGauge.vue'
import RouteMapSvg from '@/components/ws/RouteMapSvg.vue'
import RouteStopList from '@/components/ws/RouteStopList.vue'
import StatusPill from '@/components/ws/StatusPill.vue'

const CHECKS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'] as const
type CheckKey = (typeof CHECKS)[number]

const control =
  'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none transition focus:border-brand-300 focus-ring'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)

const navRoute = useRoute()
const routeId = computed(() => Number(navRoute.params.id))

const waste = useWasteStore()
const ui = useUiStore()

const wsRoute = computed(() => routeById(waste.routes, routeId.value))
const vehicle = computed(() => (wsRoute.value ? vehicleById(waste.vehicles, wsRoute.value.vehicleId) : undefined))
const load = computed(() => (wsRoute.value ? routeLoad(wsRoute.value, waste.vehicles) : null))

const activeGenerators = computed(() =>
  waste.generators.filter((g) => g.active).sort((a, b) => a.name.localeCompare(b.name))
)

const tab = ref(0)
const genId = ref(String(activeGenerators.value[0]?.id ?? ''))
const kg = ref('400')
const from = ref('08:00')
const to = ref('09:30')
const note = ref('')
/** Recusa da última tentativa de encaixe — fica na tela até dar certo. */
const refusal = ref<AddStopResult | null>(null)
const checked = reactive<Record<CheckKey, boolean>>({
  c1: false,
  c2: false,
  c3: false,
  c4: false,
  c5: false,
  c6: false,
})

usePageTitle(() => (wsRoute.value ? wsRoute.value.code : t('routes.title')))

const over = computed(() => load.value !== null && load.value.overflowFromOrder !== null)
const editable = computed(() => wsRoute.value?.status !== 'concluida')
const doneChecks = computed(() => CHECKS.filter((c) => checked[c]).length)
const orderedStops = computed(() => [...(wsRoute.value?.stops ?? [])].sort((a, b) => a.order - b.order))

const tabItems = computed(() => [
  { label: t('route.tabs.stops'), icon: 'list' },
  { label: t('route.tabs.map'), icon: 'map-pin' },
  { label: t('route.tabs.run'), icon: 'check-circle' },
])

const pointOf = (stopId: number) => load.value?.points.find((p) => p.stopId === stopId)
const generatorOf = (id: number) => generatorById(waste.generators, id)

function submitStop() {
  if (!wsRoute.value) return

  const result = waste.addStop(wsRoute.value.id, {
    generatorId: Number(genId.value),
    estimatedKg: Math.max(0, Math.round(Number(kg.value) || 0)),
    windowFrom: from.value,
    windowTo: to.value,
    note: note.value.trim() || undefined,
  })

  if (result.ok) {
    // Cabe: a folga que sobrou é o que a operação precisa saber para o próximo encaixe.
    refusal.value = null
    note.value = ''
    ui.notifySuccess(t('route.add.accepted', { kg: formatKg(result.capacity - result.wouldBe, lang.value) }))
    return
  }
  // Recusada: a parada NÃO entra na rota — a tela diz quanto passou e onde.
  refusal.value = result
}

function onReorder(ids: number[]) {
  if (!wsRoute.value) return
  waste.reorderStops(wsRoute.value.id, ids)
  ui.notifySuccess(t('route.stops.reordered'))
}

function onRemoveStop(stopId: number) {
  if (!wsRoute.value) return
  waste.removeStop(wsRoute.value.id, stopId)
  ui.notify(t('route.stops.removed'), 'warning')
}

function markStop(stopId: number, status: PickupStatus) {
  if (!wsRoute.value) return
  waste.setStopStatus(wsRoute.value.id, stopId, status)
  ui.notify(t('route.run.statusChanged'))
}
</script>
