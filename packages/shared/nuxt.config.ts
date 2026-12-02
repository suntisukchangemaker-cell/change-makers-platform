/// <reference types="node" />
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  // Nuxt layer
  extends: [],
  modules: ['@nuxtjs/supabase', '@nuxtjs/tailwindcss'],
  css: ['~/assets/css/tokens.css'],
  app: {
    head: {
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&family=Sarabun:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap',
        },
      ],
    },
  },
  supabase: {
    url: process.env.SUPABASE_URL || 'https://yfirbvtbhddfdipnvpix.supabase.co',
    key: process.env.SUPABASE_KEY || 'sb_publishable_5MXXUHjxXvs5OJKPNnKG-A_7dy9i-JE',
    redirectOptions: {
      login: '/login',
      callback: '/auth/confirm',
      exclude: ['/', '/login', '/signup', '/signup/*', '/auth/*', '/projects', '/projects/*', '/campaigns', '/campaigns/*', '/campaigns/**', '/registrations', '/registrations/*', '/articles', '/articles/*', '/vault', '/vault/*'],
    },
  },
  runtimeConfig: {
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    public: {
      supabaseUrl: process.env.SUPABASE_URL || 'https://yfirbvtbhddfdipnvpix.supabase.co',
      supabaseKey: process.env.SUPABASE_KEY || 'sb_publishable_5MXXUHjxXvs5OJKPNnKG-A_7dy9i-JE',
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAGbEJ1FYhvD-fqss',
    },
  },
  compatibilityDate: '2025-01-01',
})