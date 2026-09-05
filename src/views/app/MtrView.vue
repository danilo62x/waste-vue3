<template>
  <div>
    <PageHeader :title="t('mtr.title')" :subtitle="t('mtr.subtitle')">
      <template #action>
        <button
          type="button"
          class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="createDraft"
        >
          <IconBase name="plus" :size="18" />
          {{ t('mtr.new') }}
        </button>
      </template>
    </PageHeader>

    <!-- ---- Editor + prévia: a recusa aparece sem clique nenhum ---------- -->
    <section v-if="selected" class="mb-6 grid gap-5 xl:grid-cols-5">
      <div class="surface-card rounded-2xl border xl:col-span-3">
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-themed px-5 py-4">
          <div class="min-w-0">
            <p class="text-xs tracking-wider text-muted uppercase">{{ t('mtr.number') }}</p>
            <p class="font-mono text-lg font-bold text-heading">{{ selected.number }}</p>
          </div>
          <div class="flex items-center gap-2">
            <StatusPill kind="mtr" :status="selected.status" size="sm" />
            <button
              type="button"
              :title="t('common.close')"
              :aria-label="t('common.close')"
              :class="iconButton"
              @click="selectedId = null"
            >
              <IconBase name="x" :size="16" />
            </button>
          </div>
        </header>
        <div class="p-5">
          <MtrForm
            :mtr="selected"
            :generators="waste.generators"
            :transporters="waste.transporters"
            :destinations="waste.destinations"
            :materials="waste.materials"
            :lang="lang"
            @change="(patch) => waste.saveMtr({ id: selected!.id, ...patch })"
            @issue="issue(selected!)"
          />
        </div>
      </div>

      <div class="space-y-3 xl:col-span-2">
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="text-sm font-semibold text-heading">{{ t('mtr.preview') }}</h2>
            <p class="mt-0.5 text-xs text-muted">{{ t('mtr.previewHint') }}</p>
          </div>
          <button
            type="button"
            class="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            @click="print"
          >
            <IconBase name="printer" :size="14" />
            {{ t('mtr.print') }}
          </button>
        </div>
        <MtrPreview
          :mtr="selected"
          :generator="generatorById(waste.generators, selected.generatorId)"
          :transporter="transporterById(waste.transporters, selected.transporterId)"
          :destination="destinationById(waste.destinations, selected.destinationId)"
          :materials="waste.materials"
          :lang="lang"
        />
      </div>
    </section>

    <FilterBar v-model:search="search" :search-placeholder="t('common.search')">
      <FilterSelect :value="status" :label="t('mtr.statusFilter')" @update:value="status = $event">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`mtrStatus.${s}`) }}</option>
      </FilterSelect>
      <button
        v-if="drafts.length > 0"
        type="button"
        class="focus-ring inline-flex items-center gap-1.5 rounded-full bg-warning-50 px-3 py-1.5 text-xs font-medium text-warning-700 transition hover:bg-warning-100 dark:bg-warning-500/15 dark:text-warning-500"
        @click="status = 'rascunho'"
      >
        <IconBase name="alert-triangle" :size="13" :stroke-width="2.2" />
        {{ t('mtr.draftBadge') }} · {{ drafts.length }}
      </button>
    </FilterBar>

    <DataTable v-if="rows.length" :columns="columns" :data="rows" :page-size="10" :searchable="false" />
    <div v-else class="surface-card rounded-2xl border">
      <EmptyState icon="file-text" :title="t('mtr.empty')" :description="t('mtr.emptyDesc')">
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
</template>

<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ColumnDef } from '@tanstack/vue-table'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import {
  destinationById,
  draftMtrs,
  generatorById,
  mtrTotalKg,
  mtrValidate,
  slugify,
  transporterById,
} from '@/data/query'
import { formatDate, formatKg } from '@/lib/format'
import type { Mtr, MtrStatus } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import DataTable from '@/components/ui/DataTable.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import StatusPill from '@/components/ws/StatusPill.vue'
import MtrForm from '@/components/ws/MtrForm.vue'
import MtrPreview from '@/components/ws/MtrPreview.vue'

const STATUSES: MtrStatus[] = ['rascunho', 'emitido', 'recebido', 'cancelado']

const iconButton =
  'focus-ring rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600 dark:hover:text-brand-400'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('mtr.title'))

const waste = useWasteStore()
const ui = useUiStore()

// A tela abre num rascunho: é lá que a recusa da emissão fica explicada,
// com o motivo em português — inclusive a classe fora da licença.
const selectedId = ref<number | null>(draftMtrs(waste.mtrs)[0]?.id ?? waste.mtrs[0]?.id ?? null)
const status = ref('')
const search = ref('')

const selected = computed(() => waste.mtrs.find((m) => m.id === selectedId.value))
const drafts = computed(() => draftMtrs(waste.mtrs))

const rows = computed(() => {
  const term = slugify(search.value)
  return waste.mtrs
    .filter((mtr) => {
      if (status.value && mtr.status !== status.value) return false
      if (!term) return true
      const generator = generatorById(waste.generators, mtr.generatorId)
      const destination = destinationById(waste.destinations, mtr.destinationId)
      return slugify(`${mtr.number} ${generator?.name ?? ''} ${destination?.name ?? ''}`).includes(term)
    })
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))
})

function clearFilters() {
  status.value = ''
  search.value = ''
}

function print() {
  window.print()
}

function createDraft() {
  const draft = waste.saveMtr({})
  selectedId.value = draft.id
  status.value = ''
  ui.notify(t('mtr.saved'), 'info')
}

