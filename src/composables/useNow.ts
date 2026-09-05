import { ref, onMounted, onUnmounted, type Ref } from 'vue'

/**
 * Relógio compartilhado da página inteira.
 *
 * Existe **um único** `setInterval` de 1 segundo para a aplicação toda, ligado
 * quando o primeiro componente assina e desligado quando o último sai.
 */
const now = ref(Date.now())
let timer: number | null = null
let subscribers = 0

function subscribe() {
  subscribers++
  if (timer === null) {
    timer = window.setInterval(() => {
      now.value = Date.now()
    }, 1000)
  }
}

function unsubscribe() {
  subscribers = Math.max(0, subscribers - 1)
  if (subscribers === 0 && timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
}

/** Milissegundos de "agora", atualizado de segundo em segundo. */
export function useNow(): Ref<number> {
  onMounted(subscribe)
  onUnmounted(unsubscribe)
  return now
}
