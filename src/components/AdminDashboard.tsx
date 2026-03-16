/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Check, X, LogOut, Wallet, Users, Settings, Plus, Banknote, ListOrdered, Calendar, Edit2 } from 'lucide-react'
import { User } from '@/app/page'
import { cn } from '@/lib/utils' // Need to ensure utils/cn exists or use standard classnames
import { LaundryBooking } from './LaundryBooking'

interface AdminDashboardProps {
  user: NonNullable<User>;
  onLogout: () => void;
}

export function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'ledger' | 'approvals' | 'members' | 'room_fund' | 'settings' | 'laundry'>('ledger')
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false)
  const [editingMember, setEditingMember] = useState<any>(null)
  
  // Master Config State
  const [config, setConfig] = useState<any>({
    default_rent: 550
  })
  
  // Data State
  const [profiles, setProfiles] = useState<any[]>([])
  const [expenses, setExpenses] = useState<any[]>([])
  const [rentPayments, setRentPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch all data
  const fetchData = async () => {
    setLoading(true)
    const [profRes, expRes, rentRes, configRes] = await Promise.all([
      supabase.from('profiles').select('*').order('name'),
      supabase.from('expenses').select('*').order('created_at', { ascending: false }),
      supabase.from('rent_payments').select('*').eq('month', new Date().getMonth() + 1).eq('year', new Date().getFullYear()),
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
      setConfig(cfgObj)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Derived state
  const currentMonthNum = new Date().getMonth() + 1;
  const currentYearNum = new Date().getFullYear();

  // Calculate total expected rent using temporary concessions if present, otherwise base rent
  const totalExpected = profiles.filter(p => p.is_active !== false).reduce((acc, p) => {
    // If there is an approved 'rent_concession' expense for this member this month, we could use that,
    // but the most direct way is to check the 'temp_rent' or simply allow admin to override the base_rent easily.
    // For now, we use the base_rent as the 'normal' and just let admin edit it.
    return acc + Number(p.base_rent)
  }, 0)
  
  const totalCollected = rentPayments.filter(rp => rp.is_paid).reduce((acc, rp) => {
    const profile = profiles.find(p => p.name === rp.member_name)
    if (!profile) return acc;
    // Current rent is the base_rent for this profile
    const currentRent = Number(profile.base_rent)
    const memberExpenses = expenses.filter(e => e.created_by === profile.name && e.status === 'approved' && e.type === 'individual' && new Date(e.created_at).getMonth() + 1 === currentMonthNum);
    const totalDeductions = memberExpenses.reduce((sum, e) => sum + Number(e.amount), 0)
    return acc + (currentRent - totalDeductions);
  }, 0)
  
  const roomFundTotal = expenses.filter(e => e.type === 'room_fund' && e.status === 'approved' && new Date(e.created_at).getMonth() + 1 === currentMonthNum).reduce((acc, e) => acc + Number(e.amount), 0)
  
  const netCashOnHand = totalCollected - roomFundTotal;

  const pendingApprovals = expenses.filter(e => e.status === 'pending');

  // Actions
  const approveExpense = async (id: string) => {
    await supabase.from('expenses').update({ status: 'approved' }).eq('id', id)
    fetchData()
    // Trigger Server side function or API route here for WhatsApp if implemented
  }

  const rejectExpense = async (id: string) => {
    await supabase.from('expenses').update({ status: 'rejected' }).eq('id', id)
    fetchData()
  }

  const toggleRentPaid = async (memberName: string, currentlyPaid: boolean) => {
    const existing = rentPayments.find(rp => rp.member_name === memberName);
    if (existing) {
      await supabase.from('rent_payments').update({ is_paid: !currentlyPaid, paid_at: !currentlyPaid ? new Date().toISOString() : null }).eq('id', existing.id)
    } else {
      await supabase.from('rent_payments').insert([{
        member_name: memberName,
        month: currentMonthNum,
        year: currentYearNum,
        is_paid: true,
        paid_at: new Date().toISOString()
      }])
    }
    fetchData()
  }

  const openAddMember = () => {
    setEditingMember(null)
    setIsMemberModalOpen(true)
  }

  const openEditMember = (member: any) => {
    setEditingMember(member)
    setIsMemberModalOpen(true)
  }

  const resetAllRents = async () => {
    if (!confirm(`Are you sure you want to reset all active members' rent to ${config.default_rent}?`)) return;
    setLoading(true);
    await supabase.from('profiles').update({ base_rent: config.default_rent }).eq('role', 'member').eq('is_active', true);
    await fetchData();
  }

  const updateConfig = async (id: string, val: number) => {
    await supabase.from('system_config').update({ value_num: val }).eq('id', id)
    fetchData()
  }

  const handleSaveMember = async (data: any) => {
    if (editingMember) {
      // Edit mode (update PIN, rent, active)
      await supabase.from('profiles').update({ pin: data.pin, base_rent: data.base_rent, is_active: data.is_active }).eq('id', editingMember.id)
    } else {
      // Add mode 
      await supabase.from('profiles').insert([{ name: data.name, pin: data.pin, role: 'member', base_rent: data.base_rent, is_active: data.is_active }])
    }
    setIsMemberModalOpen(false)
    fetchData()
  }

  return (
    <div className="relative min-h-screen bg-slate-50 flex flex-col font-sans pb-20 overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-multiply opacity-50">
        <div className="absolute w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] bg-gradient-to-tr from-indigo-200 via-sky-200 to-emerald-200 rounded-full blur-[100px] animate-[spin_15s_linear_infinite]" />
        <div className="absolute w-[60vw] h-[60vw] max-w-[400px] max-h-[400px] bg-gradient-to-bl from-purple-200 via-slate-200 to-indigo-200 rounded-full blur-[80px] animate-[spin-reverse_20s_linear_infinite] mix-blend-overlay" />
      </div>

      {/* Header */}
      <div className="w-full bg-slate-900 border-b border-slate-800 text-white p-6 shadow-2xl relative z-10 overflow-hidden rounded-b-[2rem]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="max-w-5xl mx-auto flex justify-between items-center relative z-10">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mt-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Welcome back, {user.name}
            </p>
          </div>
          <button 
            onClick={onLogout} 
            className="group flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-all shadow-sm border border-white/10 shrink-0"
            title="Switch User Profile"
          >
            <Users className="w-4 h-4 text-slate-300 group-hover:text-white transition-colors" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300 group-hover:text-white hidden sm:inline">Switch Profile</span>
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mt-8 max-w-5xl mx-auto relative z-10">
          <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-3 sm:p-4 shadow-inner overflow-hidden">
            <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-slate-400 font-bold truncate">Total Expected</div>
            <div className="text-lg md:text-2xl font-bold mt-1 tabular-nums truncate">AED {totalExpected.toFixed(2)}</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-3 sm:p-4 overflow-hidden">
            <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-emerald-400 font-bold truncate">Total Collected</div>
            <div className="text-lg md:text-2xl font-bold text-emerald-300 mt-1 tabular-nums truncate">AED {totalCollected.toFixed(2)}</div>
          </div>
          <div className="bg-indigo-500/20 backdrop-blur-md border border-indigo-400/30 rounded-2xl p-3 sm:p-4 shadow-inner overflow-hidden">
            <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-indigo-300 font-bold truncate">Cash On Hand</div>
            <div className="text-lg md:text-2xl font-bold text-indigo-400 mt-1 tabular-nums truncate">AED {netCashOnHand.toFixed(2)}</div>
          </div>
          <div className="bg-amber-500/20 backdrop-blur-md border border-amber-400/30 rounded-2xl p-3 sm:p-4 relative overflow-hidden shadow-inner">
            <div className="text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest text-amber-300 font-bold truncate">Pending Apprs</div>
            <div className="text-lg md:text-2xl font-bold text-amber-400 mt-1 tabular-nums truncate">{pendingApprovals.length}</div>
            {pendingApprovals.length > 0 && <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/30 rounded-full blur-xl animate-pulse -z-10"></div>}
          </div>
        </div>
      </div>

      <div className="w-full max-w-5xl mx-auto p-4 mt-6 relative z-10">
        {/* Navigation Tabs */}
        <div className="flex bg-white/80 backdrop-blur-md rounded-2xl p-2 shadow-sm border border-white/60 mb-6 sticky top-4 z-40 gap-2 overflow-x-auto scrollbar-hide snap-x">
          {[
            { id: 'ledger', label: 'Rent Ledger', icon: ListOrdered },
            { id: 'approvals', label: 'Approvals', icon: Check },
            { id: 'room_fund', label: 'Room Fund', icon: Banknote },
            { id: 'members', label: 'Flatmates', icon: Users },
            { id: 'settings', label: 'Master config', icon: Settings },
            { id: 'laundry', label: 'Laundry', icon: Calendar }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all whitespace-nowrap",
                activeTab === tab.id 
                  ? "bg-slate-900 text-white shadow-md shadow-slate-900/10" 
                  : "text-slate-500 hover:bg-slate-50"
              )}
            >
              <tab.icon className={cn("w-4 h-4", activeTab === tab.id ? "text-white" : "text-slate-400")} />
              {tab.label}
              {tab.id === 'approvals' && pendingApprovals.length > 0 && (
                <span className="ml-2 bg-amber-500 text-white text-[10px] px-2 py-0.5 rounded-full inline-block">
                  {pendingApprovals.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
           <div className="flex justify-center p-20"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div></div>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* VIEW 1: RENT LEDGER */}
            {activeTab === 'ledger' && (
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white overflow-hidden">
                <div className="p-6 border-b border-white flex justify-between items-center bg-white/40">
                  <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">Rent Status <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full uppercase tracking-widest shadow-sm">{new Date().toLocaleString('default', { month: 'long' })} {currentYearNum}</span></h2>
                </div>
                {/* DESKTOP VIEW: TABLE */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                        <th className="p-4 pl-6">Roommate</th>
                        <th className="p-4">Base Rent</th>
                        <th className="p-4">Deductions</th>
                        <th className="p-4">Balance Due</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 pr-6 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profiles.filter(p => p.role === 'member' && p.is_active !== false).map(p => {
                        const rp = rentPayments.find(r => r.member_name === p.name);
                        const isPaid = rp?.is_paid || false;
                        
                        // Calculate deductions for current month
                        const memberExpenses = expenses.filter(e => e.created_by === p.name && e.status === 'approved' && e.type === 'individual' && new Date(e.created_at).getMonth() + 1 === currentMonthNum);
                        const deductions = memberExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
                        const balanceDue = Number(p.base_rent) - deductions;

                        return (
                          <tr key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                            <td className="p-4 pl-6 font-bold text-slate-800">{p.name}</td>
                            <td className="p-4 font-mono text-slate-600">AED {Number(p.base_rent).toFixed(2)}</td>
                            <td className="p-4 font-mono text-amber-600">{deductions > 0 ? `- AED ${deductions.toFixed(2)}` : '-'}</td>
                            <td className="p-4 font-mono font-bold text-slate-900">AED {balanceDue.toFixed(2)}</td>
                            <td className="p-4 text-center">
                              {isPaid ? (
                                <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase px-3 py-1 rounded-full tracking-wider">Paid</span>
                              ) : (
                                <span className="bg-amber-100 text-amber-700 text-[10px] font-bold uppercase px-3 py-1 rounded-full tracking-wider">Unpaid</span>
                              )}
                            </td>
                            <td className="p-4 pr-6 text-right">
                              <button 
                                onClick={() => toggleRentPaid(p.name, isPaid)}
                                className={cn("px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all", isPaid ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-emerald-500 text-white hover:bg-emerald-600 shadow-md shadow-emerald-500/20")}
                              >
                                {isPaid ? "Mark Unpaid" : "Mark Paid"}
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {/* MOBILE VIEW: CARDS */}
                <div className="md:hidden flex flex-col divide-y divide-slate-100 bg-white/20">
                  {profiles.filter(p => p.role === 'member' && p.is_active !== false).map(p => {
                    const rp = rentPayments.find(r => r.member_name === p.name);
                    const isPaid = rp?.is_paid || false;
                    
                    const memberExpenses = expenses.filter(e => e.created_by === p.name && e.status === 'approved' && e.type === 'individual' && new Date(e.created_at).getMonth() + 1 === currentMonthNum);
                    const deductions = memberExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
                    const balanceDue = Number(p.base_rent) - deductions;

                    return (
                      <div key={p.id} className="p-5 flex flex-col gap-4">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-800 text-xl">{p.name}</span>
                          {isPaid ? (
                            <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase px-3 py-1 rounded-full tracking-wider">Paid</span>
                          ) : (
                            <span className="bg-amber-100 text-amber-700 text-[10px] font-bold uppercase px-3 py-1 rounded-full tracking-wider">Unpaid</span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1.5 p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
                           <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
                             <span>Base Rent</span>
                             <span className="font-mono text-slate-600">AED {Number(p.base_rent).toFixed(2)}</span>
                           </div>
                           {deductions > 0 && (
                             <div className="flex justify-between items-center text-xs font-semibold text-amber-600">
                               <span>Deductions</span>
                               <span className="font-mono">- AED {deductions.toFixed(2)}</span>
                             </div>
                           )}
                           <div className="flex justify-between items-center text-sm font-bold text-slate-900 mt-1 pt-2 border-t border-slate-100">
                             <span>Balance Due</span>
                             <span className="font-mono">AED {balanceDue.toFixed(2)}</span>
                           </div>
                        </div>
                        <button 
                          onClick={() => toggleRentPaid(p.name, isPaid)}
                          className={cn("w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all", isPaid ? "bg-slate-200 text-slate-600 hover:bg-slate-300" : "bg-emerald-500 text-white shadow-md shadow-emerald-500/20")}
                        >
                          {isPaid ? "Mark as Unpaid" : "Mark as Paid"}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* VIEW 2: APPROVALS */}
            {activeTab === 'approvals' && (
              <div className="space-y-4">
                {pendingApprovals.length === 0 ? (
                  <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] p-12 text-center border border-white shadow-xl shadow-slate-200/40">
                    <Check className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                    <h3 className="text-slate-500 font-bold uppercase tracking-widest">All Caught Up!</h3>
                    <p className="text-slate-400 text-sm mt-2">No pending expenses to review.</p>
                  </div>
                ) : (
                  pendingApprovals.map(expense => (
                    <div key={expense.id} className="bg-white/80 backdrop-blur-xl p-6 rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:shadow-2xl transition-all">
                      <div className="flex gap-4 items-center">
                        <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-500 font-bold text-lg">
                          {expense.created_by.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-800 text-lg">{expense.description}</h3>
                          <div className="flex gap-2 items-center text-xs font-medium mt-1">
                            <span className="text-slate-500 uppercase tracking-widest">{expense.created_by}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-400">{new Date(expense.created_at).toLocaleDateString()}</span>
                            <span className="text-slate-300">•</span>
                            <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md uppercase tracking-widest text-[10px] font-bold">{expense.type.replace('_', ' ')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 justify-between sm:justify-end border-t border-slate-100 sm:border-0 pt-4 sm:pt-0">
                        <span className="text-2xl font-bold font-mono text-slate-900">AED {Number(expense.amount).toFixed(2)}</span>
                        <div className="flex gap-2">
                          <button onClick={() => rejectExpense(expense.id)} className="w-12 h-12 flex items-center justify-center bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors">
                            <X className="w-6 h-6" />
                          </button>
                          <button onClick={() => approveExpense(expense.id)} className="w-12 h-12 flex items-center justify-center bg-emerald-50 text-emerald-500 rounded-xl hover:bg-emerald-100 transition-colors shadow-sm">
                            <Check className="w-6 h-6 stroke-[3px]" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'room_fund' && (
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-6">
                <h2 className="text-lg font-bold text-slate-800 mb-2">Flat Expenses</h2>
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-widest mb-6 border-b border-slate-100 pb-4">Log flat expenses and choose if paid from fund or your pocket</p>
                <ExpenseForm type="room_fund" user={user} onSuccess={fetchData} canSwitchType={true} />

                <div className="mt-8 pt-6 border-t border-slate-100">
                  <h3 className="font-bold text-slate-800 mb-4 uppercase tracking-widest text-[10px]">Recent Room Fund Expenses</h3>      
                  <div className="space-y-3 max-w-2xl">
                    {expenses.filter(e => e.type === 'room_fund' && e.status === 'approved').length === 0 ? (
                      <p className="text-slate-400 text-sm">No room fund expenses logged yet.</p>
                    ) : (
                      expenses.filter(e => e.type === 'room_fund' && e.status === 'approved').map(e => (
                        <div key={e.id} className="flex justify-between items-center p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                          <div>
                            <h4 className="font-bold text-slate-800">{e.description}</h4>
                            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">{new Date(e.created_at).toLocaleDateString()} • Logged by {e.created_by}</span>
                          </div>
                          <span className="font-mono font-bold text-slate-900">AED {Number(e.amount).toFixed(2)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 4: MEMBERS */}
            {activeTab === 'members' && (
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-6 sm:p-8">
                 <div className="flex flex-col xs:flex-row justify-between items-start xs:items-center gap-4 mb-6">
                    <h2 className="text-xl font-bold text-slate-800 tracking-tight">Flatmates</h2>
                    <div className="flex gap-2 w-full xs:w-auto">
                       <button onClick={resetAllRents} className="flex-1 xs:flex-none bg-white text-slate-600 px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider border border-slate-200 hover:bg-slate-50 transition-colors whitespace-nowrap">
                         Reset (550)
                       </button>
                       <button onClick={openAddMember} className="flex-1 xs:flex-none bg-slate-900 text-white px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-colors whitespace-nowrap">
                         <Plus className="w-4 h-4"/> Add Member
                       </button>
                    </div>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {profiles.map(p => (
                       <div key={p.id} className="bg-white/60 border border-white rounded-2xl p-5 hover:border-indigo-200 shadow-sm hover:shadow-md transition-all">
                          <div className="flex justify-between items-start">
                             <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center font-bold text-slate-600 mb-2">
                               {p.name.charAt(0)}
                             </div>
                             <div className="flex items-center gap-2">
                               <button onClick={() => openEditMember(p)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors">
                                 <Edit2 className="w-4 h-4" />
                               </button>
                               <span className={cn("text-[10px] px-2 py-0.5 rounded-md uppercase tracking-widest font-bold", p.role === 'admin' ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500")}>
                                  {p.role}
                               </span>
                               {p.is_active === false && (
                                 <span className="text-[10px] px-2 py-0.5 rounded-md uppercase tracking-widest font-bold bg-red-100 text-red-600">Inactive</span>
                               )}
                             </div>
                          </div>
                          <h3 className="font-bold text-slate-800 text-lg">{p.name}</h3>
                          <div className="flex flex-col gap-1 mt-3 pt-3 border-t border-slate-100">
                             <span className="text-xs text-slate-500 font-mono">PIN: **** (Hidden)</span>
                             <span className="text-xs text-slate-500 font-mono flex items-center justify-between">
                                Current Rent: <span className="font-bold text-slate-800">AED {Number(p.base_rent).toFixed(2)}</span>
                             </span>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
            )}

            {/* VIEW 6: GLOBAL SETTINGS */}
            {activeTab === 'settings' && (
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-8">
                 <h2 className="text-xl font-bold text-slate-800 tracking-tight mb-2">Master Configuration</h2>
                 <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mb-8 border-b border-slate-100 pb-4">Global rules for all flat members</p>
                 
                 <div className="space-y-8 max-w-lg">
                    <div className="flex flex-col gap-3">
                       <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] px-1">Standard Monthly Rent (AED)</label>
                       <div className="flex flex-col sm:flex-row gap-3">
                          <input 
                            type="number" 
                            defaultValue={config.default_rent} 
                            onBlur={(e) => updateConfig('default_rent', parseFloat(e.target.value))}
                            className="flex-1 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-mono text-xl font-bold"
                          />
                          <div className="bg-slate-100 p-4 rounded-2xl flex items-center justify-center text-slate-400 font-bold text-[10px] uppercase tracking-widest px-6 whitespace-nowrap h-[60px] sm:h-auto">
                             Current Base
                          </div>
                       </div>
                       <p className="text-[10px] text-slate-400 font-bold italic px-1">Changing this doesn't edit existing member rent, but fuels the Bulk Reset button.</p>
                    </div>

                    {/* Yearly Bonus setting hidden as requested */}
                 </div>
              </div>
            )}
            {/* VIEW 5: LAUNDRY */}
            {activeTab === 'laundry' && (
              <div className="bg-white/80 backdrop-blur-xl rounded-[2rem] shadow-xl shadow-slate-200/40 border border-white p-2 overflow-hidden relative">
                 <LaundryBooking currentUser={user} />
              </div>
            )}
          </div>
        )}
      </div>

      <MemberFormModal 
        isOpen={isMemberModalOpen} 
        onClose={() => setIsMemberModalOpen(false)} 
        onSave={handleSaveMember} 
        editingMember={editingMember} 
      />
    </div>
  )
}

// Extracted Expense Form to reuse
function ExpenseForm({ type: initialType, user, onSuccess, canSwitchType = false }: { type: 'individual' | 'room_fund', user: NonNullable<User>, onSuccess: () => void, canSwitchType?: boolean }) {
  const [type, setType] = useState(initialType)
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
      type: type,
      status: type === 'room_fund' ? 'approved' : 'pending' // Room admin funds might be auto-approved depending on flow
    }]);
    setAmount(''); setDesc('');
    onSuccess();
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {canSwitchType && (
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          <button 
            type="button" 
            onClick={() => setType('room_fund')}
            className={cn("flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all", type === 'room_fund' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
          >
            Room Fund
          </button>
          <button 
            type="button" 
            onClick={() => setType('individual')}
            className={cn("flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all", type === 'individual' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500")}
          >
            My Pocket
          </button>
        </div>
      )}
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Amount (AED)</label>
        <input 
          type="number" 
          value={amount} 
          onChange={e => setAmount(e.target.value)}
          className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-mono text-lg font-bold"
          placeholder="0.00"
          step="0.01"
          required
        />
      </div>
      <div>
        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Description</label>
        <input 
          type="text" 
          value={desc} 
          onChange={e => setDesc(e.target.value)}
          className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-semibold"
          placeholder="What was this for?"
          required
        />
      </div>
      <button type="submit" disabled={loading} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20 disabled:opacity-50">
        {loading ? "Submitting..." : `Submit ${type === 'room_fund' ? 'Room Fund' : 'Pocket'} Expense`}
      </button>
      {type === 'individual' && <p className="text-[9px] text-amber-600 font-bold uppercase tracking-wider text-center">Note: This will be deducted from your rent balance.</p>}
    </form>
  )
}

function MemberFormModal({ isOpen, onClose, onSave, editingMember }: any) {
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [baseRent, setBaseRent] = useState(550.00)
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (editingMember) {
      setName(editingMember.name)
      setPin(editingMember.pin)
      setBaseRent(editingMember.base_rent ?? 550.00)
      setIsActive(editingMember.is_active !== false)
    } else {
      setName('')
      setPin('')
      setBaseRent(550.00)
      setIsActive(true)
    }
  }, [editingMember, isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-slate-800">{editingMember ? 'Edit Member Config' : 'Add New Member'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave({ name, pin, base_rent: baseRent, is_active: isActive }); }} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Name</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)}
              disabled={!!editingMember}
              className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-bold disabled:opacity-50"
              placeholder="Roommate Name"
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">4-Digit PIN</label>
            <input 
              type="text" 
              maxLength={4}
              pattern="[0-9]{4}"
              value={pin} 
              onChange={e => setPin(e.target.value)}
              className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-mono text-xl tracking-[0.5em]"
              placeholder="0000"
              required
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">Base Rent (AED)</label>
            <input 
              type="number" 
              value={baseRent} 
              onChange={e => setBaseRent(parseFloat(e.target.value))}
              className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 focus:outline-none font-mono font-bold"
              placeholder="550.00"
              step="0.01"
              required
            />
          </div>
          <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl mt-2 cursor-pointer" onClick={() => setIsActive(!isActive)}>
            <div className={cn("w-5 h-5 rounded-md flex items-center justify-center border transition-colors", isActive ? "bg-emerald-500 border-emerald-500 text-white" : "bg-white border-slate-300 text-transparent")}>
              <Check className="w-3 h-3" strokeWidth={3} />
            </div>
            <span className="text-xs font-bold text-slate-700 uppercase tracking-widest flex-1">Active Member</span>
          </div>
          <button type="submit" className="w-full py-4 mt-2 bg-slate-900 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/20">
            {editingMember ? 'Save Changes' : 'Add Member'}
          </button>
        </form>
      </div>
    </div>
  )
}
