import { Bird, ClipboardList, FileBarChart, HeartPulse, LayoutDashboard, Settings, Wallet, Wheat } from 'lucide-react'

export const NAV_ITEMS = [
  { path: '/', group: 'nav.groupOverview', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { path: '/batches', group: 'nav.groupFarm', labelKey: 'nav.batches', icon: Bird },
  { path: '/daily-records', labelKey: 'nav.dailyRecords', icon: ClipboardList },
  { path: '/feed', labelKey: 'nav.feed', icon: Wheat },
  { path: '/expenses-sales', group: 'nav.groupBusiness', labelKey: 'nav.expensesSales', icon: Wallet },
  { path: '/health', labelKey: 'nav.health', icon: HeartPulse },
  { path: '/reports', labelKey: 'nav.reports', icon: FileBarChart, ownerOnly: true },
  { path: '/settings', group: 'nav.groupSystem', labelKey: 'nav.settings', icon: Settings },
]

/** Reports are all about money, so workers do not get them. */
export const canOpen = (user, path) => user.role !== 'worker' || !NAV_ITEMS.find((item) => item.path === path)?.ownerOnly
