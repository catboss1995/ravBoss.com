import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { installWebfonts } from './services/webfonts'
import './style.scss'
import './styles/materials.scss'
import './styles/ornament.scss'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
installWebfonts(document.getElementById('app'))
