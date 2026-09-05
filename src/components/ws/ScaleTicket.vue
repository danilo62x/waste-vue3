<template>
  <div class="surface-card rounded-2xl border shadow-theme-sm">
    <!-- ---- Cabeçalho do bilhete ---- -->
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-themed p-5">
      <div>
        <p class="text-xs tracking-wider text-muted uppercase">{{ t('scale.ticket') }}</p>
        <p class="text-lg font-bold text-heading">{{ weighing.ticket }}</p>
        <p class="mt-1 text-xs text-muted">
          {{ vehicle ? `${vehicle.plate} · ${vehicle.model}` : '—' }}{{ route ? ` · ${route.code}` : '' }}
        </p>
      </div>
      <div class="text-right text-xs text-muted">
        <p>
          {{ t('scale.in') }}: <span class="text-body">{{ formatDateTime(weighing.inAt, lang) }}</span>
        </p>
        <p class="mt-0.5">
          {{ t('scale.out') }}: <span class="text-body">{{ formatDateTime(weighing.outAt, lang) }}</span>
        </p>
        <p class="mt-0.5">
          {{ t('scale.operator') }}: <span class="text-body">{{ weighing.operator }}</span>
        </p>
      </div>
    </div>

    <!-- ---- Bruto − tara = líquido ---- -->
    <div class="grid grid-cols-3 divide-x divide-themed border-b border-themed">
      <div class="p-5 text-center">
        <p class="text-xs text-muted">{{ t('scale.gross') }}</p>
        <p class="mt-1 text-lg font-semibold text-heading">{{ formatKg(weighing.grossKg, lang) }}</p>
      </div>
      <div class="p-5 text-center">
        <p class="text-xs text-muted">{{ t('scale.tare') }}</p>
        <p class="mt-1 text-lg font-semibold text-heading">− {{ formatKg(weighing.tareKg, lang) }}</p>
      </div>
      <div class="bg-brand-50/60 p-5 text-center dark:bg-brand-500/10">
        <p class="text-xs text-muted">{{ t('scale.net') }}</p>
        <p class="mt-1 text-lg font-bold text-brand-700 dark:text-brand-400">{{ formatKg(net, lang) }}</p>
      </div>
    </div>
    <p class="border-b border-themed px-5 py-2 text-center font-mono text-[11px] text-muted">
      {{ t('scale.formula') }}
    </p>

    <!-- ---- Rateio por material ---- -->
    <div class="p-5">
      <div class="flex items-center justify-between">
        <h4 class="text-sm font-semibold text-heading">{{ t('scale.lines') }}</h4>
        <span class="text-xs text-muted">
          {{ t('scale.declared') }}:
          <span class="font-medium text-body">{{ formatKg(check.declared, lang) }}</span>
        </span>
      </div>

      <ul class="mt-3 divide-y divide-themed">
        <li v-for="line in weighing.lines" :key="line.materialId" class="flex flex-wrap items-center gap-3 py-2.5">
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm text-body">{{ materialOf(line.materialId)?.name ?? '—' }}</span>
            <span v-if="materialOf(line.materialId)" class="mt-1 inline-flex">
              <StreamPill :stream="materialOf(line.materialId)!.stream" size="sm" />
            </span>
          </span>
          <span class="w-14 text-right text-xs text-muted">{{ formatPct(shareOf(line.kg), lang, 0) }}</span>
          <input
            v-if="editable"
            type="number"
            :min="0"
            :step="5"
            :value="line.kg"
            class="focus-ring w-28 rounded-lg border border-themed bg-transparent px-3 py-1.5 text-right text-sm text-body"
            @input="emit('change-line', line.materialId, Number(($event.target as HTMLInputElement).value) || 0)"
          />
          <span v-else class="w-28 text-right text-sm font-medium text-heading">{{ formatKg(line.kg, lang) }}</span>
          <button
            v-if="editable"
            type="button"
            :aria-label="t('common.remove')"
            class="text-gray-400 transition hover:text-error-500"
            @click="emit('remove-line', line.materialId)"
          >
            <IconBase name="x" :size="16" />
          </button>
        </li>
      </ul>

      <div v-if="editable && available.length > 0" class="mt-3 flex items-center gap-2">
        <select
          class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
          @change="onAddLine"
        >
          <option value="">{{ t('scale.addMaterial') }}</option>
          <option v-for="m in available" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
      </div>
    </div>

    <!-- ---- A conferência: é aqui que a divergência aparece ---- -->
    <div
      :class="[
        'border-t p-5',
        check.ok
          ? 'border-themed bg-success-50/60 dark:bg-success-500/10'
          : 'border-error-200 bg-error-50/70 dark:border-error-500/30 dark:bg-error-500/10',
      ]"
    >
      <div class="flex items-start gap-3">
        <span
          :class="[
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            check.ok ? 'bg-success-500 text-white' : 'bg-error-500 text-white',
          ]"
        >
          <IconBase :name="check.ok ? 'check' : 'alert-triangle'" :size="20" :stroke-width="2.2" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-semibold text-heading">
            {{ check.ok ? t('scale.check.ok') : t('scale.check.bad') }}
          </p>
          <p class="mt-1 text-sm text-body">{{ checkText }}</p>

          <dl class="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4">
            <div>
              <dt class="text-muted">{{ t('scale.net') }}</dt>
              <dd class="font-medium text-heading">{{ formatKg(check.net, lang) }}</dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('scale.declared') }}</dt>
              <dd class="font-medium text-heading">{{ formatKg(check.declared, lang) }}</dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('common.total') }}</dt>
              <dd
                :class="[
                  'font-semibold',
                  check.ok ? 'text-success-700 dark:text-success-500' : 'text-error-600 dark:text-error-500',
                ]"
              >
                {{ formatSignedKg(check.diffKg, lang) }}
              </dd>
            </div>
            <div>
              <dt class="text-muted">{{ t('scale.check.tolerance') }}</dt>
              <dd
                :class="[
                  'font-semibold',
                  check.ok ? 'text-success-700 dark:text-success-500' : 'text-error-600 dark:text-error-500',
                ]"
              >
                {{ formatSignedPct(check.diffPct, lang) }}
              </dd>
            </div>
          </dl>

          <div v-if="!check.ok && editable && weighing.lines.length > 0" class="mt-4 flex flex-wrap items-center gap-2">
            <span class="text-xs text-muted">{{ t('scale.check.fix') }}</span>
            <select
              v-model.number="fixMaterial"
              class="focus-ring rounded-lg border border-themed bg-transparent px-3 py-1.5 text-sm text-body"
            >
              <option v-for="line in weighing.lines" :key="line.materialId" :value="line.materialId">
                {{ materialOf(line.materialId)?.name ?? line.materialId }}
              </option>
            </select>
            <button
              type="button"
              class="focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg bg-error-500 px-3 text-sm font-medium text-white transition hover:bg-error-600"
              @click="emit('balance', fixMaterial)"
            >
              <IconBase name="calculator" :size="15" />
              {{ t('scale.check.fixCta') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import StreamPill from './StreamPill.vue'
import { netKg, weighingCheck } from '@/data/query'
import { formatDateTime, formatKg, formatPct, formatSignedKg, formatSignedPct } from '@/lib/format'
import type { Material, Route, Vehicle, Weighing } from '@/data/types'

/**
 * O bilhete da balança.
 *
 * Duas contas ficam explícitas: `líquido = bruto − tara` e a conferência do
 * rateio contra esse líquido. Quando a soma dos materiais não fecha, a tela
 * mostra a diferença **em kg e em %** e oferece jogar o resto num material —
 * ela não esconde o erro nem trava a página.
 */
const props = withDefaults(
  defineProps<{
    weighing: Weighing
    materials: Material[]
    vehicle?: Vehicle
    route?: Route
    lang?: string
    editable?: boolean
  }>(),
  { lang: 'pt-BR', editable: false }
)

const emit = defineEmits<{
  'change-line': [materialId: number, kg: number]
  'remove-line': [materialId: number]
  'add-line': [materialId: number]
  balance: [materialId: number]
}>()

const { t } = useI18n()

const check = computed(() => weighingCheck(props.weighing))
const net = computed(() => netKg(props.weighing))

const available = computed(() => {
  const used = new Set(props.weighing.lines.map((l) => l.materialId))
  return props.materials.filter((m) => m.accepted && !used.has(m.id))
})

const fixMaterial = ref<number>(props.weighing.lines[0]?.materialId ?? props.materials[0]?.id ?? 0)

const materialOf = (id: number) => props.materials.find((m) => m.id === id)
const shareOf = (kg: number) => (net.value > 0 ? (kg / net.value) * 100 : 0)

const checkText = computed(() =>
  check.value.ok
    ? t('scale.check.okDesc', {
        kg: formatSignedKg(check.value.diffKg, props.lang),
        pct: formatSignedPct(check.value.diffPct, props.lang),
      })
    : t('scale.check.badDesc', {
        diff:
          check.value.diffKg < 0
            ? t('scale.check.missing', { kg: formatKg(Math.abs(check.value.diffKg), props.lang) })
            : t('scale.check.extra', { kg: formatKg(Math.abs(check.value.diffKg), props.lang) }),
        pct: formatSignedPct(check.value.diffPct, props.lang),
      })
)

function onAddLine(event: Event) {
  const select = event.target as HTMLSelectElement
  const id = Number(select.value)
  if (id) emit('add-line', id)
  select.value = ''
}
</script>
