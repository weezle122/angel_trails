
'use client'

import { createClient } from '@/lib/supabase'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Login() {
    const supabase = createClient()
    const router = useRouter()

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'SIGNED_IN' && session) {
                router.push('/')
                router.refresh()
            }
        })

        return () => subscription.unsubscribe()
    }, [supabase, router])

    return (
        <div
            className="flex min-h-screen flex-col items-center justify-center p-8 bg-cover bg-center bg-no-repeat relative"
            style={{ backgroundImage: 'url("/login-bg.jpg")' }}
        >
            {/* Dark Overlay for readability */}
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm z-0"></div>

            <div className="bg-slate-800/90 backdrop-blur p-8 rounded-lg shadow-2xl w-full max-w-md border border-slate-700 relative z-10">
                <h2 className="text-2xl font-bold text-blue-500 mb-6 text-center tracking-wider">LOGIN TO ANGEL TRAILS</h2>
                <form onSubmit={(e) => {
                    e.preventDefault()
                    const email = (e.currentTarget.email as HTMLInputElement).value
                    const password = (e.currentTarget.password as HTMLInputElement).value
                    supabase.auth.signInWithPassword({ email, password }).then(({ error }) => {
                        if (error) alert(error.message)
                        else {
                            router.push('/')
                            router.refresh()
                        }
                    })
                }} className="flex flex-col gap-4">
                    <div>
                        <label className="block text-slate-400 text-sm mb-1">Email</label>
                        <input name="email" type="email" required className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-white" placeholder="you@example.com" />
                    </div>
                    <div>
                        <label className="block text-slate-400 text-sm mb-1">Password</label>
                        <input name="password" type="password" required className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-white" placeholder="••••••••" />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded transition-colors">
                        Sign In
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            const email = (document.querySelector('input[name="email"]') as HTMLInputElement)?.value
                            if (!email) {
                                alert('Please enter your email address first.')
                                return
                            }
                            supabase.auth.resetPasswordForEmail(email, {
                                redirectTo: `${window.location.origin}/auth/callback?next=/account/update-password`,
                            }).then(({ error }) => {
                                if (error) alert(error.message)
                                else alert('Password reset email sent! Check your inbox.')
                            })
                        }}
                        className="text-slate-400 text-sm hover:text-white transition-colors"
                    >
                        Forgot your password?
                    </button>
                </form>
            </div>
        </div>
    )
}
