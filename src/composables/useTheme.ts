import { useUiStore } from '@/stores/ui'

/** Aplica no `<html>` a preferência de tema guardada, na subida do app. */
export function useTheme() {
  const ui = useUiStore()
  function init() {
    ui.applyTheme()
  }
  return { init }
}
