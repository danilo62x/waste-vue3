<template>
  <div>
    <PageHeader
      :title="t('settings.title')"
      :subtitle="t('settings.subtitle')"
      :crumbs="[{ label: t('appNav.dashboard'), href: '/app' }, { label: t('settings.title') }]"
    />

    <div class="surface-card rounded-2xl border p-5">
      <Tabs v-model="tab" :tabs="tabItems">
        <!-- ---- Perfil ---- -->
        <div v-if="tab === 0" class="max-w-2xl space-y-5">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label :class="labelClass">{{ t('settings.profile.name') }}</label>
              <input v-model="profile.name" :class="control" />
            </div>
            <div>
              <label :class="labelClass">{{ t('settings.profile.email') }}</label>
              <input v-model="profile.email" type="email" :class="control" />
            </div>
            <div>
              <label :class="labelClass">{{ t('settings.profile.role') }}</label>
              <input v-model="profile.role" :class="control" />
            </div>
            <div>
              <label :class="labelClass">{{ t('settings.profile.phone') }}</label>
              <input v-model="profile.phone" :class="control" />
            </div>
            <div class="sm:col-span-2">
              <label :class="labelClass">{{ t('settings.profile.registration') }}</label>
              <input v-model="profile.registration" :class="control" />
            </div>
          </div>

          <button
            type="button"
            class="focus-ring h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="saveProfile"
          >
            {{ t('common.save') }}
          </button>
        </div>

        <!-- ---- Empresa ---- -->
        <div v-else-if="tab === 1" class="max-w-2xl space-y-5">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label :class="labelClass">{{ t('settings.company.name') }}</label>
              <input v-model="company.name" :class="control" />
            </div>
            <div>
              <label :class="labelClass">{{ t('settings.company.document') }}</label>
              <input v-model="company.cnpj" :class="control" />
            </div>
            <div class="sm:col-span-2">
              <label :class="labelClass">{{ t('settings.company.address') }}</label>
              <input v-model="company.address" :class="control" />
            </div>
            <div>
              <label :class="labelClass">{{ t('settings.company.city') }}</label>
              <input v-model="company.city" :class="control" />
            </div>
            <div>
              <label :class="labelClass">{{ t('settings.company.site') }}</label>
              <input v-model="company.site" :class="control" />
            </div>
            <div class="sm:col-span-2">
              <label :class="labelClass">{{ t('settings.company.tolerance') }}</label>
              <input v-model.number="company.tolerance" type="number" :class="control" />
              <p class="mt-1 text-xs text-muted">{{ t('settings.company.toleranceHint') }}</p>
            </div>
          </div>

          <button
            type="button"
            class="focus-ring h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="saveCompany"
          >
            {{ t('common.save') }}
          </button>
        </div>

        <!-- ---- Licenças ---- -->
        <div v-else-if="tab === 2" class="space-y-8">
          <p class="flex items-start gap-2 rounded-xl bg-warning-50 p-4 text-sm text-body dark:bg-warning-500/10">
            <IconBase name="alert-triangle" :size="16" class="mt-0.5 shrink-0 text-warning-500" />
            {{ t('settings.licenses.note') }}
          </p>

          <section>
            <h2 class="text-base font-semibold text-heading">{{ t('settings.licenses.destinations') }}</h2>
            <div class="mt-3 overflow-x-auto">
              <table class="w-full min-w-[720px] text-sm">
                <thead>
                  <tr class="border-b border-themed">
                    <th :class="th">{{ t('settings.licenses.columns.name') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.kind') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.classes') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.until') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.status') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-themed">
                  <tr
                    v-for="destination in waste.destinations"
                    :key="destination.id"
                    :class="alerting.has(destination.id) ? 'bg-warning-50/40 dark:bg-warning-500/5' : ''"
                  >
                    <td class="py-3 pr-4">
                      <p class="font-medium text-heading">{{ destination.name }}</p>
                      <p class="mt-0.5 text-xs text-muted">{{ destination.cnpj }}</p>
                    </td>
                    <td class="py-3 pr-4 text-muted">{{ t(`destinationKind.${destination.kind}`) }}</td>
                    <td class="py-3 pr-4">
                      <span class="flex flex-wrap gap-1">
                        <ClassBadge
                          v-for="wasteClass in destination.licensedClasses"
                          :key="wasteClass"
                          :waste-class="wasteClass"
                          size="sm"
                        />
                      </span>
                    </td>
                    <td class="py-3 pr-4 text-body tabular-nums">
                      {{ formatDate(destination.licenseUntil, lang) }}
                    </td>
                    <td class="py-3 pr-4">
                      <Badge :color="LICENSE_COLOR[licenseState(destination.licenseUntil)]" dot>
                        {{ t(`settings.licenses.${licenseState(destination.licenseUntil)}`) }}
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 class="text-base font-semibold text-heading">{{ t('settings.licenses.transporters') }}</h2>
            <div class="mt-3 overflow-x-auto">
              <table class="w-full min-w-[560px] text-sm">
                <thead>
                  <tr class="border-b border-themed">
                    <th :class="th">{{ t('settings.licenses.columns.name') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.number') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.until') }}</th>
                    <th :class="th">{{ t('settings.licenses.columns.status') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-themed">
                  <tr v-for="transporter in waste.transporters" :key="transporter.id">
                    <td class="py-3 pr-4">
                      <p class="font-medium text-heading">{{ transporter.name }}</p>
                      <p class="mt-0.5 text-xs text-muted">{{ transporter.cnpj }}</p>
                    </td>
                    <td class="py-3 pr-4 text-body">{{ transporter.licenseNumber }}</td>
                    <td class="py-3 pr-4 text-body tabular-nums">
                      {{ formatDate(transporter.licenseUntil, lang) }}
                    </td>
                    <td class="py-3 pr-4">
                      <Badge :color="LICENSE_COLOR[licenseState(transporter.licenseUntil)]" dot>
                        {{ t(`settings.licenses.${licenseState(transporter.licenseUntil)}`) }}
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <!-- ---- Preferências ---- -->
        <div v-else class="max-w-2xl space-y-6">
          <div class="flex items-center justify-between gap-4 rounded-xl border border-themed p-4">
            <div class="min-w-0">
              <p class="text-sm font-medium text-heading">{{ t('settings.preferences.darkMode') }}</p>
              <p class="mt-0.5 text-xs text-muted">{{ t('settings.preferences.darkModeHint') }}</p>
            </div>
            <SwitchToggle :model-value="ui.darkMode" @update:model-value="ui.setDarkMode($event)" />
          </div>

          <div class="flex items-center justify-between gap-4 rounded-xl border border-themed p-4">
            <div class="min-w-0">
              <p class="text-sm font-medium text-heading">{{ t('settings.preferences.emailAlerts') }}</p>
            </div>
            <SwitchToggle v-model="emailAlerts" />
          </div>

          <div>
            <label :class="labelClass">{{ t('settings.preferences.language') }}</label>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="language in LANGUAGES"
                :key="language.code"
                type="button"
                :class="[
                  'focus-ring flex h-11 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition',
                  lang === language.code
                    ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-400'
                    : 'border-themed text-body hover:border-brand-400',
                ]"
                @click="setLanguage(language.code)"
              >
                <span aria-hidden="true">{{ language.flag }}</span>
                {{ language.label }}
              </button>
            </div>
          </div>

          <button
            type="button"
            class="focus-ring inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-400 hover:text-brand-600"
            @click="ui.openCookieBanner()"
          >
            <IconBase name="cookie" :size="16" />
            {{ t('settings.preferences.cookieBanner') }}
          </button>

          <div class="rounded-xl border border-dashed border-error-200 p-4 dark:border-error-500/30">
            <p class="flex items-center gap-2 text-sm font-semibold text-heading">
              <IconBase name="refresh-cw" :size="16" class="text-error-500" />
              {{ t('settings.danger.title') }}
            </p>
            <p class="mt-1 text-xs text-muted">{{ t('settings.danger.text') }}</p>
            <button
              type="button"
              class="focus-ring mt-3 h-10 rounded-lg border border-error-200 px-4 text-sm font-medium text-error-600 transition hover:bg-error-50 dark:border-error-500/30 dark:text-error-500 dark:hover:bg-error-500/10"
              @click="resetDemo"
            >
              {{ t('settings.danger.button') }}
            </button>
          </div>
        </div>
      </Tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useWasteStore } from '@/stores/waste'
