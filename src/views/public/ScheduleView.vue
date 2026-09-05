<template>
  <div>
    <!-- ---- Faixa de topo ---- -->
    <section class="relative isolate">
      <div class="absolute inset-0">
        <img :src="wsImage('agendar-coleta', 1600, 500)" alt="" class="h-full w-full object-cover" loading="lazy" />
        <div class="absolute inset-0 bg-gray-900/70" />
      </div>
      <div class="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <h1 class="text-title-sm font-bold text-white">{{ t('schedule.title') }}</h1>
        <p class="mt-2 max-w-2xl text-base text-white/80">{{ t('schedule.subtitle') }}</p>
      </div>
    </section>

    <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <!-- ---- Protocolo gerado ---- -->
      <div v-if="sentCode" class="surface-card mx-auto max-w-xl rounded-2xl border p-8 text-center shadow-theme-sm">
        <span
          class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-success-600 dark:bg-success-500/15"
        >
          <IconBase name="check-circle" :size="28" />
        </span>
        <h2 class="mt-4 text-xl font-bold text-heading">{{ t('schedule.success') }}</h2>
        <p class="mt-2 text-sm leading-relaxed text-muted">{{ t('schedule.successDesc', { code: sentCode }) }}</p>
        <dl class="mt-6 divide-y divide-themed rounded-xl border border-themed px-4 text-left">
          <div class="flex items-start justify-between gap-3 py-2">
            <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step1.company') }}</dt>
            <dd class="min-w-0 text-right text-sm font-medium text-heading">{{ form.company }}</dd>
          </div>
          <div class="flex items-start justify-between gap-3 py-2">
            <dt class="shrink-0 text-xs text-muted">
              {{ t('common.materialsCount', { count: chosen.length }, chosen.length) }}
            </dt>
            <dd class="min-w-0 text-right text-sm font-medium text-heading">
              {{ chosen.map((m) => m.name).join(', ') || '—' }}
            </dd>
          </div>
          <div class="flex items-start justify-between gap-3 py-2">
            <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step3.date') }}</dt>
            <dd class="min-w-0 text-right text-sm font-medium text-heading">
              {{ formatDayLabel(form.preferredDate, lang) }} · {{ form.windowFrom }}–{{ form.windowTo }}
            </dd>
          </div>
          <div class="flex items-start justify-between gap-3 py-2">
            <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step2.estimatedKg') }}</dt>
            <dd class="min-w-0 text-right text-sm font-medium text-heading">
              {{ formatKg(Number(form.estimatedKg) || 0, lang) }}
            </dd>
          </div>
        </dl>
        <div class="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="restart"
          >
            <IconBase name="refresh-cw" :size="16" />
            {{ t('schedule.newRequest') }}
          </button>
          <RouterLink
            to="/materiais"
            class="focus-ring inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:border-brand-300"
          >
            <IconBase name="list" :size="16" />
            {{ t('schedule.seeMaterials') }}
          </RouterLink>
        </div>
      </div>

      <template v-else>
        <!-- ---- Barra de progresso ---- -->
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <ol class="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <li v-for="(key, i) in STEP_KEYS" :key="key" class="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                :disabled="i >= step"
                :class="[
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition',
                  i === step
                    ? 'bg-brand-500 text-white'
                    : i < step
                      ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      : 'border border-themed text-muted',
                ]"
                @click="i < step && (step = i)"
              >
                <IconBase v-if="i < step" name="check-circle" :size="16" />
                <template v-else>{{ i + 1 }}</template>
              </button>
              <span :class="['min-w-0 truncate text-sm', i === step ? 'font-semibold text-heading' : 'text-muted']">
                {{ t(`schedule.steps.${key}`) }}
              </span>
            </li>
          </ol>
          <div class="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              class="h-full rounded-full bg-brand-500 transition-all"
              :style="{ width: `${((step + 1) / STEP_KEYS.length) * 100}%` }"
            />
          </div>
        </div>

        <p
          v-if="error"
          class="mt-4 flex items-center gap-2 rounded-xl bg-error-50 px-4 py-3 text-sm text-error-600 dark:bg-error-500/15 dark:text-error-500"
        >
          <IconBase name="alert-triangle" :size="16" />
          {{ error }}
        </p>

        <form class="mt-6 grid gap-6 lg:grid-cols-3" @submit.prevent="step === 2 ? submit() : next()">
          <div class="surface-card rounded-2xl border p-6 shadow-theme-sm lg:col-span-2">
            <!-- ---- Etapa 1: quem gera ---- -->
            <div v-if="step === 0">
              <h2 class="text-lg font-semibold text-heading">{{ t('schedule.step1.title') }}</h2>
              <div class="mt-5 grid gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label for="company" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.company') }}
                  </label>
                  <input id="company" v-model="form.company" :class="control" />
                </div>
                <div>
                  <label for="kind" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.kind') }}
                  </label>
                  <select id="kind" v-model="form.kind" :class="control">
                    <option v-for="k in KINDS" :key="k" :value="k">{{ t(`kind.${k}`) }}</option>
                  </select>
                </div>
                <div>
                  <label for="contact" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.contact') }}
                  </label>
                  <input id="contact" v-model="form.contactName" :class="control" />
                </div>
                <div>
                  <label for="email" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.email') }}
                  </label>
                  <input id="email" v-model="form.email" type="email" :class="control" />
                </div>
                <div>
                  <label for="phone" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.phone') }}
                  </label>
                  <input id="phone" v-model="form.phone" type="tel" :class="control" />
                </div>
                <div>
                  <label for="city" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.city') }}
                  </label>
                  <input id="city" v-model="form.city" :class="control" />
                </div>
                <div>
                  <label for="uf" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step1.uf') }}
                  </label>
                  <input
                    id="uf"
                    :value="form.uf"
                    :maxlength="2"
                    :class="`${control} uppercase`"
                    @input="form.uf = ($event.target as HTMLInputElement).value.toUpperCase()"
                  />
                </div>
              </div>
            </div>

            <!-- ---- Etapa 2: o que sai ---- -->
            <div v-else-if="step === 1">
              <h2 class="text-lg font-semibold text-heading">{{ t('schedule.step2.title') }}</h2>
              <p class="mt-1 text-sm text-muted">{{ t('schedule.step2.materialsHint') }}</p>

              <fieldset class="mt-5">
                <legend class="mb-2 text-sm font-medium text-heading">{{ t('schedule.step2.materials') }}</legend>
                <div class="grid gap-2 sm:grid-cols-2">
                  <label
                    v-for="material in accepted"
                    :key="material.id"
                    :class="[
                      'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition',
                      materialIds.includes(material.id)
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                        : 'border-themed hover:border-brand-300',
                    ]"
                  >
                    <input
                      type="checkbox"
                      :checked="materialIds.includes(material.id)"
                      class="mt-0.5 h-4 w-4 rounded border-themed accent-brand-500"
                      @change="toggleMaterial(material.id)"
                    />
                    <span class="min-w-0">
                      <span class="block truncate text-sm font-medium text-heading">{{ material.name }}</span>
                      <span class="mt-1.5 flex items-center gap-2">
                        <StreamPill :stream="material.stream" size="sm" />
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

              <div class="mt-5 max-w-xs">
                <label for="estimatedKg" class="mb-1.5 block text-sm font-medium text-heading">
                  {{ t('schedule.step2.estimatedKg') }}
                </label>
                <input id="estimatedKg" v-model="form.estimatedKg" type="number" :min="0" :step="10" :class="control" />
                <p class="mt-1.5 text-xs text-muted">{{ t('schedule.step2.estimatedHint') }}</p>
              </div>
            </div>

            <!-- ---- Etapa 3: janela de atendimento ---- -->
            <div v-else>
              <h2 class="text-lg font-semibold text-heading">{{ t('schedule.step3.title') }}</h2>
              <div class="mt-5 grid gap-4 sm:grid-cols-3">
                <div>
                  <label for="preferredDate" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step3.date') }}
                  </label>
                  <input id="preferredDate" v-model="form.preferredDate" type="date" :min="today" :class="control" />
                </div>
                <div>
                  <label for="windowFrom" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step3.from') }}
                  </label>
                  <input id="windowFrom" v-model="form.windowFrom" type="time" :class="control" />
                </div>
                <div>
                  <label for="windowTo" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step3.to') }}
                  </label>
                  <input id="windowTo" v-model="form.windowTo" type="time" :class="control" />
                </div>
                <div class="sm:col-span-3">
                  <label for="note" class="mb-1.5 block text-sm font-medium text-heading">
                    {{ t('schedule.step3.note') }}
                  </label>
                  <textarea
                    id="note"
                    v-model="form.note"
                    :rows="4"
                    :placeholder="t('schedule.step3.notePlaceholder')"
                    :class="area"
                  />
                </div>
              </div>
            </div>

            <!-- ---- Navegação ---- -->
            <div class="mt-6 flex items-center justify-between gap-3 border-t border-themed pt-5">
              <button
                type="button"
                :disabled="step === 0"
                class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
                @click="back"
              >
                {{ t('schedule.back') }}
              </button>
              <button
                type="submit"
                class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {{ step === 2 ? t('schedule.submit') : t('schedule.next') }}
                <IconBase name="arrow-right" :size="16" />
              </button>
            </div>
          </div>

          <!-- ---- Resumo ---- -->
          <aside class="surface-card h-fit rounded-2xl border p-5 shadow-theme-sm">
            <h3 class="text-sm font-semibold text-heading">{{ t('schedule.summary') }}</h3>
            <dl class="mt-2 divide-y divide-themed border-themed">
              <div class="flex items-start justify-between gap-3 py-2">
                <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step1.company') }}</dt>
                <dd class="min-w-0 text-right text-sm font-medium text-heading">{{ form.company || '—' }}</dd>
              </div>
              <div class="flex items-start justify-between gap-3 py-2">
                <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step1.kind') }}</dt>
                <dd class="min-w-0 text-right text-sm font-medium text-heading">{{ t(`kind.${form.kind}`) }}</dd>
              </div>
              <div class="flex items-start justify-between gap-3 py-2">
                <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step1.contact') }}</dt>
                <dd class="min-w-0 text-right text-sm font-medium text-heading">{{ form.contactName || '—' }}</dd>
              </div>
              <div class="flex items-start justify-between gap-3 py-2">
                <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step1.city') }}</dt>
                <dd class="min-w-0 text-right text-sm font-medium text-heading">
                  {{ form.city ? `${form.city}${form.uf ? ` / ${form.uf.toUpperCase()}` : ''}` : '—' }}
                </dd>
              </div>
              <div class="flex items-start justify-between gap-3 py-2">
                <dt class="shrink-0 text-xs text-muted">{{ t('schedule.step2.estimatedKg') }}</dt>
                <dd class="min-w-0 text-right text-sm font-medium text-heading">
                  {{ Number(form.estimatedKg) > 0 ? formatKg(Number(form.estimatedKg), lang) : '—' }}
                </dd>
              </div>
            </dl>
            <div class="mt-3 border-t border-themed pt-3">
              <p class="text-xs text-muted">
                {{ t('common.materialsCount', { count: chosen.length }, chosen.length) }}
              </p>
              <div class="mt-2 flex flex-wrap gap-1.5">
                <span
                  v-for="m in chosen"
                  :key="m.id"
                  class="inline-flex items-center gap-1.5 rounded-full border border-themed px-2 py-0.5 text-[11px] text-body"
                >
                  <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: m.color }" />
                  {{ m.name }}
                </span>
                <span v-if="chosen.length === 0" class="text-xs text-muted">{{ t('common.none') }}</span>
              </div>
            </div>
          </aside>
        </form>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { useUiStore } from '@/stores/ui'
