import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import About from '../views/About.vue'
import Portfolio from '../views/Portfolio.vue'
import Commission from '../views/Commission.vue'
import Board from '../views/Board.vue'
import Store from '../views/Store.vue'
import Links from '../views/Links.vue'
import WorkDetail from '../views/WorkDetail.vue'
import Terms from '../views/Terms.vue'
import News from '../views/News.vue'
import NotFound from '../views/NotFound.vue'

// 後台另外打包，訪客不會下載到
const AdminView = () => import('../views/admin/AdminView.vue')

export const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/about', name: 'about', component: About },
  { path: '/portfolio', name: 'portfolio', component: Portfolio },
  { path: '/commission', name: 'commission', component: Commission },
  { path: '/board', name: 'board', component: Board },
  { path: '/store', name: 'store', component: Store },
  { path: '/links', name: 'links', component: Links },
  { path: '/work/:id', name: 'work-detail', component: WorkDetail },
  { path: '/terms', name: 'terms', component: Terms },
  { path: '/news', name: 'news', component: News },
  // 後台：權限由 Supabase Auth + 資料庫 RLS 決定，前端不做 localStorage token 守衛
  { path: '/admin/:section?', name: 'admin', component: AdminView, meta: { admin: true } },
  // 舊網址
  { path: '/login', redirect: '/admin' },
  { path: '/dashboard', redirect: '/admin' },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFound }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, saved) {
    return saved || { top: 0 }
  }
})

export default router
