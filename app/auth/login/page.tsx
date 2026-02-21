
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Mail, Lock, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      console.log('Tentando fazer login com:', email.trim())
      
      const result = await signIn('credentials', {
        email: email.trim(),
        password: password,
        redirect: false,
      })

      console.log('Login result:', result)

      if (result?.error) {
        console.error('Login error:', result.error)
        setError('Email ou senha incorretos')
        setIsLoading(false)
      } else if (result?.ok) {
        console.log('Login successful!')
        // Redirecionar usando window.location para forçar recarga da página
        window.location.href = '/dashboard'
      } else {
        console.error('Unexpected result:', result)
        setError('Erro inesperado. Tente novamente.')
        setIsLoading(false)
      }
    } catch (error) {
      console.error('Login exception:', error)
      setError('Erro ao fazer login. Tente novamente.')
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-orange-50 px-4">
      <Card className="w-full max-w-md shadow-xl border-t-4 border-t-[#001A72]">
        <CardHeader className="text-center space-y-6 pb-8">
          <div className="mx-auto w-full max-w-[320px]">
            <div className="relative w-full" style={{ aspectRatio: '1536/1024' }}>
              <Image
                src="/logo.png"
                alt="CasaConnect"
                fill
                className="object-contain"
                priority
                unoptimized
              />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl text-[#001A72]">Bem-vindo de volta</CardTitle>
            <CardDescription className="text-gray-600">
              Acesse sua conta do CasaConnect
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[#001A72]">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="email"
                  type="email"
                  placeholder="seu.email@empresa.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 border-gray-300 focus:border-[#001A72] focus:ring-[#001A72]"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[#001A72]">Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 border-gray-300 focus:border-[#001A72] focus:ring-[#001A72]"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-to-r from-[#001A72] to-[#0039CC] hover:from-[#001560] hover:to-[#002AA0] text-white font-medium"
              disabled={isLoading}
            >
              {isLoading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
