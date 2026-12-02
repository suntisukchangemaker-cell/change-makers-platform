import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  extends: ['../../packages/shared'],
  modules: ['@nuxtjs/supabase'],
  devtools: { enabled: true },
  compatibilityDate: '2025-01-01',
  nitro: {
    preset: 'cloudflare-pages',
  },
  supabase: {
    redirectOptions: {
      login: '/login',
      callback: '/auth/confirm',
      exclude: ['/', '/login', '/signup', '/signup/*', '/auth/*', '/projects', '/projects/*', '/campaigns', '/campaigns/*', '/campaigns/**', '/registrations', '/registrations/*', '/articles', '/articles/*', '/vault', '/vault/*'],
    },
  },
})