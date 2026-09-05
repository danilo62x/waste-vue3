<template>
  <div class="space-y-5">
    <!-- ---- Os três elos ---- -->
    <div class="grid gap-4 sm:grid-cols-3">
      <label class="block">
        <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('mtr.generator') }}</span>
        <select
          :value="mtr.generatorId ?? ''"
          :class="selectClass"
          @change="emit('change', { generatorId: toId(($event.target as HTMLSelectElement).value) })"
        >
          <option value="">—</option>
          <option v-for="g in generators" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
      </label>

      <label class="block">
        <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('mtr.transporter') }}</span>
        <select
          :value="mtr.transporterId ?? ''"
          :class="selectClass"
          @change="emit('change', { transporterId: toId(($event.target as HTMLSelectElement).value) })"
        >
          <option value="">—</option>
          <option v-for="tr in transporters" :key="tr.id" :value="tr.id">{{ tr.name }}</option>
        </select>
      </label>

      <label class="block">
        <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('mtr.destination') }}</span>
        <select
          :value="mtr.destinationId ?? ''"
          :class="selectClass"
          @change="emit('change', { destinationId: toId(($event.target as HTMLSelectElement).value) })"
        >
          <option value="">—</option>
          <option v-for="d in destinations" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>
      </label>
    </div>

    <div
      v-if="destination"
      class="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-themed px-4 py-3 text-xs"
    >
      <span class="text-muted">
        {{ t('mtr.licensed') }}:
        <span class="inline-flex flex-wrap gap-1 align-middle">
          <ClassBadge v-for="c in destination.licensedClasses" :key="c" :waste-class="c" size="sm" />
        </span>
      </span>
      <span class="text-muted">
        {{ t('mtr.licenseUntil') }}:
        <span class="text-body">{{ formatDate(destination.licenseUntil, lang) }}</span>
      </span>
      <span class="text-muted">{{ t(`destinationKind.${destination.kind}`) }}</span>
    </div>

    <!-- ---- Linhas do manifesto ---- -->
    <div class="surface-card rounded-xl border">
      <div class="flex items-center justify-between border-b border-themed px-4 py-3">
        <h4 class="text-sm font-semibold text-heading">{{ t('mtr.lines') }}</h4>
        <button
          type="button"
          class="focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          @click="addLine"
        >
          <IconBase name="plus" :size="14" />
          {{ t('mtr.addLine') }}
        </button>
      </div>

      <ul class="divide-y divide-themed">
        <li v-for="(line, index) in mtr.lines" :key="index" class="flex flex-wrap items-end gap-3 px-4 py-3">
          <label class="min-w-0 flex-1">
            <span class="mb-1 block text-xs text-muted">{{ t('mtr.material') }}</span>
            <select
              :value="line.materialId || ''"
              :class="selectClass"
              @change="setLine(index, { materialId: Number(($event.target as HTMLSelectElement).value) })"
            >
              <option value="">—</option>
              <option v-for="m in materials" :key="m.id" :value="m.id">{{ m.name }}</option>
            </select>
          </label>
          <label class="w-32">
            <span class="mb-1 block text-xs text-muted">{{ t('mtr.kg') }}</span>
            <input
              type="number"
              :min="0"
              :step="10"
              :value="line.kg"
              class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-right text-sm text-body"
              @input="setLine(index, { kg: Number(($event.target as HTMLInputElement).value) || 0 })"
            />
          </label>
          <div class="pb-2.5">
            <ClassBadge :waste-class="materialOf(line.materialId)?.wasteClass ?? line.wasteClass" size="sm" />
            <span
              v-if="notLicensed(line.wasteClass)"
              class="ml-2 inline-flex items-center gap-1 text-xs font-medium text-error-600 dark:text-error-500"
            >
              <IconBase name="ban" :size="12" :stroke-width="2.4" />
            </span>
          </div>
          <button
            type="button"
            :aria-label="t('common.remove')"
            class="mb-3 text-gray-400 transition hover:text-error-500"
            @click="removeLine(index)"
          >
            <IconBase name="trash" :size="16" />
          </button>
        </li>
        <li v-if="!mtr.lines.length" class="px-4 py-6 text-center text-sm text-muted">
          {{ t('mtr.issues.noLines') }}
        </li>
      </ul>

      <div class="flex items-center justify-between border-t border-themed px-4 py-3 text-sm">
        <span class="text-muted">{{ t('mtr.totalKg') }}</span>
        <span class="font-semibold text-heading">{{ formatKg(mtrTotalKg(mtr), lang) }}</span>
      </div>
    </div>

    <!-- ---- Recusa explicada ---- -->
    <div
      v-if="!validation.ok"
      class="rounded-xl border border-error-200 bg-error-50/70 p-4 dark:border-error-500/30 dark:bg-error-500/10"
    >
      <p class="flex items-center gap-2 text-sm font-semibold text-error-700 dark:text-error-400">
        <IconBase name="alert-triangle" :size="16" :stroke-width="2.2" />
        {{ t('mtr.refusedTitle') }}
        <span class="font-normal text-muted">
          · {{ t('common.reasonsCount', { count: validation.missing.length }, validation.missing.length) }}
        </span>
      </p>
      <p class="mt-1 text-xs text-muted">{{ t('mtr.refusedText') }}</p>
      <ul class="mt-3 space-y-1.5">
        <li v-for="(issue, i) in validation.missing" :key="`${issue.key}-${i}`" class="flex gap-2 text-sm text-body">
          <IconBase name="x" :size="15" class="mt-0.5 shrink-0 text-error-500" :stroke-width="2.4" />
          <span>{{ t(issue.key, issue.params ?? {}) }}</span>
        </li>
      </ul>
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <button
        type="button"
        :disabled="!validation.ok"
        class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        @click="emit('issue')"
      >
        <IconBase name="file-text" :size="16" />
        {{ t('mtr.issue') }}
      </button>
      <span v-if="validation.ok" class="inline-flex items-center gap-1.5 text-sm text-success-600 dark:text-success-500">
        <IconBase name="check-circle" :size="15" :stroke-width="2.2" />
        {{ t('settings.licenses.valid') }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import ClassBadge from './ClassBadge.vue'
import { mtrTotalKg, mtrValidate } from '@/data/query'
import { formatDate, formatKg } from '@/lib/format'
import type { Destination, Generator, Material, Mtr, MtrLine, Transporter, WasteClass } from '@/data/types'

/**
 * Formulário do manifesto.
 *
 * A validação roda a cada tecla: o botão de emitir só libera com os três elos
 * preenchidos, com linha válida e com a classe dentro da licença do
 * destinador. Quando não libera, a lista abaixo diz **exatamente** o que falta
 * — inclusive "esse destinador não é licenciado para classe I".
 */
const props = withDefaults(
  defineProps<{
    mtr: Mtr
    generators: Generator[]
    transporters: Transporter[]
    destinations: Destination[]
    materials: Material[]
    lang?: string
  }>(),
  { lang: 'pt-BR' }
)

const emit = defineEmits<{
  change: [patch: Partial<Mtr>]
  issue: []
}>()

const { t } = useI18n()

const validation = computed(() =>
  mtrValidate(props.mtr, {
    generators: props.generators,
    transporters: props.transporters,
    destinations: props.destinations,
    materials: props.materials,
  })
)

const destination = computed(() => props.destinations.find((d) => d.id === props.mtr.destinationId))

const materialOf = (id: number) => props.materials.find((m) => m.id === id)

const notLicensed = (wasteClass: WasteClass) =>
  destination.value ? !destination.value.licensedClasses.includes(wasteClass) : false

const toId = (value: string) => (value ? Number(value) : null)

function setLine(index: number, patch: Partial<MtrLine>) {
  const lines = props.mtr.lines.map((line, i) => {
    if (i !== index) return line
    const merged = { ...line, ...patch }
    if (patch.materialId !== undefined) {
      // A classe acompanha o material: é ela que a licença confere.
      const material = materialOf(patch.materialId)
      if (material) merged.wasteClass = material.wasteClass
    }
    return merged
  })
  emit('change', { lines })
}

function addLine() {
  const material = props.materials.find((m) => m.accepted) ?? props.materials[0]
  emit('change', {
    lines: [...props.mtr.lines, { materialId: material?.id ?? 0, kg: 0, wasteClass: material?.wasteClass ?? 'II-B' }],
  })
}

function removeLine(index: number) {
  emit('change', { lines: props.mtr.lines.filter((_, i) => i !== index) })
}

const selectClass = 'focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2.5 text-sm text-body'
</script>