import { expiringLicenses } from '@/data/query'
import { COMPANY } from '@/data/mock'
import { formatDate } from '@/lib/format'
import { LANGUAGES, setLanguage } from '@/i18n'
import PageHeader from '@/components/app/PageHeader.vue'
import Tabs from '@/components/ui/Tabs.vue'
import IconBase from '@/components/ui/IconBase.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import Badge from '@/components/ui/Badge.vue'
import ClassBadge from '@/components/ws/ClassBadge.vue'

/** Mesma janela de aviso que `expiringLicenses` usa por padrão. */
const LICENSE_WINDOW_DAYS = 60

type LicenseState = 'valid' | 'expiring' | 'expired'

const LICENSE_COLOR: Record<LicenseState, 'success' | 'warning' | 'error'> = {
  valid: 'success',
  expiring: 'warning',
  expired: 'error',
}

const control =
  'h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body outline-none focus:border-brand-300 focus-ring'
const labelClass = 'mb-1.5 block text-sm font-medium text-heading'
const th = 'py-2 pr-4 text-left text-xs font-medium uppercase tracking-wide text-muted'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
usePageTitle(() => t('settings.title'))

const auth = useAuthStore()
const ui = useUiStore()
const waste = useWasteStore()

const tab = ref(0)

const tabItems = computed(() => [
  { label: t('settings.tabs.profile'), icon: 'user' },
  { label: t('settings.tabs.company'), icon: 'briefcase' },
  { label: t('settings.tabs.licenses'), icon: 'shield-check' },
  { label: t('settings.tabs.preferences'), icon: 'settings' },
])

