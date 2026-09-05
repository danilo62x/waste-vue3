<template>
  <div class="surface-card rounded-2xl border shadow-theme-sm">
    <div class="flex flex-wrap items-start justify-between gap-3 border-b border-themed px-5 py-4">
      <div>
        <p class="text-[11px] tracking-wider text-muted uppercase">{{ t('mtr.number') }}</p>
        <p class="font-mono text-lg font-bold text-heading">{{ mtr.number }}</p>
      </div>
      <div class="flex flex-col items-end gap-2">
        <StatusPill kind="mtr" :status="mtr.status" size="sm" />
        <p class="text-xs text-muted">{{ t('mtr.issuedAt') }}: {{ formatDate(mtr.issuedAt.slice(0, 10), lang) }}</p>
      </div>
    </div>

    <div class="grid gap-4 border-b border-themed px-5 py-4 sm:grid-cols-3">
      <div class="min-w-0">
        <p class="text-[11px] tracking-wider text-muted uppercase">{{ t('mtr.generator') }}</p>
        <p class="mt-1 truncate text-sm font-semibold text-heading">{{ generator?.name ?? '—' }}</p>
        <p v-if="generator?.cnpj" class="truncate text-xs text-muted">{{ generator.cnpj }}</p>
        <p v-if="generator?.address.city" class="truncate text-xs text-muted">{{ generator.address.city }}</p>
      </div>
      <div class="min-w-0">
        <p class="text-[11px] tracking-wider text-muted uppercase">{{ t('mtr.transporter') }}</p>
        <p class="mt-1 truncate text-sm font-semibold text-heading">{{ transporter?.name ?? '—' }}</p>
        <p v-if="transporter?.cnpj" class="truncate text-xs text-muted">{{ transporter.cnpj }}</p>
        <p v-if="transporter?.licenseNumber" class="truncate text-xs text-muted">{{ transporter.licenseNumber }}</p>
      </div>
      <div class="min-w-0">
        <p class="text-[11px] tracking-wider text-muted uppercase">{{ t('mtr.destination') }}</p>
        <p class="mt-1 truncate text-sm font-semibold text-heading">{{ destination?.name ?? '—' }}</p>
        <p v-if="destination?.cnpj" class="truncate text-xs text-muted">{{ destination.cnpj }}</p>
        <p v-if="destination" class="truncate text-xs text-muted">
          {{ t(`destinationKind.${destination.kind}`) }} · {{ destination.city }}/{{ destination.uf }}
        </p>
      </div>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead>
          <tr class="border-b border-themed text-xs text-muted">
            <th class="px-5 py-2.5 font-medium">{{ t('mtr.material') }}</th>
            <th class="px-5 py-2.5 font-medium">{{ t('mtr.class') }}</th>
            <th class="px-5 py-2.5 text-right font-medium">{{ t('mtr.kg') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(line, i) in mtr.lines"
            :key="`${line.materialId}-${i}`"
            class="border-b border-themed last:border-0"
          >
            <td class="px-5 py-2.5 text-body">{{ materialOf(line.materialId)?.name ?? '—' }}</td>
            <td class="px-5 py-2.5">
              <ClassBadge :waste-class="line.wasteClass" size="sm" />
            </td>
            <td class="px-5 py-2.5 text-right font-medium text-heading">{{ formatKg(line.kg, lang) }}</td>
          </tr>
          <tr v-if="!mtr.lines.length">
            <td colspan="3" class="px-5 py-6 text-center text-muted">{{ t('common.none') }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="flex items-center justify-between border-t border-themed px-5 py-3">
      <span class="inline-flex items-center gap-1.5 text-xs text-muted">
        <IconBase name="shield-check" :size="14" />
        {{
          destination
            ? `${t('mtr.licenseUntil')} ${formatDate(destination.licenseUntil, lang)}`
            : t('mtr.previewHint')
        }}
      </span>
      <span class="text-sm font-bold text-heading">{{ formatKg(mtrTotalKg(mtr), lang) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import ClassBadge from './ClassBadge.vue'
import StatusPill from './StatusPill.vue'
import { mtrTotalKg } from '@/data/query'
import { formatDate, formatKg } from '@/lib/format'
import type { Destination, Generator, Material, Mtr, Transporter } from '@/data/types'

/** Prévia do manifesto — o papel que o motorista leva na cabine. */
const props = withDefaults(
  defineProps<{
    mtr: Mtr
    generator?: Generator
    transporter?: Transporter
    destination?: Destination
    materials: Material[]
    lang?: string
  }>(),
  { lang: 'pt-BR' }
)

const { t } = useI18n()

const materialOf = (id: number) => props.materials.find((m) => m.id === id)
</script>
