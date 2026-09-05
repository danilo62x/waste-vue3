<template>
  <div class="relative w-full">
    <!--
      Nada de `v-for` aqui dentro: o traçado inteiro sai de três strings de `d`
      montadas no script. Gerar elementos dentro do `<svg>` com `v-for`/`x-for`
      quebra o desenho na conversão entre frameworks.
    -->
    <svg :viewBox="`0 0 ${W} ${H}`" class="w-full" :style="{ height: `${height}px` }" role="img" :aria-label="t('route.map.title')">
      <path
        :d="model.line"
        fill="none"
        stroke="var(--color-brand-500)"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-dasharray="10 7"
        opacity="0.75"
      />
      <path :d="model.okDots" fill="var(--color-brand-500)" />
      <path :d="model.overDots" fill="var(--color-error-500)" />
      <path
        :d="model.depot"
        fill="none"
        stroke="var(--tx-text-muted)"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>

    <!-- Rótulos em HTML, por cima do SVG. -->
    <div class="pointer-events-none absolute inset-0">
      <span
        v-for="m in model.markers"
        :key="m.order"
        class="absolute -translate-x-1/2 -translate-y-1/2 text-[11px] font-bold text-white"
        :style="{ left: `${(m.x / W) * 100}%`, top: `${(m.y / H) * 100}%` }"
        :title="m.name"
      >
        {{ m.order }}
      </span>
      <span
        class="absolute translate-y-3 -translate-x-1/2 text-[11px] font-medium whitespace-nowrap text-muted"
        :style="{ left: `${(model.depotXY.x / W) * 100}%`, top: `${(model.depotXY.y / H) * 100}%` }"
      >
        {{ t('route.map.depot') }}
      </span>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-brand-500" />
        {{ t('route.map.legendStop') }}
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-error-500" />
        {{ t('route.map.legendOver') }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Generator, RouteLoad } from '@/data/types'

const W = 800
const H = 420
const PAD = 56

/** Um círculo escrito como comando de path — sem `<circle>`, sem `v-for` no SVG. */
function circlePath(cx: number, cy: number, r: number): string {
  return `M ${cx - r} ${cy} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 `
}

/**
 * Traçado esquemático da rota.
 *
 * O desenho inteiro sai de **strings de `d`** montadas em JavaScript: uma para
 * a linha, uma para as paradas dentro da capacidade e uma para as que vêm
 * depois do estouro. Os números das paradas são HTML posicionado por cima.
 */
const props = withDefaults(
  defineProps<{
    load: RouteLoad
    generators: Generator[]
    height?: number
  }>(),
  { height: 340 }
)

const { t } = useI18n()

interface Marker {
  x: number
  y: number
  order: number
  over: boolean
  name: string
}

const model = computed(() => {
  const points = props.load.points
    .map((p) => {
      const generator = props.generators.find((g) => g.id === p.generatorId)
      return generator ? { ...p, lat: generator.lat, lng: generator.lng, name: generator.name } : null
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)

  const depotXY = { x: PAD * 0.6, y: H / 2 }

  if (!points.length) {
    return { line: '', okDots: '', overDots: '', depot: '', depotXY, markers: [] as Marker[] }
  }

  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const spanLat = maxLat - minLat || 1
  const spanLng = maxLng - minLng || 1

  const project = (lat: number, lng: number) => ({
    // Longitude cresce para leste (direita); latitude cresce para norte (cima).
    x: PAD + ((lng - minLng) / spanLng) * (W - PAD * 2),
    y: H - PAD - ((lat - minLat) / spanLat) * (H - PAD * 2),
  })

  const markers: Marker[] = points.map((p) => {
    const xy = project(p.lat, p.lng)
    return { x: xy.x, y: xy.y, order: p.order, over: p.over, name: p.name }
  })

  // ---- Linha: uma única string de `d` -----------------------------------
  let line = `M ${depotXY.x.toFixed(1)} ${depotXY.y.toFixed(1)} `
  for (const m of markers) line += `L ${m.x.toFixed(1)} ${m.y.toFixed(1)} `
  line += `L ${depotXY.x.toFixed(1)} ${depotXY.y.toFixed(1)}`

  let okDots = ''
  let overDots = ''
  for (const m of markers) {
    if (m.over) overDots += circlePath(m.x, m.y, 13)
    else okDots += circlePath(m.x, m.y, 13)
  }

  const depot =
    `M ${depotXY.x - 11} ${depotXY.y - 9} h 22 v 18 h -22 z ` +
    `M ${depotXY.x - 11} ${depotXY.y - 9} l 11 -9 l 11 9`

  return { line, okDots, overDots, depot, markers, depotXY }
})
</script>
