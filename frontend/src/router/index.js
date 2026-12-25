import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import { metaFor, setPageMeta } from '../seo'

// 首頁直接打包，其他頁面切換到時才下載
const About = () => import('../views/About.vue')
const Portfolio = () => import('../views/Portfolio.vue')
const Commission = () => import('../views/Commission.vue')
const Board = () => import('../views/Board.vue')
const Store = () => import('../views/Store.vue')
const Links = () => import('../views/Links.vue')
const WorkDetail = () => import('../views/WorkDetail.vue')
const Terms = () => import('../views/Terms.vue')
const News = () => import('../views/News.vue')
const NotFound = () => import('../views/NotFound.vue')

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

router.afterEach((to, from) => {
  // 作品頁載入完會再換成作品名稱；後台自己設標題
  if (!to.meta.admin) setPageMeta(metaFor(to.name), to.path)
  // 結構化資料是建置時寫給進站那一頁的，換頁後就不適用
  if (from.matched.length) document.querySelectorAll('script[data-page]').forEach((el) => el.remove())
})

export default router
