
import { Sidebar, MobileSidebar } from '@/components/layout/sidebar'
import { AuthGuard } from '@/components/auth-guard'
import { HeaderClock } from '@/components/layout/header-clock'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-orange-50/20">
        <div className="flex h-screen">
          <Sidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Mobile header */}
            <div className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-gray-200 shadow-sm">
              <MobileSidebar />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-[#E87722] to-[#FF9944] rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm font-bold">C</span>
                </div>
                <span className="font-bold text-[#001A72]">CasaConnect</span>
              </div>
            </div>

            {/* Header com Relógio em Tempo Real */}
            <HeaderClock />
            
            {/* Main content */}
            <main className="flex-1 overflow-y-auto">
              {children}
            </main>
          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
