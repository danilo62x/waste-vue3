<template>
  <div>
    <PageHeader :title="t('scale.title')" :subtitle="t('scale.subtitle')">
      <template #action>
        <button
          type="button"
          class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openNew"
        >
          <IconBase name="plus" :size="18" />
          {{ t('scale.newTicket') }}
        </button>
      </template>
    </PageHeader>

    <div class="grid gap-5 lg:grid-cols-[21rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]">
      <!-- ---- Fila de bilhetes ------------------------------------------ -->
      <aside class="surface-card overflow-hidden rounded-2xl border">
        <div class="border-b border-themed px-4 py-3">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-sm font-semibold text-heading">{{ t('scale.list.title') }}</h2>
            <span class="text-xs text-muted">
              {{ t('common.ticketsCount', { count: waste.weighings.length }, waste.weighings.length) }}
            </span>
          </div>
          <label class="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
            <span class="inline-flex items-center gap-2">
              {{ t('scale.list.onlyPending') }}
              <span
                v-if="pending.length > 0"
                class="rounded-full bg-error-50 px-2 py-0.5 text-[11px] font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-500"
              >
                {{ pending.length }}
              </span>
            </span>
            <SwitchToggle v-model="onlyPending" size="sm" />
          </label>
        </div>

        <ul v-if="list.length" class="max-h-[38rem] divide-y divide-themed overflow-y-auto">
          <li v-for="weighing in list" :key="weighing.id">
            <button
              type="button"
              :class="[
                'focus-ring block w-full px-4 py-3 text-left transition',
                selected?.id === weighing.id ? 'bg-brand-50/70 dark:bg-brand-500/10' : 'hover:bg-gray-50 dark:hover:bg-white/5',
              ]"
              @click="selectedId = weighing.id"
            >
              <span class="flex items-center justify-between gap-2">
                <span class="font-mono text-sm font-semibold text-heading">{{ weighing.ticket }}</span>
                <span class="text-sm font-semibold text-brand-600 dark:text-brand-400">
                  {{ formatKg(netKg(weighing), lang) }}
                </span>
              </span>
              <span class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                <span>{{ vehicleOf(weighing.vehicleId)?.plate ?? '—' }}</span>
                <span aria-hidden="true">·</span>
                <span>{{ routeOf(weighing.routeId)?.code ?? '—' }}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {{
                    routeOf(weighing.routeId)
                      ? formatDayLabel(routeOf(weighing.routeId)!.date, lang)
                      : formatTime(weighing.inAt, lang)
                  }}
                </span>
              </span>
              <span
                v-if="!weighingCheck(weighing).ok"
                class="mt-2 inline-flex items-center gap-1.5 rounded-full bg-error-50 px-2 py-0.5 text-[11px] font-medium text-error-600 dark:bg-error-500/15 dark:text-error-500"
              >
                <IconBase name="alert-triangle" :size="12" :stroke-width="2.4" />
                {{ t('scale.pendingBadge') }} {{ formatSignedPct(weighingCheck(weighing).diffPct, lang) }}
              </span>
            </button>
          </li>
        </ul>
        <EmptyState
          v-else
          icon="calculator"
          :title="t('scale.list.empty')"
          :description="t('scale.list.emptyDesc')"
        />
      </aside>

      <!-- ---- Bilhete aberto --------------------------------------------- -->
      <section class="min-w-0 space-y-5">
        <template v-if="selected && selectedCheck">
          <!-- Bruto e tara são digitados aqui; o líquido é conta, nunca campo. -->
          <div class="surface-card rounded-2xl border p-5">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="text-xs tracking-wider text-muted uppercase">{{ t('scale.ticket') }}</p>
                <p class="font-mono text-lg font-bold text-heading">{{ selected.ticket }}</p>
              </div>
              <span class="text-xs text-muted">{{ t('scale.check.tolerance') }}</span>
            </div>

            <div class="mt-4 grid gap-4 sm:grid-cols-3">
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('scale.gross') }}</span>
                <input
                  type="number"
                  :min="0"
                  :step="10"
                  :value="selected.grossKg"
                  :class="numberControl"
                  @input="waste.saveWeighing({ id: selected!.id, grossKg: Number(($event.target as HTMLInputElement).value) || 0 })"
                />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('scale.tare') }}</span>
                <input
                  type="number"
                  :min="0"
                  :step="10"
                  :value="selected.tareKg"
                  :class="numberControl"
                  @input="waste.saveWeighing({ id: selected!.id, tareKg: Number(($event.target as HTMLInputElement).value) || 0 })"
                />
              </label>
              <div class="rounded-lg bg-brand-50/60 px-3 py-2 dark:bg-brand-500/10">
                <span class="block text-sm font-medium text-heading">{{ t('scale.net') }}</span>
                <span class="mt-1 block text-xl font-bold text-brand-700 dark:text-brand-400">
                  {{ formatKg(selectedCheck.net, lang) }}
                </span>
              </div>
            </div>

            <p class="mt-4 rounded-lg border border-themed px-3 py-2 text-center font-mono text-xs text-muted">
              {{ t('scale.formula') }} · {{ formatKg(selected.grossKg, lang) }} −
              {{ formatKg(selected.tareKg, lang) }} =
              <span class="font-semibold text-heading">{{ formatKg(selectedCheck.net, lang) }}</span>
            </p>
          </div>

          <!--
            `key` por bilhete: o seletor de ajuste do ScaleTicket precisa
            renascer junto com as linhas do bilhete escolhido.
          -->
          <ScaleTicket
            :key="selected.id"
            :weighing="selected"
            :materials="waste.materials"
            :vehicle="vehicleOf(selected.vehicleId)"
            :route="routeOf(selected.routeId)"
            :lang="lang"
            editable
            @change-line="(materialId, kg) => waste.setWeighingLine(selected!.id, materialId, kg)"
            @remove-line="(materialId) => waste.removeWeighingLine(selected!.id, materialId)"
            @add-line="(materialId) => waste.setWeighingLine(selected!.id, materialId, 0)"
            @balance="balance"
          />
        </template>

        <div v-else class="surface-card rounded-2xl border">
          <EmptyState icon="calculator" :title="t('scale.list.empty')" :description="t('scale.list.emptyDesc')">
            <template #action>
              <button
                type="button"
                class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
                @click="openNew"
              >
                {{ t('scale.newTicket') }}
              </button>
            </template>
          </EmptyState>
        </div>
      </section>
    </div>

    <!-- ---- Novo bilhete ------------------------------------------------- -->
    <ModalBase
      :open="newOpen"
      :title="t('scale.newTicket')"
      :subtitle="t('scale.formula')"
      size="lg"
      @close="newOpen = false"
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('scale.route') }}</span>
          <select
            :value="form.routeId"
            :class="control"
            @change="pickRoute(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="r in recentRoutes" :key="r.id" :value="r.id">
              {{ r.code }} · {{ formatDayLabel(r.date, lang) }}
            </option>
          </select>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('scale.vehicle') }}</span>
          <select
            :value="form.vehicleId"
            :class="control"
            @change="pickVehicle(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="vehicle in waste.vehicles" :key="vehicle.id" :value="vehicle.id">
              {{ vehicle.plate }} · {{ vehicle.model }}
            </option>
          </select>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('scale.gross') }}</span>
          <input v-model.number="form.grossKg" type="number" :min="0" :step="10" :class="numberControl" />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('scale.tare') }}</span>
          <input v-model.number="form.tareKg" type="number" :min="0" :step="10" :class="numberControl" />
        </label>
        <p class="rounded-lg border border-themed px-3 py-2 text-center font-mono text-xs text-muted sm:col-span-2">
          {{ formatKg(form.grossKg, lang) }} − {{ formatKg(form.tareKg, lang) }} =
          <span class="font-semibold text-heading">
            {{ formatKg(Math.max(0, form.grossKg - form.tareKg), lang) }}
          </span>
        </p>
        <p class="text-xs text-muted sm:col-span-2">
          {{ t('scale.check.title') }}: {{ t('scale.check.tolerance') }}
        </p>
      </div>

      <template #footer>
        <button
          type="button"
          class="focus-ring h-11 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          @click="newOpen = false"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="button"
          class="focus-ring h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="createTicket"
        >
          {{ t('common.save') }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import { DIVERGENT_WEIGHING_TICKET } from '@/data/mock'
import { divergentWeighings, netKg, routeById, vehicleById, weighingByTicket, weighingCheck } from '@/data/query'
import { formatDayLabel, formatKg, formatSignedPct, formatTime } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import ScaleTicket from '@/components/ws/ScaleTicket.vue'

const control =
  'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300'
const numberControl = `${control} text-right font-medium`

interface NewTicketForm {
  routeId: number
  vehicleId: number
  grossKg: number
  tareKg: number
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('scale.title'))

const waste = useWasteStore()
const ui = useUiStore()

// A tela abre no bilhete que NÃO fecha: é a divergência de −3,4% que o
// operador precisa ver antes de qualquer outra coisa.
const selectedId = ref<number | null>(
  weighingByTicket(waste.weighings, DIVERGENT_WEIGHING_TICKET)?.id ?? waste.weighings[0]?.id ?? null
)
const onlyPending = ref(false)
const newOpen = ref(false)
const form = reactive<NewTicketForm>({ routeId: 0, vehicleId: 0, grossKg: 0, tareKg: 0 })

const pending = computed(() => divergentWeighings(waste.weighings))

const list = computed(() => {
  const base = onlyPending.value ? divergentWeighings(waste.weighings) : waste.weighings
  return [...base].sort((a, b) => b.inAt.localeCompare(a.inAt))
})

// O bilhete aberto pode ter saído do filtro — cai no primeiro da lista.
const selected = computed(() => waste.weighings.find((w) => w.id === selectedId.value) ?? list.value[0])

const recentRoutes = computed(() => [...waste.routes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 40))

const selectedCheck = computed(() => (selected.value ? weighingCheck(selected.value) : null))

const vehicleOf = (id: number) => vehicleById(waste.vehicles, id)
const routeOf = (id: number) => routeById(waste.routes, id)

function openNew() {
  const route = recentRoutes.value[0]
  const vehicle = vehicleById(waste.vehicles, route?.vehicleId) ?? waste.vehicles[0]
  form.routeId = route?.id ?? 0
  form.vehicleId = vehicle?.id ?? 0
  // Bruto começa igual à tara: líquido zero até a balança marcar de fato.
  form.grossKg = vehicle?.tareKg ?? 0
  form.tareKg = vehicle?.tareKg ?? 0
  newOpen.value = true
}

function pickRoute(routeId: number) {
  const route = routeById(waste.routes, routeId)
  const vehicle = vehicleById(waste.vehicles, route?.vehicleId)
  form.routeId = routeId
  form.vehicleId = vehicle?.id ?? form.vehicleId
  form.tareKg = vehicle?.tareKg ?? form.tareKg
  form.grossKg = vehicle?.tareKg ?? form.grossKg
}

function pickVehicle(vehicleId: number) {
  const vehicle = vehicleById(waste.vehicles, vehicleId)
  form.vehicleId = vehicleId
  form.tareKg = vehicle?.tareKg ?? form.tareKg
}

function createTicket() {
  const created = waste.saveWeighing({
    routeId: form.routeId,
    vehicleId: form.vehicleId,
    grossKg: form.grossKg,
    tareKg: form.tareKg,
    lines: [],
  })
  selectedId.value = created.id
  onlyPending.value = false
  newOpen.value = false
  ui.notifySuccess(t('scale.saved'))
}

function balance(materialId: number) {
  if (!selected.value) return
  waste.balanceWeighing(selected.value.id, materialId)
  ui.notifySuccess(t('scale.check.fixed'))
}
</script>