import { wsImage } from '@/data/mock'
import { materialById, materialBySlug, materialsSorted } from '@/data/query'
import { formatDayLabel, formatKg } from '@/lib/format'
import type { GeneratorKind } from '@/data/types'
import IconBase from '@/components/ui/IconBase.vue'
import StreamPill from '@/components/ws/StreamPill.vue'

const KINDS: GeneratorKind[] = ['condominio', 'escola', 'industria', 'comercio', 'evento']
const STEP_KEYS = ['one', 'two', 'three'] as const

const control =
  'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'
const area =
  'w-full rounded-lg border border-themed bg-transparent p-3 text-sm leading-relaxed text-body outline-none focus:border-brand-300 focus-ring'

interface FormState {
  company: string
  kind: GeneratorKind
  contactName: string
  email: string
  phone: string
  city: string
  uf: string
  estimatedKg: string
  preferredDate: string
  windowFrom: string
  windowTo: string
  note: string
}

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('schedule.title'))

const waste = useWasteStore()
const ui = useUiStore()
const route = useRoute()

// Só o que o caminhão leva entra na escolha — o não aceito nem aparece.
const accepted = computed(() => materialsSorted(waste.materials).filter((m) => m.accepted))

// "Agora" resolvido UMA vez: a data mínima e a sugestão saem da mesma semente.
const today = computed(() => new Date(waste.seededAt).toISOString().slice(0, 10))
const suggested = computed(() => new Date(waste.seededAt + 2 * 86_400_000).toISOString().slice(0, 10))

