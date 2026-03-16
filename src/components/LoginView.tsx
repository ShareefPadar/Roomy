/* eslint-disable @typescript-eslint/no-explicit-any */
 
 
 
'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Loader2, Lock, User as UserIcon } from 'lucide-react'
import { User } from '@/app/page'

interface LoginViewProps {
  onLogin: (user: NonNullable<User>) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [profiles, setProfiles] = useState<any[]>([])
  const [selectedName, setSelectedName] = useState("")
  const [pin, setPin] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function fetchProfiles() {
      const { data, error } = await supabase.from('profiles').select('name, is_active').order('name');
      if (data) {
        setProfiles(data.filter((d: any) => d.is_active !== false))
      } else {
        console.error("Failed to load profiles:", error)
      }
      setLoading(false)
    }
    fetchProfiles()
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("")
    if (!selectedName || pin.length !== 4) {
      setError("Please select a name and enter a 4-digit PIN.")
      return;
    }
    setLoading(true)
    
    // Authenticate against supabase: check name and pin
    const { data, error: sbError } = await supabase
      .from('profiles')
      .select('*')
      .eq('name', selectedName)
      .eq('pin', pin)
      .single();

    if (sbError || !data) {
      setError("Incorrect PIN.")
      setLoading(false)
      return;
    }

    onLogin({
      id: data.id,
      name: data.name,
      role: data.role,
      base_rent: data.base_rent
    })
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      {/* Background decorations */}
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-multiply opacity-50">
        <div className="absolute w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] bg-gradient-to-tr from-indigo-200 via-sky-200 to-emerald-200 rounded-full blur-[100px] animate-[spin_15s_linear_infinite]" />
        <div className="absolute w-[60vw] h-[60vw] max-w-[400px] max-h-[400px] bg-gradient-to-bl from-purple-200 via-slate-200 to-indigo-200 rounded-full blur-[80px] animate-[spin-reverse_20s_linear_infinite] mix-blend-overlay" />
      </div>

      <div className="w-full max-w-sm bg-white/80 backdrop-blur-xl shadow-2xl shadow-indigo-500/10 p-8 rounded-[2rem] border border-white z-10 relative">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-xl shadow-slate-900/20 border border-slate-700">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight leading-none">Roomy</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2 bg-white/50 inline-block px-3 py-1 rounded-full border border-slate-100 shadow-sm">Bedspace OS</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest pl-1 text-slate-500">Select Name</label>
            <div className="relative">
              <select
                className="w-full p-4 pl-12 border border-slate-200 rounded-2xl shadow-sm bg-white/60 text-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-400/20 font-semibold transition-all text-lg appearance-none"
                value={selectedName}
                onChange={(e) => { setSelectedName(e.target.value); setError(""); }}
                disabled={loading}
              >
                <option value="" disabled>Who are you?</option>
                {profiles.map((p, i) => (
                  <option key={i} value={p.name}>{p.name}</option>
                ))}
              </select>
              <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-widest pl-1 text-slate-500">4-Digit PIN</label>
            <div className="relative">
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                pattern="[0-9]*"
                className="w-full p-4 pl-12 border border-slate-200 rounded-2xl shadow-sm bg-white/60 text-slate-800 focus:outline-none focus:ring-4 focus:ring-indigo-400/20 font-semibold transition-all text-2xl tracking-[0.5em] font-mono"
                value={pin}
                onChange={(e) => { setPin(e.target.value); setError(""); }}
                disabled={loading}
                placeholder="****"
              />
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-semibold border border-red-100 flex items-center justify-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-4 bg-slate-900 text-white font-bold rounded-2xl shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-all flex justify-center items-center disabled:opacity-70 disabled:cursor-not-allowed uppercase tracking-widest text-sm"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Access Dashboard"}
          </button>
        </form>
      </div>
    </div>
  )
}
