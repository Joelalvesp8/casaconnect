
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend, Tooltip } from 'recharts'

interface ChartData {
  date: string
  email: number
  whatsapp: number
  total: number
}

export function CampaignChart() {
  const [data, setData] = useState<ChartData[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/api/reports/daily-stats')
        if (response.ok) {
          const result = await response.json()
          setData(result)
        } else {
          setData([])
        }
      } catch (error) {
        console.error('Erro ao carregar dados do gráfico:', error)
        setData([])
      } finally {
        setIsLoading(false)
      }
    }
    
    loadData()
  }, [])

  if (isLoading) {
    return (
      <Card className="h-[450px] border-0 shadow-lg">
        <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100">
          <CardTitle className="text-[#001A72]">Campanhas por Dia</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-80 pt-6">
          <div className="animate-pulse bg-gradient-to-r from-gray-200 to-gray-300 h-full w-full rounded-xl"></div>
        </CardContent>
      </Card>
    )
  }

  if (data.length === 0) {
    return (
      <Card className="h-[450px] border-0 shadow-lg">
        <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100">
          <CardTitle className="text-[#001A72]">Campanhas por Dia</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-80">
          <div className="text-center text-muted-foreground">
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#001A72]/10 to-[#E87722]/10 flex items-center justify-center">
              <p className="text-4xl">📊</p>
            </div>
            <p className="text-lg font-medium text-gray-700">Nenhuma campanha executada</p>
            <p className="text-sm text-gray-500 mt-1">Crie sua primeira campanha para ver as estatísticas</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-[450px] border-0 shadow-lg overflow-hidden">
      <CardHeader className="border-b bg-gradient-to-r from-[#001A72]/5 to-[#E87722]/5">
        <CardTitle className="text-[#001A72] flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#001A72] to-[#E87722] flex items-center justify-center">
            <span className="text-white text-sm">📈</span>
          </div>
          Campanhas por Dia
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
            <defs>
              <linearGradient id="colorEmail" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#001A72" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#001A72" stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="colorWhatsApp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#E87722" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#E87722" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis 
              dataKey="date" 
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              dy={10}
            />
            <YAxis 
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748b' }}
              axisLine={{ stroke: '#e2e8f0' }}
              dx={-10}
            />
            <Tooltip 
              contentStyle={{
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                fontSize: '13px',
                padding: '12px'
              }}
              labelStyle={{
                fontWeight: 600,
                color: '#001A72',
                marginBottom: '8px'
              }}
            />
            <Legend 
              wrapperStyle={{ 
                fontSize: '13px',
                paddingTop: '20px',
                fontWeight: 500
              }}
              iconType="circle"
            />
            <Line 
              type="monotone" 
              dataKey="email" 
              stroke="#001A72" 
              name="Email"
              strokeWidth={3}
              dot={{ fill: '#001A72', strokeWidth: 2, r: 5, stroke: '#fff' }}
              activeDot={{ r: 7, stroke: '#001A72', strokeWidth: 2 }}
              fillOpacity={1}
              fill="url(#colorEmail)"
            />
            <Line 
              type="monotone" 
              dataKey="whatsapp" 
              stroke="#E87722" 
              name="WhatsApp"
              strokeWidth={3}
              dot={{ fill: '#E87722', strokeWidth: 2, r: 5, stroke: '#fff' }}
              activeDot={{ r: 7, stroke: '#E87722', strokeWidth: 2 }}
              fillOpacity={1}
              fill="url(#colorWhatsApp)"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