function emptyForm(): FormState {
  return {
    company: '',
    kind: 'condominio',
    contactName: '',
    email: '',
    phone: '',
    city: '',
    uf: '',
    estimatedKg: '',
    preferredDate: suggested.value,
    windowFrom: '08:00',
    windowTo: '12:00',
    note: '',
  }
}

const step = ref(0)
const form = reactive<FormState>(emptyForm())

// `?material=papelao` chega do card do material e já entra marcado.
const initialSlug = route.query.material ? String(route.query.material) : ''
const initialMaterial = initialSlug ? materialBySlug(waste.materials, initialSlug) : undefined
const materialIds = ref<number[]>(initialMaterial && initialMaterial.accepted ? [initialMaterial.id] : [])

const error = ref<string | null>(null)
const sentCode = ref<string | null>(null)

function toggleMaterial(id: number) {
  materialIds.value = materialIds.value.includes(id)
    ? materialIds.value.filter((m) => m !== id)
    : [...materialIds.value, id]
}

const chosen = computed(() =>
  materialIds.value.map((id) => materialById(waste.materials, id)).filter((m) => m !== undefined)
)

/** Validação por etapa: o passo só avança com o que ele mesmo pede. */
function stepError(index: number): string | null {
  if (index === 0) {
    const filled = [form.company, form.contactName, form.email, form.phone, form.city, form.uf]
    return filled.every((v) => v.trim().length > 0) ? null : t('schedule.required')
  }
  if (index === 1) {
    if (materialIds.value.length === 0) return t('schedule.pickOne')
    return Number(form.estimatedKg) > 0 ? null : t('schedule.required')
  }
  return form.preferredDate && form.windowFrom && form.windowTo ? null : t('schedule.required')
}

