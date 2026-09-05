<template>
  <div>
    <PageHeader :title="t('clients.title')" :subtitle="t('clients.subtitle')">
      <template #action>
        <button
          type="button"
          class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openNew"
        >
          <IconBase name="plus" :size="18" />
          {{ t('clients.new') }}
        </button>
      </template>
    </PageHeader>

    <FilterBar v-model:search="search" :search-placeholder="t('clients.searchPlaceholder')">
      <FilterSelect :value="kind" :label="t('clients.filterKind')" @update:value="setKind">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="k in KINDS" :key="k" :value="k">{{ t(`kind.${k}`) }}</option>
      </FilterSelect>
      <FilterSelect :value="active" :label="t('clients.filterActive')" @update:value="setActive">
        <option value="">{{ t('common.all') }}</option>
        <option value="yes">{{ t('clients.active') }}</option>
        <option value="no">{{ t('clients.inactive') }}</option>
      </FilterSelect>

      <template #action>
        <span class="text-sm text-muted">
          {{ t('common.clientsCount', { count: rows.length }, rows.length) }}
        </span>
      </template>
    </FilterBar>

    <template v-if="pageRows.length">
      <div class="surface-card overflow-hidden rounded-2xl border">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[68rem] text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.name') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.kind') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.frequency') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.materials') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.city') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.since') }}</th>
                <th class="px-5 py-3 font-medium">{{ t('clients.columns.status') }}</th>
                <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="g in pageRows" :key="g.id" class="border-b border-themed last:border-0">
                <td class="px-5 py-3">
                  <button type="button" class="flex items-center gap-3 text-left" @click="selectedId = g.id">
                    <Avatar :src="wsImage(g.avatarSeed, 80, 80)" :name="g.contact" size="sm" />
                    <span class="block max-w-[16rem] min-w-0">
                      <span class="block truncate font-medium text-heading">{{ g.name }}</span>
                      <span class="block truncate text-xs text-muted">{{ g.contact }}</span>
                    </span>
                  </button>
                </td>
                <td class="px-5 py-3 whitespace-nowrap text-muted">{{ t(`kind.${g.kind}`) }}</td>
                <td class="px-5 py-3 whitespace-nowrap text-muted">{{ t(`frequency.${g.frequency}`) }}</td>
                <td class="px-5 py-3">
                  <p class="font-medium text-body">
                    {{ t('common.materialsCount', { count: g.materialIds.length }, g.materialIds.length) }}
                  </p>
                  <p class="max-w-[14rem] truncate text-xs text-muted">{{ materialNames(g.materialIds) }}</p>
                </td>
                <td class="px-5 py-3 whitespace-nowrap text-muted">{{ g.address.city }}/{{ g.address.uf }}</td>
                <td class="px-5 py-3 whitespace-nowrap text-muted">{{ dayDate(g.contractSince, lang) }}</td>
                <td class="px-5 py-3">
                  <div class="flex items-center gap-2">
                    <SwitchToggle
                      size="sm"
                      :model-value="g.active"
                      @update:model-value="waste.toggleGeneratorActive(g.id)"
                    />
                    <span class="text-xs text-muted">{{ g.active ? t('clients.active') : t('clients.inactive') }}</span>
                  </div>
                </td>
                <td class="px-5 py-3">
                  <div class="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      :title="t('common.details')"
                      :aria-label="t('common.details')"
                      class="rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600"
                      @click="selectedId = g.id"
                    >
                      <IconBase name="chart" :size="15" />
                    </button>
                    <button
                      type="button"
                      :title="t('common.edit')"
                      :aria-label="t('common.edit')"
                      class="rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600"
                      @click="openEdit(g)"
                    >
                      <IconBase name="edit" :size="15" />
                    </button>
                    <button
                      type="button"
                      :title="t('common.remove')"
                      :aria-label="t('common.remove')"
                      class="rounded-lg border border-themed p-2 text-muted transition hover:text-error-500"
                      @click="remove(g)"
                    >
                      <IconBase name="trash" :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="mt-6">
        <Pagination :page="current" :total-pages="totalPages" @change="page = $event" />
      </div>
    </template>

    <div v-else class="surface-card rounded-2xl border">
      <EmptyState icon="users" :title="t('clients.empty')" :description="t('clients.emptyDesc')">
        <template #action>
          <button
            type="button"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="resetFilters"
          >
            {{ t('common.clearFilters') }}
          </button>
        </template>
      </EmptyState>
    </div>

    <!-- ---- Painel do cliente: desvio de aterro + acerto do mês ---------- -->
    <Drawer
      :open="selected !== null"
      :title="selected?.name"
      :subtitle="selected ? `${t(`kind.${selected.kind}`)} · ${t(`frequency.${selected.frequency}`)}` : undefined"
      width="max-w-2xl"
      @close="selectedId = null"
    >
      <div v-if="selected && diversion && account" class="space-y-5">
        <div class="surface-card rounded-xl border p-4">
          <div class="flex items-start gap-3">
            <Avatar :src="wsImage(selected.avatarSeed, 96, 96)" :name="selected.contact" size="md" />
            <div class="min-w-0">
              <p class="font-medium text-heading">{{ selected.contact }}</p>
              <p class="truncate text-xs text-muted">{{ selected.email }}</p>
              <p class="text-xs text-muted">{{ selected.phone }}</p>
            </div>
            <span class="ml-auto">
              <Badge v-if="selected.active" color="success" dot>{{ t('clients.active') }}</Badge>
              <Badge v-else color="gray" dot>{{ t('clients.inactive') }}</Badge>
            </span>
          </div>
          <dl class="mt-4 grid gap-3 border-t border-themed pt-4 text-xs sm:grid-cols-2">
            <div>
              <dt class="text-muted">{{ t('clients.form.street') }}</dt>
              <dd class="text-body">{{ selected.address.street }} — {{ selected.address.district }}</dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('clients.columns.city') }}</dt>
              <dd class="text-body">
                {{ selected.address.city }}/{{ selected.address.uf }} · {{ selected.address.zip }}
              </dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('clients.form.cnpj') }}</dt>
              <dd class="text-body">{{ selected.cnpj }}</dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('clients.columns.since') }}</dt>
              <dd class="text-body">{{ dayDate(selected.contractSince, lang) }}</dd>
            </div>
          </dl>
          <div class="mt-4 flex flex-wrap gap-1.5 border-t border-themed pt-4">
            <template v-for="id in selected.materialIds" :key="id">
              <span v-if="materialOf(id)" class="inline-flex items-center gap-1.5 text-xs text-body">
                <StreamPill :stream="materialOf(id)!.stream" size="sm" :with-icon="false" />
                {{ materialOf(id)!.name }}
              </span>
            </template>
          </div>
        </div>

        <label class="flex items-center gap-2 text-sm text-muted">
          <span class="whitespace-nowrap">{{ t('common.month') }}</span>
          <select
            :value="activeMonth"
            class="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
            @change="month = ($event.target as HTMLSelectElement).value"
          >
            <option v-for="m in monthsDesc" :key="m" :value="m">{{ formatMonth(m, lang) }}</option>
          </select>
        </label>

        <section class="surface-card rounded-xl border p-4">
          <h3 class="text-sm font-semibold text-heading">{{ t('clients.diversionTitle') }}</h3>
          <p class="mt-0.5 text-xs text-muted">{{ t('reports.diversion.subtitle') }}</p>
          <div v-if="diversion.totalKg > 0" class="mt-3">
            <DiversionDonut :result="diversion" :lang="lang" :height="260" />
          </div>
          <p v-else class="mt-6 text-center text-sm text-muted">{{ t('reports.diversion.empty') }}</p>
        </section>

        <section class="surface-card rounded-xl border p-4">
          <h3 class="text-sm font-semibold text-heading">{{ t('clients.settlementTitle') }}</h3>
          <p class="mt-0.5 text-xs text-muted">{{ t('clients.settlementNote') }}</p>

          <template v-if="account.lines.length">
            <div class="mt-4 overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead>
                  <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
                    <th class="py-2 pr-3 font-medium">{{ t('reports.finance.columns.material') }}</th>
                    <th class="px-3 py-2 text-right font-medium">{{ t('reports.finance.columns.kg') }}</th>
                    <th class="py-2 pl-3 text-right font-medium">{{ t('reports.finance.columns.value') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="line in account.lines" :key="line.materialId" class="border-b border-themed last:border-0">
                    <td class="py-2 pr-3">
                      <div class="flex items-center gap-2">
                        <StreamPill
                          v-if="materialOf(line.materialId)"
                          :stream="materialOf(line.materialId)!.stream"
                          size="sm"
                          :with-icon="false"
                        />
                        <span class="text-body">{{ materialOf(line.materialId)?.name ?? '—' }}</span>
                      </div>
                    </td>
                    <td class="px-3 py-2 text-right whitespace-nowrap text-muted">{{ formatKg(line.kg, lang) }}</td>
                    <td
                      :class="[
                        'py-2 pl-3 text-right font-medium whitespace-nowrap',
                        line.value < 0 ? 'text-success-600 dark:text-success-500' : 'text-body',
                      ]"
                    >
                      {{ formatSignedCurrency(line.value, lang) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <dl class="mt-4 space-y-2 border-t border-themed pt-4 text-sm">
              <div class="flex items-center justify-between gap-3">
                <dt class="text-muted">{{ t('reports.finance.credits') }}</dt>
                <dd class="font-medium text-success-600 dark:text-success-500">
                  {{ formatCurrency(account.credits, lang) }}
                </dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-muted">{{ t('reports.finance.debits') }}</dt>
                <dd class="font-medium text-body">{{ formatCurrency(account.debits, lang) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3 border-t border-themed pt-2">
                <dt class="font-medium text-heading">{{ t('reports.finance.net') }}</dt>
                <dd
                  :class="[
                    'text-lg font-bold',
                    account.total < 0 ? 'text-success-600 dark:text-success-500' : 'text-heading',
                  ]"
                >
                  {{ formatSignedCurrency(account.total, lang) }}
                </dd>
              </div>
            </dl>

            <!-- Fechar negativo é resultado esperado, não erro de conta. -->
            <div
              v-if="account.total < 0"
              class="mt-4 rounded-xl border border-success-200 bg-success-50 p-4 dark:border-success-500/30 dark:bg-success-500/10"
            >
              <p class="flex items-center gap-2 text-sm font-semibold text-success-700 dark:text-success-500">
                <IconBase name="check-circle" :size="16" />
                {{ t('reports.finance.favorClient') }}
              </p>
              <p class="mt-1 text-xs text-muted">{{ t('reports.finance.note') }}</p>
            </div>
            <div v-else class="mt-4 rounded-xl border border-themed bg-gray-50 p-4 dark:bg-white/5">
              <p class="flex items-center gap-2 text-sm font-semibold text-heading">
                <IconBase name="receipt" :size="16" />
                {{ t('reports.finance.favorCompany') }}
              </p>
              <p class="mt-1 text-xs text-muted">{{ t('reports.finance.note') }}</p>
            </div>
          </template>
          <p v-else class="mt-6 text-center text-sm text-muted">{{ t('reports.finance.empty') }}</p>
        </section>

        <button
          type="button"
          class="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          @click="openEdit(selected)"
        >
          <IconBase name="edit" :size="16" />
          {{ t('clients.edit') }}
        </button>
      </div>
    </Drawer>

    <!-- ---- Cadastro do gerador ------------------------------------------ -->
    <ModalBase
      :open="form !== null"
      :title="form?.id ? t('clients.edit') : t('clients.new')"
      :subtitle="t('clients.subtitle')"
      size="xl"
      @close="form = null"
    >
      <div v-if="form" class="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label :class="label">{{ t('clients.form.name') }}</label>
            <input v-model="form.name" :class="control" />
          </div>
          <div>
            <label :class="label">{{ t('clients.form.kind') }}</label>
            <select v-model="form.kind" :class="control">
              <option v-for="k in KINDS" :key="k" :value="k">{{ t(`kind.${k}`) }}</option>
            </select>
          </div>
          <div>
            <label :class="label">{{ t('clients.form.cnpj') }}</label>
            <input v-model="form.cnpj" :class="control" />
          </div>
          <div>
            <label :class="label">{{ t('clients.form.contact') }}</label>
            <input v-model="form.contact" :class="control" />
          </div>
          <div>
            <label :class="label">{{ t('clients.form.email') }}</label>
            <input v-model="form.email" type="email" :class="control" />
          </div>
          <div>
            <label :class="label">{{ t('clients.form.phone') }}</label>
            <input v-model="form.phone" :class="control" />
          </div>
          <div>
            <label :class="label">{{ t('clients.form.frequency') }}</label>
            <select v-model="form.frequency" :class="control">
              <option v-for="f in FREQUENCIES" :key="f" :value="f">{{ t(`frequency.${f}`) }}</option>
            </select>
          </div>
        </div>

        <div class="grid gap-4 border-t border-themed pt-5 sm:grid-cols-6">
          <div class="sm:col-span-4">
            <label :class="label">{{ t('clients.form.street') }}</label>
            <input v-model="form.street" :class="control" />
          </div>
          <div class="sm:col-span-2">
            <label :class="label">{{ t('clients.form.district') }}</label>
            <input v-model="form.district" :class="control" />
          </div>
          <div class="sm:col-span-3">
            <label :class="label">{{ t('clients.form.city') }}</label>
            <input v-model="form.city" :class="control" />
          </div>
          <div class="sm:col-span-1">
            <label :class="label">{{ t('clients.form.uf') }}</label>
            <input
              :value="form.uf"
              :maxlength="2"
              :class="control"
              @input="form.uf = ($event.target as HTMLInputElement).value.toUpperCase()"
            />
          </div>
          <div class="sm:col-span-2">
            <label :class="label">{{ t('clients.form.zip') }}</label>
            <input v-model="form.zip" :class="control" />
          </div>
        </div>

        <div class="border-t border-themed pt-5">
          <p :class="label">{{ t('clients.form.materials') }}</p>
          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <label
              v-for="m in sortedMaterials"
              :key="m.id"
              :class="[
                'flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm transition',
                form.materialIds.includes(m.id) ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-themed',
              ]"
            >
              <input
                type="checkbox"
                :checked="form.materialIds.includes(m.id)"
                class="h-4 w-4 accent-brand-500"
                @change="toggleMaterial(m.id)"
              />
              <span class="min-w-0 flex-1 truncate text-body">{{ m.name }}</span>
              <StreamPill :stream="m.stream" size="sm" :with-icon="false" />
            </label>
          </div>
        </div>

        <div class="grid gap-4 border-t border-themed pt-5 sm:grid-cols-2">
          <div>
            <label :class="label">{{ t('clients.form.contractSince') }}</label>
            <input v-model="form.contractSince" type="date" :class="control" />
          </div>
          <div class="flex items-end justify-between gap-4 pb-1">
            <span class="text-sm font-medium text-heading">{{ t('clients.form.active') }}</span>
            <SwitchToggle v-model="form.active" />
          </div>
        </div>
      </div>

      <template #footer>
        <button
          type="button"
          class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          @click="form = null"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="submit"
        >
          <IconBase name="check" :size="16" />
          {{ t('common.save') }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import { wsImage } from '@/data/mock'
import { diversionRate, lastMonths, materialById, materialsSorted, monthRange, settlement } from '@/data/query'
import { formatCurrency, formatDate, formatKg, formatMonth, formatSignedCurrency } from '@/lib/format'
import type { Frequency, Generator, GeneratorKind } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Pagination from '@/components/ui/Pagination.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Avatar from '@/components/ui/Avatar.vue'
import Badge from '@/components/ui/Badge.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Drawer from '@/components/ui/Drawer.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import StreamPill from '@/components/ws/StreamPill.vue'
import DiversionDonut from '@/components/ws/DiversionDonut.vue'

const KINDS: GeneratorKind[] = ['condominio', 'escola', 'industria', 'comercio', 'evento']
const FREQUENCIES: Frequency[] = ['semanal', 'quinzenal', 'mensal', 'sob-demanda']
const PAGE_SIZE = 8

const control =
  'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'
const label = 'mb-1.5 block text-sm font-medium text-heading'

/** "YYYY-MM-DD" vira data local: sem a hora o `Date` lê como UTC e volta um dia. */
const dayDate = (day: string, lng: string) => formatDate(`${day}T00:00:00`, lng)

interface FormState {
  id?: number
  name: string
  kind: GeneratorKind
  cnpj: string
  contact: string
  email: string
  phone: string
  street: string
  district: string
  city: string
  uf: string
  zip: string
  frequency: Frequency
  materialIds: number[]
  contractSince: string
  active: boolean
}

function emptyForm(contractSince: string): FormState {
  return {
    name: '',
    kind: 'condominio',
    cnpj: '',
    contact: '',
    email: '',
    phone: '',
    street: '',
    district: '',
    city: '',
    uf: 'SP',
    zip: '',
    frequency: 'semanal',
    materialIds: [],
    contractSince,
    active: true,
  }
}

function toForm(generator: Generator): FormState {
  return {
    id: generator.id,
    name: generator.name,
    kind: generator.kind,
    cnpj: generator.cnpj,
    contact: generator.contact,
    email: generator.email,
    phone: generator.phone,
    street: generator.address.street,
    district: generator.address.district,
    city: generator.address.city,
    uf: generator.address.uf,
    zip: generator.address.zip,
    frequency: generator.frequency,
    materialIds: [...generator.materialIds],
    contractSince: generator.contractSince,
    active: generator.active,
  }
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('clients.title'))

const waste = useWasteStore()
const ui = useUiStore()

const search = ref('')
const kind = ref('')
const active = ref('')
const page = ref(1)

const form = ref<FormState | null>(null)
const selectedId = ref<number | null>(null)
const month = ref('')

// O "agora" é resolvido UMA vez e desce para as funções de `query.ts`.
const ctx = computed(() => ({ weighings: waste.weighings, routes: waste.routes, materials: waste.materials }))
const months = computed(() => lastMonths(waste.seededAt, 6))
const monthsDesc = computed(() => [...months.value].reverse())
const activeMonth = computed(() => month.value || months.value[months.value.length - 1])
const sortedMaterials = computed(() => materialsSorted(waste.materials))
const today = computed(() => new Date(waste.seededAt).toISOString().slice(0, 10))

const rows = computed(() => {
  const q = search.value.trim().toLowerCase()
  return waste.generators
    .filter((g) => {
      if (kind.value && g.kind !== kind.value) return false
      if (active.value === 'yes' && !g.active) return false
      if (active.value === 'no' && g.active) return false
      if (!q) return true
      return [g.name, g.contact, g.address.district, g.address.city].some((v) => v.toLowerCase().includes(q))
    })
    .sort((a, b) => a.name.localeCompare(b.name))
})

const totalPages = computed(() => Math.max(1, Math.ceil(rows.value.length / PAGE_SIZE)))
const current = computed(() => Math.min(page.value, totalPages.value))
const pageRows = computed(() => rows.value.slice((current.value - 1) * PAGE_SIZE, current.value * PAGE_SIZE))

const selected = computed(() =>
  selectedId.value ? (waste.generators.find((g) => g.id === selectedId.value) ?? null) : null
)

// Mecânicas 4 e 5 do cliente aberto: desvio derivado das pesagens e acerto do mês.
const diversion = computed(() =>
  selected.value ? diversionRate(ctx.value, monthRange(activeMonth.value), selected.value.id) : null
)
const account = computed(() => (selected.value ? settlement(ctx.value, selected.value.id, activeMonth.value) : null))

watch(search, () => {
  page.value = 1
})

function setKind(value: string) {
  kind.value = value
  page.value = 1
}

function setActive(value: string) {
  active.value = value
  page.value = 1
}

function resetFilters() {
  search.value = ''
  kind.value = ''
  active.value = ''
  page.value = 1
}

function openNew() {
  form.value = emptyForm(today.value)
}

function openEdit(generator: Generator) {
  form.value = toForm(generator)
}

const materialOf = (id: number) => materialById(waste.materials, id)

function materialNames(ids: number[]) {
  return ids
    .map((id) => materialOf(id)?.name)
    .filter((n): n is string => Boolean(n))
    .slice(0, 3)
    .join(' · ')
}

function submit() {
  if (!form.value) return
  const f = form.value
  waste.saveGenerator({
    id: f.id,
    name: f.name.trim() || t('clients.new'),
    kind: f.kind,
    cnpj: f.cnpj,
    contact: f.contact,
    email: f.email,
    phone: f.phone,
    address: { street: f.street, district: f.district, city: f.city, uf: f.uf, zip: f.zip },
    frequency: f.frequency,
    materialIds: f.materialIds,
    contractSince: f.contractSince,
    active: f.active,
  })
  ui.notifySuccess(t('clients.saved'))
  form.value = null
}

function remove(generator: Generator) {
  if (!window.confirm(t('clients.confirmRemove'))) return
  if (selectedId.value === generator.id) selectedId.value = null
  waste.removeGenerator(generator.id)
  ui.notify(t('clients.removed'), 'warning')
}

function toggleMaterial(id: number) {
  if (!form.value) return
  form.value.materialIds = form.value.materialIds.includes(id)
    ? form.value.materialIds.filter((m) => m !== id)
    : [...form.value.materialIds, id]
}
</script>
