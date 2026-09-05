<template>
  <div>
    <!-- ---- Capa ---- -->
    <section class="relative isolate overflow-hidden border-b border-themed">
      <div class="absolute inset-0">
        <img :src="wsImage('hero-coleta-seletiva', 1600, 900)" alt="" class="h-full w-full object-cover" />
        <div class="absolute inset-0 bg-gray-900/80" />
      </div>

      <div class="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div class="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div class="min-w-0">
            <p
              class="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur"
            >
              <IconBase name="refresh-cw" :size="13" />
              {{ t('home.hero.eyebrow') }}
            </p>

            <h1 class="mt-5 text-3xl font-bold text-white sm:text-title-md lg:text-title-lg">
              {{ t('home.hero.title') }}
            </h1>
            <p class="mt-5 max-w-2xl text-base leading-relaxed text-white/80">{{ t('home.hero.subtitle') }}</p>

            <div class="mt-8 flex flex-wrap items-center gap-3">
              <RouterLink
                to="/agendar"
                class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="truck" :size="16" />
                {{ t('home.hero.cta') }}
              </RouterLink>
              <RouterLink
                to="/materiais"
                class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg border border-white/30 px-5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                {{ t('home.hero.secondary') }}
              </RouterLink>
            </div>

            <p class="mt-6 inline-flex items-center gap-2 text-xs text-white/60">
              <IconBase name="shield-check" :size="14" />
              {{ t('home.hero.badge') }}
            </p>
          </div>

          <!-- Cartão com os números do período — todos derivados das pesagens. -->
          <div class="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur">
            <p class="text-xs tracking-wider text-white/60 uppercase">{{ t('home.stats.title') }}</p>

            <p class="mt-4 text-title-md leading-none font-bold text-white">{{ formatPercent(stats.rate, lang) }}</p>
            <p class="mt-2 text-sm text-white/70">{{ t('home.stats.rate') }}</p>

            <dl class="mt-6 space-y-3 text-sm">
              <div class="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
                <dt class="text-white/60">{{ t('home.stats.diverted') }}</dt>
                <dd class="font-medium text-white">{{ formatTons(stats.divertedKg, lang) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3 border-t border-white/15 pt-3">
                <dt class="text-white/60">{{ t('home.stats.clients') }}</dt>
                <dd class="font-medium text-white">
                  {{ t('common.clientsCount', { count: stats.clients }, stats.clients) }}
                </dd>
              </div>
            </dl>

            <RouterLink
              to="/transparencia"
              class="focus-ring mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition hover:text-white"
            >
              {{ t('nav.transparency') }}
              <IconBase name="arrow-right" :size="15" />
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- ---- Faixa de impacto ---- -->
    <section class="border-b border-themed" :style="{ backgroundColor: 'var(--tx-card-bg)' }">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 class="text-title-sm font-bold text-heading">{{ t('home.stats.title') }}</h2>

        <dl class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          <div v-for="item in statBand" :key="item.key" class="rounded-2xl border border-themed p-5">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"
            >
              <IconBase :name="item.icon" :size="18" />
            </span>
            <dd class="mt-4 text-2xl font-bold text-heading">{{ item.value }}</dd>
            <dt class="mt-1 text-sm text-muted">{{ t(`home.stats.${item.key}`) }}</dt>
          </div>
        </dl>

        <p class="mt-6 inline-flex items-start gap-2 text-xs text-muted">
          <IconBase name="info" :size="14" class="mt-0.5" />
          {{ t('home.stats.note') }}
        </p>
      </div>
    </section>

    <!-- ---- Como funciona ---- -->
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div class="max-w-2xl">
        <h2 class="text-title-sm font-bold text-heading">{{ t('home.how.title') }}</h2>
        <p class="mt-2 text-base text-muted">{{ t('home.how.subtitle') }}</p>
      </div>

      <ol class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <li v-for="(step, i) in STEPS" :key="step.key" class="surface-card rounded-2xl border p-6">
          <div class="flex items-center justify-between">
            <span
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"
            >
              <IconBase :name="step.icon" :size="20" />
            </span>
            <span class="text-2xl font-bold text-brand-500/25">{{ String(i + 1).padStart(2, '0') }}</span>
          </div>
          <h3 class="mt-4 font-semibold text-heading">{{ t(`home.how.${step.key}.title`) }}</h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">{{ t(`home.how.${step.key}.text`) }}</p>
        </li>
      </ol>
    </section>

    <!-- ---- Quem atendemos ---- -->
    <section class="border-y border-themed" :style="{ backgroundColor: 'var(--tx-card-bg)' }">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div class="max-w-2xl">
          <h2 class="text-title-sm font-bold text-heading">{{ t('home.kinds.title') }}</h2>
          <p class="mt-2 text-base text-muted">{{ t('home.kinds.subtitle') }}</p>
        </div>

        <div class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <article v-for="k in KINDS" :key="k.kind" class="group overflow-hidden rounded-2xl border border-themed">
            <div class="relative h-32 overflow-hidden">
              <img
                :src="wsImage(`gerador-${k.kind}`, 480, 320)"
                alt=""
                loading="lazy"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span class="absolute inset-0 bg-gray-900/35" />
              <span class="absolute bottom-3 left-3 inline-flex items-center gap-2 text-sm font-semibold text-white">
                <IconBase :name="k.icon" :size="16" />
                {{ t(`kind.${k.kind}`) }}
              </span>
            </div>
            <div class="p-5">
              <p class="text-sm leading-relaxed text-muted">{{ t(`home.kinds.${k.kind}`) }}</p>
              <p class="mt-4 text-xs font-medium text-brand-600 dark:text-brand-400">
                {{ t('common.clientsCount', { count: countOf(k.kind) }, countOf(k.kind)) }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ---- Materiais em destaque ---- -->
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="max-w-2xl">
          <h2 class="text-title-sm font-bold text-heading">{{ t('home.materials.title') }}</h2>
          <p class="mt-2 text-base text-muted">{{ t('home.materials.subtitle') }}</p>
        </div>
        <RouterLink
          to="/materiais"
          class="focus-ring inline-flex h-10 items-center gap-1.5 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
        >
          {{ t('home.materials.cta') }}
          <IconBase name="arrow-right" :size="15" />
        </RouterLink>
      </div>

      <div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <MaterialCard v-for="material in featuredMaterials" :key="material.id" :material="material" :lang="lang" compact />
      </div>

      <p class="mt-6 text-xs text-muted">{{ t('materials.priceNote') }}</p>
    </section>

    <!-- ---- Depoimentos ---- -->
    <section class="border-y border-themed" :style="{ backgroundColor: 'var(--tx-card-bg)' }">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div class="max-w-2xl">
          <h2 class="text-title-sm font-bold text-heading">{{ t('home.testimonials.title') }}</h2>
          <p class="mt-2 text-base text-muted">{{ t('home.testimonials.subtitle') }}</p>
        </div>

        <div class="mt-10 grid gap-5 lg:grid-cols-3">
          <figure v-for="tm in TESTIMONIALS" :key="tm.id" class="flex flex-col rounded-2xl border border-themed p-6">
            <IconBase name="message-circle" :size="20" class="text-brand-500" />
            <blockquote class="mt-4 flex-1 text-sm leading-relaxed text-body">“{{ tm.quote }}”</blockquote>
            <figcaption class="mt-6 flex items-center gap-3 border-t border-themed pt-5">
              <Avatar :src="wsImage(tm.avatarSeed, 120, 120)" :name="tm.name" size="md" />
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold text-heading">{{ tm.name }}</span>
                <span class="block truncate text-xs text-muted">{{ tm.role }}</span>
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- ---- Chamada final ---- -->
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div class="overflow-hidden rounded-3xl bg-brand-500 px-6 py-12 text-center sm:px-12">
        <h2 class="mx-auto max-w-3xl text-2xl font-bold text-white sm:text-title-sm">{{ t('home.cta.title') }}</h2>
        <p class="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/80">{{ t('home.cta.text') }}</p>
        <RouterLink
          to="/agendar"
          class="focus-ring mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
        >
          <IconBase name="truck" :size="16" />
          {{ t('home.cta.button') }}
        </RouterLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { wsImage, TESTIMONIALS } from '@/data/mock'
import { generatorsByKind, impactStats, materialsSorted } from '@/data/query'
import { formatCompact, formatNumber, formatPercent, formatTons } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import Avatar from '@/components/ui/Avatar.vue'
import MaterialCard from '@/components/ws/MaterialCard.vue'
import type { GeneratorKind } from '@/data/types'

/** Os quatro passos do fluxo — o texto vem do i18n, aqui fica só o ícone. */
const STEPS = [
  { key: 's1', icon: 'search' },
  { key: 's2', icon: 'truck' },
  { key: 's3', icon: 'calculator' },
  { key: 's4', icon: 'file-text' },
] as const

/** Tipos de gerador na ordem do contrato — a contagem sai dos dados. */
const KINDS: { kind: GeneratorKind; icon: string }[] = [
  { kind: 'condominio', icon: 'home' },
  { kind: 'escola', icon: 'award' },
  { kind: 'industria', icon: 'wrench' },
  { kind: 'comercio', icon: 'store' },
  { kind: 'evento', icon: 'calendar' },
]

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle()

const waste = useWasteStore()

// "Agora" é lido UMA vez e desce para todas as derivações — nada de Date.now()
// espalhado pela árvore, senão dois números da mesma tela discordam.
const stats = computed(() =>
  impactStats(
    { weighings: waste.weighings, routes: waste.routes, materials: waste.materials },
    waste.generators,
    waste.seededAt
  )
)

const byKind = computed(() => generatorsByKind(waste.generators))
const countOf = (kind: GeneratorKind) => byKind.value.get(kind)?.length ?? 0

const featuredMaterials = computed(() =>
  materialsSorted(waste.materials)
    .filter((m) => m.accepted)
    .slice(0, 4)
)

const statBand = computed(() => [
  { key: 'diverted', icon: 'refresh-cw', value: formatTons(stats.value.divertedKg, lang.value) },
  { key: 'total', icon: 'package', value: formatTons(stats.value.totalKg, lang.value) },
  { key: 'rate', icon: 'trending-up', value: formatPercent(stats.value.rate, lang.value) },
  { key: 'co2', icon: 'sparkles', value: `${formatCompact(stats.value.co2Kg, lang.value)} kg` },
  { key: 'clients', icon: 'users', value: formatNumber(stats.value.clients, lang.value) },
])
</script>
