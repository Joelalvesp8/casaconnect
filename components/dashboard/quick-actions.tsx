
'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, BarChart3 } from 'lucide-react'

export function QuickActions() {
  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100">
        <CardTitle className="text-[#001A72]">Ações Rápidas</CardTitle>
      </CardHeader>
      <CardContent className="pt-6 space-y-3">
        <Link href="/campaigns/new" className="block">
          <Button 
            className="w-full justify-start gap-3 h-14 bg-gradient-to-r from-[#001A72] to-[#0039CC] hover:from-[#002199] hover:to-[#0046E5] shadow-lg shadow-blue-500/20 text-base"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Plus className="h-5 w-5" />
            </div>
            <div className="text-left">
              <div className="font-semibold">Nova Campanha</div>
              <div className="text-xs text-white/80">Criar uma nova campanha de envio</div>
            </div>
          </Button>
        </Link>
        
        <Link href="/reports" className="block">
          <Button 
            variant="outline"
            className="w-full justify-start gap-3 h-14 border-2 border-[#E87722]/20 hover:border-[#E87722] hover:bg-[#E87722]/5 text-base group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#E87722] to-[#FF9944] flex items-center justify-center">
              <BarChart3 className="h-5 w-5 text-white" />
            </div>
            <div className="text-left">
              <div className="font-semibold text-gray-900 group-hover:text-[#E87722]">Ver Relatórios</div>
              <div className="text-xs text-gray-600">Acessar relatórios detalhados</div>
            </div>
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}
