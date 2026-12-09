import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button, Input } from '@/components/ui/primitives'
import { LogoMark, Wordmark } from '@/components/ui/Brand'
import { api } from '@/lib/api'
import { signedIn, useAppDispatch, useAppSelector } from '@/store'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
})

const registerSchema = loginSchema
  .extend({
    name: z.string().min(2, 'Enter your name'),
    password: z.string().min(8, 'At least 8 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

type Values = { email: string; password: string; name?: string; confirm?: string }

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const user = useAppSelector((s) => s.auth.user)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const {
    register, handleSubmit, formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(isRegister ? registerSchema : loginSchema) as never })

  const [error, setError] = useState<string | null>(null)

  if (user) return <Navigate to="/" replace />

  const onSubmit = async (v: Values) => {
    setError(null)
    try {
      const u = isRegister
        ? await api.register(v.email, v.name ?? '', v.password)
        : await api.login(v.email, v.password)
      dispatch(signedIn({ id: u.id, email: u.email, name: u.name }))
      navigate('/')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
    }
  }

  const field = (name: keyof Values, label: string, type = 'text', auto?: string) => (
    <label className="block space-y-1 text-xs text-muted">
      {label}
      <Input type={type} autoComplete={auto} aria-invalid={!!errors[name]} {...register(name)} />
      {errors[name] && <span className="text-down">{errors[name]?.message as string}</span>}
    </label>
  )

  return (
    <div className="grid min-h-full place-items-center bg-bg p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <span className="mx-auto block w-fit"><LogoMark size={44} /></span>
          <h1 className="mt-3 text-2xl"><Wordmark /></h1>
          <p className="text-sm text-fg-2">Intelligence Beyond Trading.</p>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-md border border-line bg-card p-6 shadow-[var(--shadow-card)]" noValidate>
          <h2 className="font-semibold">{isRegister ? 'Create your account' : 'Sign in'}</h2>
          {isRegister && field('name', 'Full name', 'text', 'name')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Password', 'password', isRegister ? 'new-password' : 'current-password')}
          {isRegister && field('confirm', 'Confirm password', 'password', 'new-password')}
          <Button type="submit" className="w-full" disabled={isSubmitting}>{isRegister ? 'Create account' : 'Sign in'}</Button>
          {error && <p role="alert" className="rounded border border-down/30 bg-down/10 p-2 text-xs text-down">{error}</p>}
        </form>
        <p className="text-center text-sm text-muted">
          {isRegister ? 'Already have an account? ' : 'New here? '}
          <Link to={isRegister ? '/login' : '/register'} className="text-accent hover:underline">
            {isRegister ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </div>
  )
}
