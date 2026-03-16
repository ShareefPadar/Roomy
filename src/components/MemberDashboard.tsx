/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
 
'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { LogOut, Receipt, Check, Banknote, Send, Clock, XCircle, Users, Activity } from 'lucide-react'
import { User } from '@/app/page'
import { LaundryBooking } from './LaundryBooking'
import { cn } from '@/lib/utils'

interface MemberDashboardProps {
  user: NonNullable<User>;
  onLogout: () => void;
}

export function MemberDashboard({ user, onLogout }: MemberDashboardProps) {
  const [activeTab, setActiveTab] = useState<'financials' | 'laundry' | 'transparency'>('financials')
  const [profiles, setProfiles] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [rentPayments, setRentPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [config, setConfig] = useState<any>({
    yearly_concession_amount: 350
  })

  const currentMonthNum = new Date().getMonth() + 1;
  const currentYearNum = new Date().getFullYear();

  const fetchData = async () => {
    setLoading(true)
    const [profRes, expRes, rentRes, configRes] = await Promise.all([
      supabase.from('profiles').select('*').order('name'),
      supabase.from('expenses').select('*').order('created_at', { ascending: false }),
      supabase.from('rent_payments').select('*').eq('month', currentMonthNum).eq('year', currentYearNum),
      supabase.from('system_config').select('*')
    ])
    if (profRes.data) setProfiles(profRes.data)
    if (expRes.data) setExpenses(expRes.data)
    if (rentRes.data) setRentPayments(rentRes.data)
    if (configRes.data) {
      const cfgObj: any = {}
      configRes.data.forEach((item: any) => {
        cfgObj[item.id] = item.value_num
      })
      setConfig((prev: any) => ({ ...prev, ...cfgObj }))
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Derived Personal
  const myExpenses = expenses.filter(e => e.created_by === user.name && e.type === 'individual')
  const myRentStatus = rentPayments.find(rp => rp.member_name === user.name)

  // Derived Group
  const totalExpected = profiles.filter(p => p.is_active !== false).reduce((acc, p) => acc + Number(p.base_rent), 0)
  const totalCollected = rentPayments.filter(rp => rp.is_paid).reduce((acc, rp) => {
    const profile = profiles.find(p => p.name === rp.member_name)
    if (!profile) return acc;
    const memberExpenses = expenses.filter(e => e.created_by === profile.name && e.status === 'approved' && e.type === 'individual' && new Date(e.created_at).getMonth() + 1 === currentMonthNum);
    const totalDeductions = memberExpenses.reduce((sum, e) => sum + Number(e.amount), 0)
    return acc + (Number(profile.base_rent) - totalDeductions);
  }, 0)
  const roomFundTotal = expenses.filter(e => e.type === 'room_fund' && e.status === 'approved' && new Date(e.created_at).getMonth() + 1 === currentMonthNum).reduce((acc, e) => acc + Number(e.amount), 0)
  const netCashOnHand = totalCollected - roomFundTotal;

  // Calculate deductions
  const deductions = myExpenses
    .filter(e => e.status === 'approved' && new Date(e.created_at).getMonth() + 1 === currentMonthNum)
    .reduce((sum, e) => sum + Number(e.amount), 0)
    
  const balanceDue = Math.max(0, Number(user.base_rent) - deductions)
  const isPaid = myRentStatus?.is_paid || false

  return (
    <div className="relative min-h-screen bg-slate-50 flex flex-col font-sans pb-20 overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-multiply opacity-50">
        <div className="absolute w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] bg-gradient-to-tr from-indigo-200 via-sky-200 to-emerald-200 rounded-full blur-[100px] animate-[spin_15s_linear_infinite]" />
        <div className="absolute w-[60vw] h-[60vw] max-w-[400px] max-h-[400px] bg-gradient-to-bl from-purple-200 via-slate-200 to-indigo-200 rounded-full blur-[80px] animate-[spin-reverse_20s_linear_infinite] mix-blend-overlay" />
      </div>

      {/* Header */}
      <div className="w-full bg-white/80 backdrop-blur-2xl shadow-lg shadow-indigo-500/5 p-4 sticky top-0 z-50 border-b border-white/50">
        <div className="max-w-md mx-auto flex justify-between items-center relative z-10">
          <div className="flex gap-4 items-center">
            <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center font-bold text-xl text-indigo-600 shadow-sm border border-indigo-100">
              {user.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight leading-none">{user.name}</h1>
              <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded-full inline-flex mt-1 border border-indigo-100">Roommate</p>
            </div>
          </div>
          <button 
            onClick={onLogout} 
            className="group flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 rounded-xl transition-all shrink-0 shadow-sm border border-slate-100"
            title="Switch User Profile"
          >
            <Users className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 group-hover:text-indigo-600 hidden sm:inline">Switch Profile</span>
          </button>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto p-4 mt-2 relative z-10">
        {/* Navigation Tabs */}
        <div className="flex bg-white/80 backdrop-blur-md rounded-2xl p-2 shadow-sm border border-white/60 mb-6 sticky top-24 z-40 gap-2">
          <button
            onClick={() => setActiveTab('financials')}
            className={cn(
              "flex-1 flex justify-center items-center gap-1 sm:gap-2 py-2.5 sm:py-3 px-1 rounded-xl font-bold text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all whitespace-nowrap",
              activeTab === 'financials' 
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <Banknote className="w-4 h-4" /> My Rent
          </button>
          <button
            onClick={() => setActiveTab('transparency')}
            className={cn(
              "flex-1 flex justify-center items-center gap-1 sm:gap-2 py-2.5 sm:py-3 px-1 rounded-xl font-bold text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all whitespace-nowrap",
              activeTab === 'transparency' 
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                : "text-slate-500 hover:bg-slate-50"
            )}
          >
            <Activity className="w-4 h-4" /> Group Log
          </button>
          <button
            onClick={() => setActiveTab('laundry')}
            className={cn(
              "flex-1 flex justify-center items-center gap-1 sm:gap-2 py-2.5 sm:py-3 px-1 rounded-xl font-bold text-[10px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all whitespace-nowrap",
              activeTab === 'laundry' 
                ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                : "text-slate-500 hover:bg-slate-50"
            )}
          >
             {/* Note: the lucide-react doesn't have a specific WashingMachine icon in standard pack usually, use generic or check if it exists in lucide-react */}
             <div className="w-4 h-4 border-2 border-current rounded-md flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-current rounded-full" />
             </div>
             Washing
          </button>
        </div>

        {/* View Content */}
        {loading ? (
          <div className="flex justify-center p-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div></div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {activeTab === 'financials' && (
              <div className="space-y-6">
                
                {/* Rent Status Card */}
                <div className={cn(
                  "rounded-[2rem] p-6 shadow-xl border overflow-hidden relative",
                  isPaid ? "bg-emerald-500 border-emerald-400 text-white shadow-emerald-500/20" : "bg-white border-slate-100 text-slate-800"
                )}>
                  {/* Background decoration */}
                  {isPaid && <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16"></div>}
                  
                  <div className="flex justify-between items-start relative z-10">
                    <div>
                      <span className={cn("text-[10px] font-bold uppercase tracking-widest", isPaid ? "text-emerald-100" : "text-slate-400")}>
                        {new Date().toLocaleString('default', { month: 'long' })} {currentYearNum} Status
                      </span>
                      <h2 className="text-3xl font-bold font-mono tracking-tighter mt-1">AED {balanceDue.toFixed(2)}</h2>
                    </div>
                    {isPaid ? (
                      <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm border border-white/20"><Check className="w-6 h-6 text-white stroke-[3px]" /></div>
                    ) : (
                      <div className="bg-amber-100 p-3 rounded-2xl border border-amber-200"><Receipt className="w-6 h-6 text-amber-600" /></div>
                    )}
                  </div>
                  
                  {!isPaid && (
                    <div className="mt-6 pt-4 border-t border-slate-100/50 flex flex-col gap-2">
                      <div className="flex justify-between text-sm font-semibold text-slate-500">
                        <span>Base Rent</span>
                        <span className="font-mono text-slate-700">AED {Number(user.base_rent).toFixed(2)}</span>
                      </div>
                      {deductions > 0 && (
                        <div className="flex justify-between text-sm font-semibold text-emerald-600 bg-emerald-50 px-3 py-1 -mx-3 rounded-lg border border-emerald-100">
                          <span>Applied Deductions</span>
                          <span className="font-mono">- AED {deductions.toFixed(2)}</span>
                        </div>
                      )}
                      
                    </div>
                  )}

                  <div className="mt-6">
                    <button 
                      className={cn(
                        "w-full py-4 rounded-xl font-bold text-xs uppercase tracking-widest transition-all flex justify-center items-center gap-2", 
                        isPaid ? "bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm border border-white/20" : "bg-slate-900 text-white hover:bg-slate-800 shadow-md"
                      )}
                    >
                      <Send className="w-4 h-4" /> Send Rent Reminder to Group
                    </button>
                    {!isPaid && <p className="text-[10px] font-bold text-slate-400 text-center uppercase tracking-widest mt-3">Admin marks rent as paid.</p>}
                  </div>
                </div>

                {/* Submit Expense */}
                <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-6 pt-8">
                  <div className="mb-6 border-b border-slate-100 pb-4">
                    <h3 className="text-xl font-bold text-slate-800 tracking-tight">Log an Expense</h3>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Request deduction from rent</p>
                  </div>
                  <MemberExpenseForm user={user} onSuccess={fetchData} />
                </div>

                {/* My Expenses History */}
                <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-6">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">Expense History</h3>
                  <div className="space-y-3">
                    {myExpenses.length === 0 ? (
                      <p className="text-xs text-slate-400 font-semibold italic text-center py-4 bg-slate-50 rounded-xl">No expenses logged yet.</p>
                    ) : (
                      myExpenses.map(exp => (
                        <div key={exp.id} className="flex flex-col p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                          <div className="flex justify-between items-start">
                             <span className="font-bold text-slate-800 flex-1">{exp.description}</span>
                             <span className="font-mono font-bold text-slate-900 border border-slate-200 px-2 py-0.5 rounded-md bg-white ml-2 shrink-0">AED {Number(exp.amount).toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100">
                             <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{new Date(exp.created_at).toLocaleDateString()}</span>
                             <div className="flex items-center gap-1.5">
                               {exp.status === 'pending' && <span className="bg-amber-100 text-amber-700 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"><Clock className="w-3 h-3"/> Pending</span>}
                               {exp.status === 'approved' && <span className="bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"><Check className="w-3 h-3"/> Approved</span>}
                               {exp.status === 'rejected' && <span className="bg-red-100 text-red-700 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"><XCircle className="w-3 h-3"/> Rejected</span>}
                             </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* NEW TAB: TRANSPARENCY */}
            {activeTab === 'transparency' && (
              <div className="space-y-6">
                 {/* Group Summary */}
                 <div className="bg-slate-900 border border-slate-800 text-white p-6 rounded-[2rem] shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl -mr-20 -mt-20"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -ml-16 -mb-16"></div>
                    <h2 className="text-xl font-bold tracking-tight mb-6">Group Financials</h2>
                    <div className="grid grid-cols-2 gap-4 relative z-10">
                       <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/10 shadow-inner">
                          <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Total Expected (Monthly)</span>
                          <div className="text-2xl font-bold mt-1 tabular-nums">AED {totalExpected.toFixed(2)}</div>
                          <div className="text-[8px] text-slate-500 font-bold uppercase tracking-tight mt-1">Sum of Rent Due</div>
                       </div>
                       <div className="bg-emerald-500/20 backdrop-blur-sm rounded-2xl p-4 border border-emerald-400/30 shadow-inner">
                          <span className="text-[10px] uppercase tracking-widest text-emerald-300 font-bold">Cash On Hand (After Room Fund)</span>
                          <div className="text-2xl font-bold mt-1 text-emerald-400 tabular-nums">AED {netCashOnHand.toFixed(2)}</div>
                       </div>
                    </div>
                 </div>

                 {/* Group Rent Ledger (Mobile View) */}
                 <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white overflow-hidden">
                    <div className="p-6 border-b border-slate-100 bg-white/40 z-30">
                       <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">Group Rent Status <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-widest">{new Date().toLocaleString('default', { month: 'long' })}</span></h3>
                    </div>
                    <div className="flex flex-col divide-y divide-slate-100 bg-slate-50/30 max-h-[400px] overflow-y-auto">
                      {profiles.filter(p => p.role === 'member' && p.is_active !== false).map(p => {
                        const rp = rentPayments.find(r => r.member_name === p.name);
                        const isPaid = rp?.is_paid || false;
                        const memberExpenses = expenses.filter(e => e.created_by === p.name && e.status === 'approved' && e.type === 'individual' && new Date(e.created_at).getMonth() + 1 === currentMonthNum);
                        const userDeductions = memberExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
                        const balanceDue = Number(p.base_rent) - userDeductions;
                        return (
                          <div key={p.id} className="p-4 flex items-center justify-between">
                            <div className="flex flex-col">
                               <span className="font-bold text-slate-800 text-sm">{p.name}</span>
                               <span className="text-[10px] font-semibold text-slate-500 tracking-widest uppercase mt-0.5">Due: AED {balanceDue.toFixed(2)}</span>
                               {userDeductions > 0 && <span className="text-[10px] uppercase tracking-widest text-amber-500 font-bold">Deducted: AED {userDeductions.toFixed(2)}</span>}
                            </div>
                            {isPaid ? (
                              <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase px-3 py-1 rounded-full tracking-wider">Paid</span>
                            ) : (
                              <span className="bg-amber-100 text-amber-700 text-[10px] font-bold uppercase px-3 py-1 rounded-full tracking-wider">Unpaid</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                 </div>

                 {/* All Expense History */}
                 <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-6">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest mb-4">All Expenses</h3>
                     <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                      {expenses.length === 0 ? (
                        <p className="text-xs text-slate-400 font-semibold italic text-center py-8 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">No transactions recorded yet.</p>
                      ) : (
                        expenses.map(exp => {
                          const isRoomFund = exp.type === 'room_fund';
                          return (
                            <div key={exp.id} className={cn(
                              "flex flex-col p-4 rounded-2xl border transition-all",
                              isRoomFund 
                                ? "bg-indigo-50/50 border-indigo-100 shadow-sm" 
                                : "bg-white border-slate-100 shadow-sm"
                            )}>
                              <div className="flex justify-between items-start mb-2">
                                <span className="font-bold text-slate-800 text-sm flex-1 leading-tight">{exp.description}</span>
                                <span className={cn(
                                  "font-mono font-bold border px-2 py-0.5 rounded-lg text-xs ml-2 shrink-0",
                                  isRoomFund ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-900 border-slate-200"
                                )}>
                                  AED {Number(exp.amount).toFixed(2)}
                                </span>
                              </div>
                              
                              <div className="flex items-center gap-2 mb-3">
                                {isRoomFund ? (
                                  <span className="bg-indigo-100 text-indigo-700 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border border-indigo-200">Room Fund</span>
                                ) : (
                                  <span className="bg-slate-100 text-slate-600 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border border-slate-200">Personal Log</span>
                                )}
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Added by {exp.created_by}</span>
                              </div>

                              <div className="flex justify-between items-center pt-3 border-t border-slate-100/50">
                                 <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{new Date(exp.created_at).toLocaleDateString()}</span>
                                 <div className="flex items-center gap-1.5">
                                   {exp.status === 'pending' && <span className="text-amber-500 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">● Pending</span>}
                                   {exp.status === 'approved' && <span className="text-emerald-500 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">● Approved</span>}
                                   {exp.status === 'rejected' && <span className="text-red-500 text-[9px] font-black uppercase tracking-widest flex items-center gap-1">● Rejected</span>}
                                 </div>
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>
                 </div>
              </div>
            )}
            
            {activeTab === 'laundry' && (
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-2 overflow-hidden relative">
                 {/* Reuse Roomy UI but scoped within this tab */}
                 <LaundryBooking currentUser={user} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function MemberExpenseForm({ user, onSuccess }: { user: NonNullable<User>, onSuccess: () => void }) {
  const [amount, setAmount] = useState('')
  const [desc, setDesc] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !desc) return;
    setLoading(true);
    await supabase.from('expenses').insert([{
      created_by: user.name,
      amount: parseFloat(amount),
      description: desc,
      type: 'individual',
      status: 'pending' 
    }]);
    setAmount(''); setDesc('');
    onSuccess();
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Amount Paid (AED)</label>
        <input 
          type="number" 
          value={amount} 
          onChange={e => setAmount(e.target.value)}
          className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-mono text-xl font-bold placeholder:text-slate-300"
          placeholder="50.00"
          step="0.01"
          required
        />
      </div>
      <div>
        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">What did you buy?</label>
        <input 
          type="text" 
          value={desc} 
          onChange={e => setDesc(e.target.value)}
          className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-semibold placeholder:text-slate-300"
          placeholder="e.g. Drinking Water, Gas..."
          required
        />
      </div>
      <button type="submit" disabled={loading} className="w-full py-4 mt-2 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20 disabled:opacity-50 flex justify-center items-center gap-2">
        {loading ? "Submitting..." : <><Check className="w-4 h-4"/> Submit for Approval</>}
      </button>
    </form>
  )
}
