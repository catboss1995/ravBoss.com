import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { installWebfonts } from './services/webfonts'
import { installAnalytics } from './services/analytics'
import './style.scss'
import './styles/materials.scss'
import './styles/ornament.scss'

const app = createApp(App)

installAnalytics(router)
app.use(createPinia())
app.use(router)

app.mount('#app')
installWebfonts(document.getElementById('app'))