function next() {
  const problem = stepError(step.value)
  error.value = problem
  if (!problem) step.value = Math.min(2, step.value + 1)
}

function back() {
  error.value = null
  step.value = Math.max(0, step.value - 1)
}

function submit() {
  // Revalida os três passos: dá para chegar aqui e voltar a mexer nos anteriores.
  const problem = stepError(0) ?? stepError(1) ?? stepError(2)
  if (problem) {
    error.value = problem
    return
  }
  const request = waste.createRequest({
    generatorId: null,
    company: form.company.trim(),
    contactName: form.contactName.trim(),
    kind: form.kind,
    email: form.email.trim(),
    phone: form.phone.trim(),
    city: form.city.trim(),
    uf: form.uf.trim().toUpperCase(),
    materialIds: materialIds.value,
    estimatedKg: Number(form.estimatedKg) || 0,
    preferredDate: form.preferredDate,
    windowFrom: form.windowFrom,
    windowTo: form.windowTo,
    note: form.note.trim() || undefined,
    createdAt: new Date(waste.seededAt).toISOString(),
  })
  error.value = null
  sentCode.value = request.code
  ui.notifySuccess(t('schedule.success'))
}

function restart() {
  Object.assign(form, emptyForm())
  materialIds.value = []
  step.value = 0
  error.value = null
  sentCode.value = null
}
</script>
