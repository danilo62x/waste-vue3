<template>
  <div>
    <!-- ---- Cabeçalho ---- -->
    <section class="border-b border-themed" :style="{ backgroundColor: 'var(--tx-card-bg)' }">
      <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div class="max-w-3xl">
          <p
            class="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-400"
          >
            <IconBase name="refresh-cw" :size="13" />
            {{ t('home.hero.eyebrow') }}
          </p>
          <h1 class="mt-5 text-title-sm font-bold text-heading">{{ t('services.title') }}</h1>
          <p class="mt-3 text-base leading-relaxed text-muted">{{ t('services.subtitle') }}</p>
        </div>

        <!-- Índice rápido dos quatro contratos. -->
        <div class="mt-8 flex flex-wrap gap-3">
          <a
            v-for="item in SERVICES"
            :key="item.id"
            :href="`#servico-${item.slug}`"
            class="focus-ring inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
          >
            <IconBase :name="item.icon" :size="15" />
            {{ t(`services.items.${item.slug}.name`) }}
          </a>
        </div>
      </div>
    </section>

    <!-- ---- Um bloco alternado por serviço ---- -->
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <section
        v-for="(item, index) in SERVICES"
        :key="item.id"
        :id="`servico-${item.slug}`"
        class="scroll-mt-24 border-b border-themed py-14 last:border-0"
      >
        <div class="grid items-center gap-10 lg:grid-cols-2">
          <div :class="['min-w-0', index % 2 === 1 ? 'lg:order-2' : '']">
            <div class="overflow-hidden rounded-3xl">
              <img
                :src="wsImage(item.imageSeed, 800, 560)"
                :alt="t(`services.items.${item.slug}.name`)"
                loading="lazy"
                class="h-full w-full object-cover"
              />
            </div>
          </div>

          <div :class="['min-w-0', index % 2 === 1 ? 'lg:order-1' : '']">
            <span
              class="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"
            >
              <IconBase :name="item.icon" :size="22" />
            </span>

            <p class="mt-5 text-xs font-semibold tracking-wider text-brand-500 uppercase">
              {{ String(index + 1).padStart(2, '0') }}
            </p>
            <h2 class="mt-1 text-2xl font-bold text-heading">{{ t(`services.items.${item.slug}.name`) }}</h2>
            <p class="mt-3 text-base leading-relaxed text-muted">{{ t(`services.items.${item.slug}.desc`) }}</p>

            <p class="mt-7 text-xs tracking-wider text-muted uppercase">{{ t('services.includesTitle') }}</p>
            <ul class="mt-3 space-y-2.5">
              <li v-for="key in item.includes" :key="key" class="flex items-start gap-3 text-sm text-body">
                <span
                  class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500"
                >
                  <IconBase name="check" :size="13" :stroke-width="2.6" />
                </span>
                {{ t(`services.includes.${key}`) }}
              </li>
            </ul>

            <RouterLink
              to="/agendar"
              class="focus-ring mt-8 inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
            >
              <IconBase name="file-text" :size="16" />
              {{ t('services.cta') }}
            </RouterLink>
          </div>
        </div>
      </section>
    </div>

    <!-- ---- Para onde o resíduo vai: destinadores licenciados ---- -->
    <section class="border-y border-themed" :style="{ backgroundColor: 'var(--tx-card-bg)' }">
      <div class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div class="max-w-3xl">
          <h2 class="text-title-sm font-bold text-heading">{{ t('settings.licenses.destinations') }}</h2>
          <p class="mt-2 text-base text-muted">{{ t('mtr.subtitle') }}</p>
        </div>

        <div class="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <article v-for="d in waste.destinations" :key="d.id" class="flex flex-col rounded-2xl border border-themed p-5">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 class="text-base font-semibold text-heading">{{ d.name }}</h3>
                <p class="mt-1 text-xs text-muted">{{ t(`destinationKind.${d.kind}`) }}</p>
              </div>
              <span
                :class="[
                  'inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-medium',
                  statusStyle(d),
                ]"
              >
                {{ statusLabel(d) }}
              </span>
            </div>

            <p class="mt-4 inline-flex items-center gap-1.5 text-sm text-body">
              <IconBase name="map-pin" :size="14" class="text-muted" />
              {{ d.city }} — {{ d.uf }}
            </p>

            <p class="mt-5 text-xs tracking-wider text-muted uppercase">{{ t('mtr.licensed') }}</p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <ClassBadge v-for="cls in d.licensedClasses" :key="cls" :waste-class="cls" size="sm" />
            </div>

            <div class="mt-auto flex items-center justify-between gap-3 border-t border-themed pt-4 text-sm">
              <span class="text-muted">{{ t('mtr.licenseUntil') }}</span>
              <span :class="['font-medium', isExpired(d) ? 'text-error-600 dark:text-error-500' : 'text-heading']">
                {{ formatDate(d.licenseUntil, lang) }}
              </span>
            </div>
          </article>
        </div>

        <p class="mt-6 inline-flex items-start gap-2 text-xs text-muted">
          <IconBase name="info" :size="14" class="mt-0.5" />
          {{ t('settings.licenses.note') }}
        </p>
      </div>
    </section>

    <!-- ---- Chamada final ---- -->
    <section class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div class="overflow-hidden rounded-3xl bg-brand-500 px-6 py-12 text-center sm:px-12">
        <h2 class="mx-auto max-w-3xl text-2xl font-bold text-white sm:text-title-sm">{{ t('home.cta.title') }}</h2>
        <p class="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/80">{{ t('home.cta.text') }}</p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
          <RouterLink
            to="/agendar"
            class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
          >
            <IconBase name="truck" :size="16" />
            {{ t('services.cta') }}
          </RouterLink>
          <RouterLink
            to="/materiais"
            class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg border border-white/40 px-6 text-sm font-medium text-white transition hover:bg-white/10"
          >
            {{ t('home.hero.secondary') }}
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useWasteStore } from '@/stores/waste'
import { SERVICES, wsImage } from '@/data/mock'
import { expiringLicenses } from '@/data/query'
import { formatDate } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import ClassBadge from '@/components/ws/ClassBadge.vue'
import type { Destination } from '@/data/types'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('services.title'))

const waste = useWasteStore()

// "Agora" resolvido uma vez: a mesma referência decide vencida × a vencer.
const today = computed(() => new Date(waste.seededAt).toISOString().slice(0, 10))

/** Ids com licença vencida ou vencendo em até 60 dias — mesma regra do MTR. */
const alerting = computed(() => new Set(expiringLicenses(waste.destinations, waste.seededAt).map((d) => d.id)))

const isExpired = (d: Destination) => d.licenseUntil < today.value
const isExpiring = (d: Destination) => !isExpired(d) && alerting.value.has(d.id)

const statusLabel = (d: Destination) =>
  isExpired(d)
    ? t('settings.licenses.expired')
    : isExpiring(d)
      ? t('settings.licenses.expiring')
      : t('settings.licenses.valid')

const statusStyle = (d: Destination) =>
  isExpired(d)
    ? 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
    : isExpiring(d)
      ? 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400'
      : 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
</script>
