import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './assets/kinta.css'
import { useAuth } from '@/composables/useAuth'

async function bootstrap() {
  // Validate any stored session against the server before mounting so the UI
  // starts from an accurate auth state (and stale tokens are cleared).
  await useAuth().init()

  createApp(App).use(router).mount('#app')
}

bootstrap()
