export default defineNuxtRouteMiddleware((to) => {
  const user = useSupabaseUser()
  const publicRoutes = ['/', '/login', '/signup', '/auth/confirm']

  if (!user.value && !publicRoutes.includes(to.path)) {
    return navigateTo('/login')
  }
})