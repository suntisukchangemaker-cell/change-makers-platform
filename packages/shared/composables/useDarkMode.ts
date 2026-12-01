// Shared dark mode composable (class-based, matches Tailwind dark: variant)
export const useDarkMode = () => {
  const isDark = ref(false)

  const apply = () => {
    if (typeof document === 'undefined') return
    document.documentElement.classList.toggle('dark', isDark.value)
  }

  const init = () => {
    if (typeof window === 'undefined') return
    const stored = localStorage.getItem('theme')
    if (stored === 'dark') isDark.value = true
    else if (stored === 'light') isDark.value = false
    else isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
    apply()
  }

  const toggle = () => {
    isDark.value = !isDark.value
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
    }
    apply()
  }

  onMounted(() => {
    init()
  })

  return { isDark, toggle, init }
}