function issue(mtr: Mtr) {
  const validation = waste.issueMtr(mtr.id)
  if (validation.ok) ui.notifySuccess(t('mtr.issued', { number: mtr.number }))
  // A recusa não some da tela: o MtrForm continua listando cada pendência.
  else ui.notifyError(t('mtr.refusedTitle'))
}

function markReceived(mtr: Mtr) {
  waste.setMtrStatus(mtr.id, 'recebido')
  ui.notifySuccess(t('mtr.received'))
}

function markCanceled(mtr: Mtr) {
  waste.setMtrStatus(mtr.id, 'cancelado')
  ui.notify(t('mtr.canceled'), 'warning')
}

// As células são funções de render (`h`) porque o @tanstack/vue-table entrega
// cada coluna ao `FlexRender` — o equivalente direto do JSX do React.
const columns = computed<ColumnDef<Mtr, unknown>[]>(() => [
  {
    id: 'number',
    header: t('mtr.columns.number'),
    accessorFn: (mtr) => mtr.number,
    cell: ({ row }) => {
      const mtr = row.original
      const pendings =
        mtr.status === 'rascunho'
          ? mtrValidate(mtr, {
              generators: waste.generators,
              transporters: waste.transporters,
              destinations: waste.destinations,
              materials: waste.materials,
            }).missing.length
          : 0
      return h('div', { class: 'min-w-0' }, [
        h(
          'button',
          {
            type: 'button',
            class:
              'focus-ring block truncate font-mono text-sm font-semibold text-heading transition hover:text-brand-600 dark:hover:text-brand-400',
            onClick: () => {
              selectedId.value = mtr.id
            },
          },
          mtr.number
        ),
        mtr.status === 'rascunho'
          ? h(
              'span',
              {
                class:
                  'mt-1 inline-flex items-center gap-1.5 rounded-full bg-warning-50 px-2 py-0.5 text-[11px] font-medium text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
              },
              [
                h(IconBase, { name: 'alert-triangle', size: 11, strokeWidth: 2.4 }),
                t('mtr.draftBadge'),
                pendings > 0 ? h('span', `· ${t('common.reasonsCount', { count: pendings }, pendings)}`) : null,
              ]
            )
          : null,
      ])
    },
  },
  {
    id: 'generator',
    header: t('mtr.columns.generator'),
    accessorFn: (mtr) => generatorById(waste.generators, mtr.generatorId)?.name ?? '—',
    cell: ({ row }) => {
      const generator = generatorById(waste.generators, row.original.generatorId)
      return h('div', { class: 'max-w-[14rem]' }, [
        h('span', { class: 'block truncate text-body' }, generator?.name ?? '—'),
        h(
          'span',
          { class: 'block truncate text-xs text-muted' },
          generator ? `${generator.address.city}/${generator.address.uf}` : t('mtr.issues.generator')
        ),
      ])
    },
  },
  {
    id: 'destination',
    header: t('mtr.columns.destination'),
    accessorFn: (mtr) => destinationById(waste.destinations, mtr.destinationId)?.name ?? '—',
    cell: ({ row }) => {
      const destination = destinationById(waste.destinations, row.original.destinationId)
      return h('div', { class: 'max-w-[14rem]' }, [
        h('span', { class: 'block truncate text-body' }, destination?.name ?? '—'),
        h(
          'span',
          { class: 'block truncate text-xs text-muted' },
          destination ? t(`destinationKind.${destination.kind}`) : t('mtr.issues.destination')
        ),
      ])
    },
  },
  {
    id: 'kg',
    header: t('mtr.columns.kg'),
    accessorFn: (mtr) => mtrTotalKg(mtr),
    cell: ({ row }) =>
      h('span', { class: 'whitespace-nowrap font-medium text-heading' }, formatKg(mtrTotalKg(row.original), lang.value)),
  },
  {
    id: 'status',
    header: t('mtr.columns.status'),
    accessorFn: (mtr) => mtr.status,
    cell: ({ row }) => h(StatusPill, { kind: 'mtr', status: row.original.status, size: 'sm' }),
  },
  {
    id: 'issuedAt',
    header: t('mtr.columns.issuedAt'),
    accessorFn: (mtr) => mtr.issuedAt,
    cell: ({ row }) =>
      h('span', { class: 'whitespace-nowrap text-muted' }, formatDate(row.original.issuedAt.slice(0, 10), lang.value)),
  },
  {
    id: 'actions',
    header: t('common.actions'),
    enableSorting: false,
    cell: ({ row }) => {
      const mtr = row.original
      return h('div', { class: 'flex items-center justify-end gap-1' }, [
        h(
          'button',
          {
            type: 'button',
            title: t('common.edit'),
            'aria-label': t('common.edit'),
            class: iconButton,
            onClick: () => {
              selectedId.value = mtr.id
            },
          },
          [h(IconBase, { name: 'edit', size: 15 })]
        ),
        mtr.status === 'emitido'
          ? h(
              'button',
              {
                type: 'button',
                title: t('mtr.markReceived'),
                'aria-label': t('mtr.markReceived'),
                class: `${iconButton} hover:text-success-600`,
                onClick: () => markReceived(mtr),
              },
              [h(IconBase, { name: 'check-circle', size: 15 })]
            )
          : null,
        mtr.status !== 'cancelado'
          ? h(
              'button',
              {
                type: 'button',
                title: t('mtr.markCanceled'),
                'aria-label': t('mtr.markCanceled'),
                class: `${iconButton} hover:border-error-300 hover:text-error-500`,
                onClick: () => markCanceled(mtr),
              },
              [h(IconBase, { name: 'ban', size: 15 })]
            )
          : null,
      ])
    },
  },
])
</script>
