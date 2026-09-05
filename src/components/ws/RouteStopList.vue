<template>
  <ul class="flex flex-col gap-2">
    <li
      v-for="stop in ordered"
      :key="stop.id"
      :draggable="editable"
      :class="[
        'surface-card flex flex-col gap-3 rounded-xl border p-3.5 transition sm:flex-row sm:items-center',
        overId === stop.id ? 'ring-2 ring-brand-400' : '',
        dragId === stop.id ? 'opacity-60' : '',
        isOver(stop) ? 'border-error-300 dark:border-error-500/40' : '',
      ]"
      @dragstart="onDragStart($event, stop.id)"
      @dragover="onDragOver($event, stop.id)"
      @drop="onDrop($event, stop.id)"
      @dragend="onDragEnd"
    >
      <div class="flex items-center gap-3">
        <span
          v-if="editable"
          class="cursor-grab text-gray-400 active:cursor-grabbing"
          :title="t('route.stops.subtitle')"
        >
          <IconBase name="dots-vertical" :size="16" />
        </span>
        <span
          :class="[
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
            isOver(stop)
              ? 'bg-error-500 text-white'
              : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-400',
          ]"
        >
          {{ stop.order }}
        </span>
      </div>

      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold text-heading">{{ generatorOf(stop)?.name ?? '—' }}</p>
        <p class="mt-0.5 truncate text-xs text-muted">
          {{ generatorOf(stop)?.address.district }} · {{ stop.windowFrom }}–{{ stop.windowTo }}
        </p>
        <p v-if="stop.note" class="mt-1 text-xs text-muted italic">{{ stop.note }}</p>
        <p
          v-if="load.overflowFromOrder === stop.order"
          class="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-error-600 dark:text-error-500"
        >
          <IconBase name="alert-triangle" :size="13" :stroke-width="2.2" />
          {{ t('routes.overflowText', { kg: formatKg(load.overflowKg, lang), order: load.overflowFromOrder }) }}
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-4 sm:gap-6">
        <div class="text-right">
          <p class="text-sm font-medium text-heading">{{ formatKg(stop.estimatedKg, lang) }}</p>
          <p :class="['text-xs', isOver(stop) ? 'font-semibold text-error-600 dark:text-error-500' : 'text-muted']">
            {{ t('route.stops.cumulative') }}: {{ formatKg(pointOf(stop)?.cumulativeKg ?? 0, lang) }}
          </p>
        </div>
        <StatusPill kind="pickup" :status="stop.status" size="sm" />
        <div v-if="editable" class="flex items-center gap-1">
          <button
            type="button"
            :aria-label="t('route.stops.moveUp')"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-heading"
            @click="shift(stop.id, -1)"
          >
            <IconBase name="chevron-up" :size="14" />
          </button>
          <button
            type="button"
            :aria-label="t('route.stops.moveDown')"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-heading"
            @click="shift(stop.id, 1)"
          >
            <IconBase name="chevron-down" :size="14" />
          </button>
          <button
            v-if="removable"
            type="button"
            :aria-label="t('route.stops.remove')"
            class="flex h-8 w-8 items-center justify-center rounded-lg border border-themed text-error-500 transition hover:bg-error-50 dark:hover:bg-error-500/10"
            @click="emit('remove', stop.id)"
          >
            <IconBase name="trash" :size="14" />
          </button>
        </div>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import StatusPill from './StatusPill.vue'
import { formatKg } from '@/lib/format'
import type { Generator, RouteLoad, Stop } from '@/data/types'

/**
 * Sequência de paradas, arrastável para reordenar.
 *
 * A coluna "acumulado" vem de `routeLoad`, então mover uma parada muda na hora
 * onde a carga passa do teto: as linhas depois do estouro ficam marcadas.
 */
const props = withDefaults(
  defineProps<{
    stops: Stop[]
    load: RouteLoad
    generators: Generator[]
    lang?: string
    editable?: boolean
    /** Mostra o botão de remover — o pai escuta `@remove`. */
    removable?: boolean
  }>(),
  { lang: 'pt-BR', editable: false, removable: false }
)

const emit = defineEmits<{
  reorder: [orderedStopIds: number[]]
  remove: [stopId: number]
}>()

const { t } = useI18n()

const dragId = ref<number | null>(null)
const overId = ref<number | null>(null)

const ordered = computed(() => [...props.stops].sort((a, b) => a.order - b.order))
const pointById = computed(() => new Map(props.load.points.map((p) => [p.stopId, p])))

const pointOf = (stop: Stop) => pointById.value.get(stop.id)
const isOver = (stop: Stop) => pointOf(stop)?.over ?? false
const generatorOf = (stop: Stop) => props.generators.find((g) => g.id === stop.generatorId)

function move(fromId: number, toId: number) {
  if (fromId === toId) return
  const ids = ordered.value.map((s) => s.id)
  const from = ids.indexOf(fromId)
  const to = ids.indexOf(toId)
  if (from < 0 || to < 0) return
  ids.splice(to, 0, ids.splice(from, 1)[0])
  emit('reorder', ids)
}

function shift(stopId: number, delta: number) {
  const ids = ordered.value.map((s) => s.id)
  const from = ids.indexOf(stopId)
  const to = from + delta
  if (to < 0 || to >= ids.length) return
  ids.splice(to, 0, ids.splice(from, 1)[0])
  emit('reorder', ids)
}

function onDragStart(e: DragEvent, id: number) {
  dragId.value = id
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}

function onDragOver(e: DragEvent, id: number) {
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
  overId.value = id
}

function onDrop(e: DragEvent, id: number) {
  e.preventDefault()
  if (dragId.value !== null) move(dragId.value, id)
  dragId.value = null
  overId.value = null
}

function onDragEnd() {
  dragId.value = null
  overId.value = null
}
</script>
