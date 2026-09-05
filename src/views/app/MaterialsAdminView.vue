<template>
  <div>
    <PageHeader :title="t('materialsAdmin.title')" :subtitle="t('materialsAdmin.subtitle')">
      <template #action>
        <button
          type="button"
          class="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openNew"
        >
          <IconBase name="plus" :size="18" />
          {{ t('materialsAdmin.new') }}
        </button>
      </template>
    </PageHeader>

    <FilterBar v-model:search="search" :search-placeholder="t('common.search')">
      <FilterSelect :value="stream" :label="t('common.stream')" @update:value="stream = $event">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="s in STREAMS" :key="s" :value="s">{{ t(`stream.${s}`) }}</option>
      </FilterSelect>
      <FilterSelect :value="wasteClass" :label="t('common.class')" @update:value="wasteClass = $event">
        <option value="">{{ t('common.all') }}</option>
        <option v-for="c in CLASSES" :key="c" :value="c">{{ t(`wasteClass.${c}`) }}</option>
      </FilterSelect>

      <template #action>
        <span class="text-sm text-muted">{{ t('common.itemsCount', { count: rows.length }, rows.length) }}</span>
      </template>
    </FilterBar>

    <div v-if="rows.length" class="surface-card overflow-hidden rounded-2xl border">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[68rem] text-left text-sm">
          <thead>
            <tr class="border-b border-themed text-xs tracking-wider text-muted uppercase">
              <th class="px-5 py-3 font-medium">{{ t('materialsAdmin.columns.name') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('materialsAdmin.columns.stream') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('materialsAdmin.columns.class') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('materialsAdmin.columns.price') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('materialsAdmin.columns.co2') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('materialsAdmin.columns.destination') }}</th>
              <th class="px-5 py-3 font-medium">{{ t('materialsAdmin.columns.accepted') }}</th>
              <th class="px-5 py-3 text-right font-medium">{{ t('common.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in rows" :key="m.id" class="border-b border-themed last:border-0">
              <td class="px-5 py-3">
                <div class="flex items-center gap-3">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
                    :style="{ backgroundColor: m.color }"
                  >
                    <IconBase :name="m.icon" :size="17" />
                  </span>
                  <div class="max-w-[16rem] min-w-0">
                    <p class="truncate font-medium text-heading">{{ m.name }}</p>
                    <p class="truncate text-xs text-muted">{{ m.howToPrepare }}</p>
                  </div>
                </div>
              </td>
              <td class="px-5 py-3">
                <StreamPill :stream="m.stream" size="sm" />
              </td>
              <td class="px-5 py-3">
                <ClassBadge :waste-class="m.wasteClass" size="sm" />
              </td>
              <!-- Preço negativo = a empresa paga ao gerador: crédito, em verde. -->
              <td class="px-5 py-3 text-right whitespace-nowrap">
                <span
                  :class="['font-semibold', m.pricePerTon < 0 ? 'text-success-600 dark:text-success-500' : 'text-body']"
                >
                  {{ formatSignedCurrency(m.pricePerTon, lang) }}
                </span>
                <span v-if="m.pricePerTon !== 0" class="mt-1 block">
                  <Badge :color="m.pricePerTon < 0 ? 'success' : 'gray'">
                    {{ m.pricePerTon < 0 ? t('materialsAdmin.credit') : t('materialsAdmin.debit') }}
                  </Badge>
                </span>
              </td>
              <td class="px-5 py-3 text-right whitespace-nowrap text-muted">
                {{ formatNumber(m.co2FactorPerKg, lang) }}
              </td>
              <td class="px-5 py-3">
                <p class="max-w-[14rem] truncate text-body">{{ m.destination }}</p>
                <p v-if="!m.accepted && m.refusalReason" class="max-w-[14rem] truncate text-xs text-error-500">
                  {{ m.refusalReason }}
                </p>
              </td>
              <td class="px-5 py-3">
                <div class="flex items-center gap-2">
                  <SwitchToggle
                    size="sm"
                    :model-value="m.accepted"
                    @update:model-value="waste.saveMaterial({ id: m.id, accepted: $event })"
                  />
                  <span class="text-xs text-muted">{{ m.accepted ? t('common.yes') : t('common.no') }}</span>
                </div>
              </td>
              <td class="px-5 py-3">
                <div class="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    :title="t('common.edit')"
                    :aria-label="t('common.edit')"
                    class="rounded-lg border border-themed p-2 text-muted transition hover:text-brand-600"
                    @click="openEdit(m)"
                  >
                    <IconBase name="edit" :size="15" />
                  </button>
                  <button
                    type="button"
                    :title="t('common.remove')"
                    :aria-label="t('common.remove')"
                    class="rounded-lg border border-themed p-2 text-muted transition hover:text-error-500"
                    @click="remove(m)"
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

    <div v-else class="surface-card rounded-2xl border">
      <EmptyState icon="package" :title="t('materialsAdmin.empty')" :description="t('materialsAdmin.emptyDesc')">
        <template #action>
          <button
            type="button"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="openNew"
          >
            {{ t('materialsAdmin.new') }}
          </button>
        </template>
      </EmptyState>
    </div>

    <ModalBase
      :open="form !== null"
      :title="form?.id ? t('materialsAdmin.edit') : t('materialsAdmin.new')"
      :subtitle="t('materialsAdmin.subtitle')"
      size="xl"
      @close="form = null"
    >
      <div v-if="form" class="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label :class="label">{{ t('materialsAdmin.form.name') }}</label>
            <input v-model="form.name" :class="control" />
          </div>
          <div>
            <label :class="label">{{ t('materialsAdmin.form.stream') }}</label>
            <select v-model="form.stream" :class="control">
              <option v-for="s in STREAMS" :key="s" :value="s">{{ t(`stream.${s}`) }}</option>
            </select>
          </div>
          <div>
            <label :class="label">{{ t('materialsAdmin.form.class') }}</label>
            <select v-model="form.wasteClass" :class="control">
              <option v-for="c in CLASSES" :key="c" :value="c">
                {{ t(`wasteClass.${c}`) }} · {{ t(`wasteClass.${c}_desc`) }}
              </option>
            </select>
          </div>
          <div>
            <label :class="label">{{ t('materialsAdmin.form.price') }}</label>
            <input v-model.number="form.pricePerTon" type="number" :step="10" :class="control" />
            <p :class="hint">{{ t('materialsAdmin.form.priceHint') }}</p>
            <p class="mt-1 text-xs">
              <span :class="form.pricePerTon < 0 ? 'font-medium text-success-600 dark:text-success-500' : 'text-muted'">
                {{ formatSignedCurrency(form.pricePerTon, lang) }} ·
                {{ form.pricePerTon < 0 ? t('materialsAdmin.credit') : t('materialsAdmin.debit') }}
              </span>
            </p>
          </div>
          <div>
            <label :class="label">{{ t('materialsAdmin.form.co2') }}</label>
            <input v-model.number="form.co2FactorPerKg" type="number" :step="0.1" :min="0" :class="control" />
            <p :class="hint">{{ t('materialsAdmin.form.co2Hint') }}</p>
          </div>
          <div class="sm:col-span-2">
            <label :class="label">{{ t('materialsAdmin.form.destination') }}</label>
            <input v-model="form.destination" :class="control" />
          </div>
          <div class="sm:col-span-2">
            <label :class="label">{{ t('materialsAdmin.form.howToPrepare') }}</label>
            <textarea
              v-model="form.howToPrepare"
              :rows="3"
              class="focus-ring w-full rounded-lg border border-themed bg-transparent p-3 text-sm text-body outline-none focus:border-brand-300"
            />
          </div>
        </div>

        <div class="space-y-4 border-t border-themed pt-5">
          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0">
              <p class="text-sm font-medium text-heading">{{ t('materialsAdmin.form.accepted') }}</p>
              <p class="mt-0.5 text-xs text-muted">{{ t('materialsAdmin.subtitle') }}</p>
            </div>
            <SwitchToggle v-model="form.accepted" />
          </div>
          <div v-if="!form.accepted">
            <label :class="label">{{ t('materialsAdmin.form.refusalReason') }}</label>
            <input v-model="form.refusalReason" :class="control" />
          </div>
        </div>

        <div class="grid gap-4 border-t border-themed pt-5 sm:grid-cols-2">
          <div>
            <label :class="label">{{ t('materialsAdmin.form.icon') }}</label>
            <div class="flex items-center gap-3">
              <span
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white"
                :style="{ backgroundColor: form.color }"
              >
                <IconBase :name="form.icon" :size="19" />
              </span>
              <input v-model="form.icon" :class="control" />
            </div>
          </div>
          <div>
            <label :class="label">{{ t('materialsAdmin.form.color') }}</label>
            <div class="flex items-center gap-3">
              <input
                v-model="form.color"
                type="color"
                class="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-themed bg-transparent"
              />
              <input v-model="form.color" :class="control" />
            </div>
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
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import { materialsSorted, searchMaterials } from '@/data/query'
import { formatNumber, formatSignedCurrency } from '@/lib/format'
import type { Material, Stream, WasteClass } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Badge from '@/components/ui/Badge.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import StreamPill from '@/components/ws/StreamPill.vue'
import ClassBadge from '@/components/ws/ClassBadge.vue'

const STREAMS: Stream[] = ['reciclavel', 'organico', 'rejeito', 'perigoso']
const CLASSES: WasteClass[] = ['I', 'II-A', 'II-B']

const control =
  'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'
const label = 'mb-1.5 block text-sm font-medium text-heading'
const hint = 'mt-1 text-xs text-muted'

interface FormState {
  id?: number
  name: string
  stream: Stream
  wasteClass: WasteClass
  pricePerTon: number
  co2FactorPerKg: number
  destination: string
  howToPrepare: string
  accepted: boolean
  refusalReason: string
  icon: string
  color: string
}

const EMPTY_FORM: FormState = {
  name: '',
  stream: 'reciclavel',
  wasteClass: 'II-B',
  pricePerTon: 0,
  co2FactorPerKg: 0,
  destination: '',
  howToPrepare: '',
  accepted: true,
  refusalReason: '',
  icon: 'package',
  color: '#1f9d55',
}

function toForm(material: Material): FormState {
  return {
    id: material.id,
    name: material.name,
    stream: material.stream,
    wasteClass: material.wasteClass,
    pricePerTon: material.pricePerTon,
    co2FactorPerKg: material.co2FactorPerKg,
    destination: material.destination,
    howToPrepare: material.howToPrepare,
    accepted: material.accepted,
    refusalReason: material.refusalReason ?? '',
    icon: material.icon,
    color: material.color,
  }
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('materialsAdmin.title'))

const waste = useWasteStore()
const ui = useUiStore()

const search = ref('')
const stream = ref('')
const wasteClass = ref('')
const form = ref<FormState | null>(null)

const rows = computed(() => {
  let list = searchMaterials(waste.materials, search.value)
  if (stream.value) list = list.filter((m) => m.stream === stream.value)
  if (wasteClass.value) list = list.filter((m) => m.wasteClass === wasteClass.value)
  return materialsSorted(list)
})

function openNew() {
  form.value = { ...EMPTY_FORM }
}

function openEdit(material: Material) {
  form.value = toForm(material)
}

function submit() {
  if (!form.value) return
  const f = form.value
  waste.saveMaterial({
    id: f.id,
    name: f.name.trim() || t('materialsAdmin.new'),
    stream: f.stream,
    wasteClass: f.wasteClass,
    pricePerTon: f.pricePerTon,
    co2FactorPerKg: f.co2FactorPerKg,
    destination: f.destination,
    howToPrepare: f.howToPrepare,
    accepted: f.accepted,
    // O motivo da recusa só faz sentido quando o material não é aceito.
    refusalReason: f.accepted ? undefined : f.refusalReason,
    icon: f.icon,
    color: f.color,
  })
  ui.notifySuccess(t('materialsAdmin.saved'))
  form.value = null
}

function remove(material: Material) {
  if (!window.confirm(t('materialsAdmin.confirmRemove'))) return
  waste.removeMaterial(material.id)
  ui.notify(t('materialsAdmin.removed'), 'warning')
}
</script>