const profile = reactive({
  name: auth.user?.name ?? '',
  email: auth.user?.email ?? '',
  role: auth.user?.role ?? '',
  registration: auth.user?.registration ?? '',
  phone: auth.user?.phone ?? '',
})

const company = reactive({
  name: COMPANY.name,
  cnpj: COMPANY.cnpj,
  address: COMPANY.address,
  city: COMPANY.city,
  site: COMPANY.site,
  tolerance: COMPANY.tolerancePct,
})

const emailAlerts = ref(true)

// "Agora" da demonstração: uma única referência decide vencida × a vencer.
const dates = computed(() => ({
  today: new Date(waste.seededAt).toISOString().slice(0, 10),
  limit: new Date(waste.seededAt + LICENSE_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10),
}))

/** Ids que a emissão do MTR já trava ou vai travar — mesma regra do manifesto. */
const alerting = computed(
  () => new Set(expiringLicenses(waste.destinations, waste.seededAt, LICENSE_WINDOW_DAYS).map((d) => d.id))
)

/**
 * Situação da licença a partir de duas datas já resolvidas pela tela — o
 * "hoje" e o limite da janela de aviso vêm prontos para que a linha não
 * chame o relógio de novo.
 */
function licenseState(until: string): LicenseState {
  if (until < dates.value.today) return 'expired'
  if (until <= dates.value.limit) return 'expiring'
  return 'valid'
}

function saveProfile() {
  auth.updateProfile({ ...profile })
  ui.notifySuccess(t('settings.saved'))
}

function saveCompany() {
  ui.notifySuccess(t('settings.saved'))
}

function resetDemo() {
  waste.reset()
  ui.notifySuccess(t('settings.danger.done'))
}
</script>
