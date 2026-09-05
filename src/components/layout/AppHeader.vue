<template>
  <header class="surface-header sticky top-0 z-30 flex w-full border-b">
    <div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800"
          aria-label="Toggle sidebar"
          @click="onToggleSidebar"
        >
          <IconBase name="menu" :size="20" />
        </button>

        <RouterLink
          to="/app/rotas"
          class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex"
        >
          <IconBase name="plus" :size="18" />
          {{ t('appNav.newRoute') }}
        </RouterLink>
      </div>

      <div class="flex items-center gap-2">
        <span class="hidden text-xs text-muted xl:inline">
          {{ formatNumber(waste.weighings.length, lang) }} {{ t('scale.list.title').toLowerCase() }}
        </span>
        <LanguageSwitcher />
        <button
          type="button"
          class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800"
          :aria-label="t('common.theme')"
          @click="ui.toggleDarkMode()"
        >
          <IconBase :name="ui.darkMode ? 'sun' : 'moon'" :size="18" />
        </button>

        <div ref="notifRef" class="relative">
          <button
            type="button"
            class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800"
            :aria-label="t('appNav.notifications')"
            @click="notifOpen = !notifOpen"
          >
            <IconBase name="bell" :size="18" />
            <span v-if="notifications.length > 0" class="absolute top-1.5 right-1.5 flex h-2 w-2">
              <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75" />
              <span class="relative inline-flex h-2 w-2 rounded-full bg-error-500" />
            </span>
          </button>
          <div
            v-if="notifOpen"
            class="surface-card absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-xl border shadow-theme-lg"
          >
            <div class="flex items-center justify-between border-b border-themed px-4 py-3">
              <p class="text-sm font-semibold text-heading">{{ t('appNav.notifications') }}</p>
            </div>
            <ul class="max-h-72 divide-y divide-themed overflow-y-auto">
              <li v-for="n in notifications" :key="n.id">
                <RouterLink
                  :to="n.to"
                  class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"
                  @click="notifOpen = false"
                >
                  <span class="mt-1 flex h-2 w-2 shrink-0 rounded-full bg-warning-500" />
                  <p class="min-w-0 flex-1 text-sm font-medium text-heading">{{ n.text }}</p>
                </RouterLink>
              </li>
              <li v-if="!notifications.length" class="px-4 py-6 text-center text-sm text-muted">
                {{ t('dashboard.alerts.none') }}
              </li>
            </ul>
          </div>
        </div>

        <div ref="dropdownRef" class="relative">
          <button type="button" class="ml-1 flex items-center gap-3" @click="dropdownOpen = !dropdownOpen">
            <span class="hidden text-right lg:block">
              <span class="block text-sm font-medium text-heading">{{ auth.user?.name || '—' }}</span>
              <span class="block text-xs text-muted">{{ auth.user?.role || '—' }}</span>
            </span>
            <span class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 font-semibold text-white">
              {{ initials }}
            </span>
            <IconBase name="chevron-down" :size="16" class="text-muted" />
          </button>

          <div v-if="dropdownOpen" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg">
            <div class="border-b border-themed px-4 py-3">
              <p class="truncate text-sm font-medium text-heading">{{ auth.user?.name || '—' }}</p>
              <p class="truncate text-xs text-muted">{{ auth.user?.email || '' }}</p>
            </div>
            <ul class="py-1">
              <li>
                <RouterLink
                  to="/app/configuracoes"
                  class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800"
                  @click="dropdownOpen = false"
                >
                  <IconBase name="settings" :size="16" /> {{ t('appNav.settings') }}
                </RouterLink>
              </li>
              <li>
                <RouterLink
                  to="/"
                  class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800"
                  @click="dropdownOpen = false"
                >
                  <IconBase name="globe" :size="16" /> {{ t('appNav.viewSite') }}
                </RouterLink>
              </li>
            </ul>
            <div class="border-t border-themed py-1">
              <button
                type="button"
                class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10"
                @click="handleLogout"
              >
                <IconBase name="logout" :size="16" /> {{ t('appNav.logout') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { useWasteStore } from '@/stores/waste'
import { divergentWeighings, draftMtrs, expiringLicenses, overloadedRoutes, weighingCheck } from '@/data/query'
import { formatDate, formatNumber, formatSignedPct } from '@/lib/format'
import IconBase from '@/components/ui/IconBase.vue'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'

const { t, locale } = useI18n()
const lang = computed(() => locale.value)
const router = useRouter()

const ui = useUiStore()
const auth = useAuthStore()
const waste = useWasteStore()

const dropdownOpen = ref(false)
const notifOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)
const notifRef = ref<HTMLElement | null>(null)

const initials = computed(() => {
  const user = auth.user
  if (!user) return '?'
  return user.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
})

// "Agora" resolvido a partir da semente e repassado às derivações.
const notifications = computed(() => {
  const now = waste.seededAt
  const items: { id: string; text: string; to: string }[] = []

  for (const route of overloadedRoutes(waste.routes, waste.vehicles).slice(0, 2)) {
    items.push({ id: `ov-${route.id}`, text: t('notifications.overload', { route: route.code }), to: '/app/rotas' })
  }
  for (const weighing of divergentWeighings(waste.weighings).slice(0, 2)) {
    const check = weighingCheck(weighing)
    items.push({
      id: `dv-${weighing.id}`,
      text: t('notifications.divergence', {
        ticket: weighing.ticket,
        pct: formatSignedPct(check.diffPct, lang.value),
      }),
      to: '/app/balanca',
    })
  }
  for (const destination of expiringLicenses(waste.destinations, now, 45).slice(0, 2)) {
    items.push({
      id: `lic-${destination.id}`,
      text: t('notifications.license', {
        name: destination.name,
        date: formatDate(destination.licenseUntil, lang.value),
      }),
      to: '/app/configuracoes',
    })
  }
  for (const mtr of draftMtrs(waste.mtrs).slice(0, 2)) {
    items.push({ id: `mtr-${mtr.id}`, text: t('notifications.draft', { number: mtr.number }), to: '/app/mtr' })
  }
  return items
})

function onDocumentClick(e: MouseEvent) {
  const target = e.target as Node
  if (dropdownRef.value && !dropdownRef.value.contains(target)) dropdownOpen.value = false
  if (notifRef.value && !notifRef.value.contains(target)) notifOpen.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onUnmounted(() => document.removeEventListener('click', onDocumentClick))

function onToggleSidebar() {
  if (window.innerWidth < 1024) ui.toggleSidebarMobile()
  else ui.toggleSidebar()
}

function handleLogout() {
  auth.logout()
  router.push('/login')
  dropdownOpen.value = false
}
</script>
