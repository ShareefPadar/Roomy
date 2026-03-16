/* eslint-disable react-hooks/set-state-in-effect */
'use client'

import { useState, useEffect } from 'react'
import { AdminDashboard } from '@/components/AdminDashboard'
import { MemberDashboard } from '@/components/MemberDashboard'
import { MOCK_PROFILES } from '@/lib/mockData'
import { Users, Info } from 'lucide-react'

export type User = {
  id: string;
  name: string;
  role: 'admin' | 'member';
  base_rent: number;
} | null;

export default function AppEntry() {
  const [user, setUser] = useState<User>(null)
  const [isClient, setIsClient] = useState(false)
  
  // on init check localStorage for session
  useEffect(() => {
    setIsClient(true)
    const session = localStorage.getItem('bedspace_session')
    if (session) {
       try {
          setUser(JSON.parse(session))
       } catch (e) {
          console.error("Invalid session", e)
          setUser(MOCK_PROFILES[5] as any) // Default to Cooper (Admin)
       }
    } else {
       setUser(MOCK_PROFILES[5] as any) // Default to Cooper (Admin)
    }
  }, [])
  
  if (!isClient) {
     return <div className="min-h-screen bg-slate-50 flex items-center justify-center">Loading...</div>
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Animated Background Decorations */}
        <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-multiply opacity-50">
          <div className="absolute w-[80vw] h-[80vw] max-w-[800px] max-h-[800px] bg-gradient-to-tr from-indigo-200 via-sky-200 to-emerald-200 rounded-full blur-[120px] animate-[spin_20s_linear_infinite]" />
          <div className="absolute w-[70vw] h-[70vw] max-w-[600px] max-h-[600px] bg-gradient-to-bl from-purple-200 via-slate-200 to-indigo-200 rounded-full blur-[100px] animate-[spin-reverse_25s_linear_infinite] mix-blend-overlay" />
        </div>

        {/* Portfolio Info Badge */}
        <div className="z-20 mb-8 flex items-center gap-2 bg-slate-900/5 backdrop-blur-md border border-slate-900/10 px-4 py-2 rounded-full animate-in slide-in-from-top-4 duration-700">
          <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Portfolio Preview Mode</span>
          <Info className="w-3.5 h-3.5 text-slate-400" />
        </div>

        <div className="w-full max-w-lg bg-white/70 backdrop-blur-2xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] p-8 sm:p-12 rounded-[3.5rem] border border-white z-10 relative">
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-slate-900 rounded-3xl mx-auto flex items-center justify-center mb-6 shadow-xl shadow-slate-900/20">
              <Users className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">Switch Profile</h1>
            <p className="text-sm text-slate-500 font-medium mt-3 max-w-[280px] mx-auto">Select a pre-configured profile to explore the <span className="text-indigo-600 font-bold">Roomy</span> management features.</p>
          </div>
          
          <div className="grid grid-cols-2 gap-4 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar p-1">
            {MOCK_PROFILES.map((p, index) => (
              <button
                key={p.id}
                onClick={() => {
                  const userData = p as any;
                  setUser(userData);
                  localStorage.setItem('bedspace_session', JSON.stringify(userData));
                }}
                className="group relative p-5 bg-white/40 hover:bg-white border border-slate-100 hover:border-indigo-200 rounded-[2rem] transition-all duration-300 flex flex-col items-center gap-3 shadow-sm hover:shadow-xl hover:-translate-y-1.5 overflow-hidden"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Hover decorative element */}
                <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-50 rounded-full blur-2xl -mr-10 -mt-10 opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center font-bold text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300 shadow-inner group-hover:shadow-indigo-500/20 relative z-10">
                  {p.name.charAt(0)}
                </div>
                <div className="text-center relative z-10">
                  <span className="block text-base font-bold text-slate-800 group-hover:text-slate-900 transition-colors">{p.name}</span>
                  <span className={p.role === 'admin' ? "text-[8px] uppercase tracking-widest text-indigo-500 font-black" : "text-[8px] uppercase tracking-widest text-slate-400 font-black"}>
                    {p.role}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-slate-100/50 text-center">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Local Data Only • No Cloud Connection Required</p>
          </div>
        </div>

        {/* Brand footer */}
        <div className="mt-8 text-slate-400 font-bold text-[10px] uppercase tracking-[0.3em] opacity-30">
          Roomy Bedspace OS
        </div>
      </div>
    );
  }

  // If user is admin
  if (user.role === 'admin') {
    return <AdminDashboard user={user} onLogout={() => setUser(null)} />
  }

  // If user is member
  return <MemberDashboard user={user} onLogout={() => setUser(null)} />
}
