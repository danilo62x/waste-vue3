import { watchEffect, onUnmounted, type Ref } from 'vue'

const BASE = 'Ciclo — Coleta & Reciclagem'

/** Deixa o título em "<title> · <base>" enquanto o componente estiver montado. */
export function usePageTitle(title?: Ref<string> | (() => string) | string) {
  const resolve = () =>
    typeof title === 'function' ? title() : typeof title === 'string' ? title : (title?.value ?? '')
  watchEffect(() => {
    const t = resolve()
    document.title = t ? `${t} · ${BASE}` : BASE
  })
  onUnmounted(() => {
    document.title = BASE
  })
}
