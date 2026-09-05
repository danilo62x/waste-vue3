<template>
  <div>
    <ApexChart type="donut" :series="series" :options="options" :height="height" />
    <p class="mt-2 text-center text-xs text-muted">
      {{ t('transparency.kpi.diverted') }}: {{ formatTons(result.divertedKg, lang) }} /
      {{ formatTons(result.totalKg, lang) }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import ApexChart from '@/components/ui/ApexChart.vue'
import { formatPct, formatTons } from '@/lib/format'
import type { DiversionResult, Stream } from '@/data/types'

const STREAM_COLOR: Record<Stream, string> = {
  reciclavel: '#1f9d55',
  organico: '#38b872',
  rejeito: '#98a2b3',
  perigoso: '#f04438',
}

const ORDER: Stream[] = ['reciclavel', 'organico', 'rejeito', 'perigoso']

/**
 * A taxa de desvio de aterro em rosca. O número do meio é `divertedKg /
 * totalKg` — derivado das pesagens, nunca de um campo digitado.
 */
const props = withDefaults(
  defineProps<{
    result: DiversionResult
    lang?: string
    height?: number
  }>(),
  { lang: 'pt-BR', height: 280 }
)

const { t } = useI18n()

const series = computed(() => ORDER.map((s) => Number((props.result.byStream[s] / 1000).toFixed(2))))

const options = computed<ApexOptions>(() => ({
  labels: ORDER.map((s) => t(`stream.${s}`)),
  colors: ORDER.map((s) => STREAM_COLOR[s]),
  legend: { position: 'bottom' },
  stroke: { width: 0 },
  dataLabels: { enabled: false },
  tooltip: { y: { formatter: (value: number) => `${value} t` } },
  plotOptions: {
    pie: {
      donut: {
        size: '70%',
        labels: {
          show: true,
          value: {
            formatter: () => formatPct(props.result.rate * 100, props.lang, 1),
            fontSize: '26px',
            fontWeight: 700,
          },
          total: {
            show: true,
            label: t('transparency.kpi.rate'),
            formatter: () => formatPct(props.result.rate * 100, props.lang, 1),
          },
        },
      },
    },
  },
}))
</script>
