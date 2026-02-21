
import { Suspense } from 'react'
import { DashboardStats } from '@/components/dashboard/dashboard-stats'
import { RecentCampaigns } from '@/components/dashboard/recent-campaigns'
import { CampaignChart } from '@/components/dashboard/campaign-chart'
import { QuickActions } from '@/components/dashboard/quick-actions'

export default function DashboardPage() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-[#001A72] to-[#E87722] bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-gray-600 mt-2 text-lg">
          Visão geral das suas campanhas e métricas
        </p>
      </div>

      {/* Stats Cards */}
      <Suspense fallback={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse bg-gradient-to-br from-gray-200 to-gray-300 h-40 rounded-2xl" />
          ))}
        </div>
      }>
        <DashboardStats />
      </Suspense>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign Chart */}
        <div className="lg:col-span-2">
          <Suspense fallback={
            <div className="animate-pulse bg-gradient-to-br from-gray-200 to-gray-300 h-[450px] rounded-2xl" />
          }>
            <CampaignChart />
          </Suspense>
        </div>

        {/* Quick Actions */}
        <div className="space-y-6">
          <QuickActions />
          
          <Suspense fallback={
            <div className="animate-pulse bg-gradient-to-br from-gray-200 to-gray-300 h-80 rounded-2xl" />
          }>
            <RecentCampaigns />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
