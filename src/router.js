import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import UnitView from './views/UnitView.vue'
import ReviewQueueView from './views/ReviewQueueView.vue'
import GlossaryView from './views/GlossaryView.vue'
import ReferenceView from './views/ReferenceView.vue'
import ExamView from './views/ExamView.vue'
import SettingsView from './views/SettingsView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/unit/:unitId', name: 'unit', component: UnitView },
    { path: '/review', name: 'review', component: ReviewQueueView },
    { path: '/glossary', name: 'glossary', component: GlossaryView },
    { path: '/reference', name: 'reference', component: ReferenceView },
    { path: '/exam', name: 'exam', component: ExamView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
