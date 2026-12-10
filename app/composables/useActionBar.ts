// Counts save bars on screen, so the layout can hide the bottom menu while one is shown.
export function useActionBar() {
  const count = useState<number>('app-action-bar-count', () => 0)
  const isShown = computed(() => count.value > 0)

  function register() {
    onMounted(() => {
      count.value += 1
    })
    onBeforeUnmount(() => {
      count.value = Math.max(0, count.value - 1)
    })
  }

  return { isShown, register }
}
