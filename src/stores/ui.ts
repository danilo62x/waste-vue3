import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: number
  message: string
  type: ToastType
  duration: number
}

export type CardView = 'grid' | 'list'

let toastId = 0

export const useUiStore = defineStore(
  'ws-ui',
  () => {
    const darkMode = ref(false)
    const sidebarCollapsed = ref(false)
    const sidebarMobileOpen = ref(false)
    const toasts = ref<Toast[]>([])
    const cookiesAccepted = ref(false)
    const showCookieBanner = ref(false)
    /** Grade ou lista na vitrine de materiais — persistido. */
    const cardView = ref<CardView>('grid')

    function applyTheme() {
      const root = document.documentElement
      if (darkMode.value) root.classList.add('dark')
      else root.classList.remove('dark')
    }
    function toggleDarkMode() {
      darkMode.value = !darkMode.value
      applyTheme()
    }
    function setDarkMode(val: boolean) {
      darkMode.value = val
      applyTheme()
    }
    function toggleSidebar() {
      sidebarCollapsed.value = !sidebarCollapsed.value
    }
    function toggleSidebarMobile(val?: boolean) {
      sidebarMobileOpen.value = val !== undefined ? val : !sidebarMobileOpen.value
    }
    function setCardView(view: CardView) {
      cardView.value = view
    }
    function dismissToast(id: number) {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }
    function notify(message: string, type: ToastType = 'info', duration = 4000) {
      const id = ++toastId
      toasts.value.push({ id, message, type, duration })
      setTimeout(() => dismissToast(id), duration)
    }
    function notifySuccess(message: string) {
      notify(message, 'success')
    }
    function notifyError(message: string) {
      notify(message, 'error')
    }
    function notifyWarning(message: string) {
      notify(message, 'warning')
    }
    function acceptCookies() {
      cookiesAccepted.value = true
      showCookieBanner.value = false
    }
    function declineCookies() {
      cookiesAccepted.value = false
      showCookieBanner.value = false
    }
    function openCookieBanner() {
      showCookieBanner.value = true
    }
    function closeCookieBanner() {
      showCookieBanner.value = false
    }

    return {
      darkMode,
      sidebarCollapsed,
      sidebarMobileOpen,
      toasts,
      cookiesAccepted,
      showCookieBanner,
      cardView,
      toggleDarkMode,
      setDarkMode,
      applyTheme,
      toggleSidebar,
      toggleSidebarMobile,
      setCardView,
      notify,
      notifySuccess,
      notifyError,
      notifyWarning,
      dismissToast,
      acceptCookies,
      declineCookies,
      openCookieBanner,
      closeCookieBanner,
    }
  },
  {
    persist: {
      key: 'ws-ui',
      pick: ['darkMode', 'sidebarCollapsed', 'cookiesAccepted', 'cardView'],
    },
  }
)
