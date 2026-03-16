/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
 
 
'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { format, addDays, subDays, isSameDay, isBefore, parse } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ChevronRight, Loader2, Check, Calendar as CalendarIcon, X, Clock, User, ListOrdered } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/dist/style.css'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { User as UserType } from '@/app/page'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}



// Generate 48 slots (00:00 to 23:30)
const generateTimeSlots = () => {
  const slots = []
  for (let i = 0; i < 24; i++) {
    const hour = i % 12 === 0 ? 12 : i % 12
    const ampm = i < 12 ? 'AM' : 'PM'
    const hourStr = hour.toString().padStart(2, '0')
    slots.push(`${hourStr}:00 ${ampm}`)
  }
  return slots
}

const timeSlots = generateTimeSlots()

export function LaundryBooking({ currentUser }: { currentUser: NonNullable<UserType> }) {
  const [members, setMembers] = useState<string[]>([])
  const [selectedMember, setSelectedMember] = useState(currentUser.name || "")
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [bookingInProgress, setBookingInProgress] = useState<string | null>(null)
  const [showCalendar, setShowCalendar] = useState(false)
  const [now, setNow] = useState(new Date())
  const [slotToBook, setSlotToBook] = useState<string | null>(null)
  const [memberError, setMemberError] = useState(false)
  const calendarRef = useRef<HTMLDivElement>(null)

  const dateStr = format(selectedDate, 'yyyy-MM-dd')

  useEffect(() => {
    const fetchMembers = async () => {
      const { data } = await supabase.from('profiles').select('name, is_active').order('name');
      if (data) setMembers(data.filter((d: any) => d.is_active !== false).map((d: any) => d.name));
    }
    fetchMembers()
  }, [])

  const fetchBookings = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .eq('booking_date', dateStr)
    
    if (error) {
      console.error('Error fetching bookings:', error)
    } else {
      setBookings(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchBookings()
  }, [dateStr])

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Close calendar when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setShowCalendar(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Removed scroll listener



  const liveBooking = useMemo(() => {
    if (!isSameDay(selectedDate, now)) return null;
    const currentH = now.getHours();
    const currentSlotTime = timeSlots[currentH];
    return bookings.find(b => b.time_slot === currentSlotTime);
  }, [bookings, now, selectedDate]);

  const timeLeft = useMemo(() => {
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const remainingSeconds = (60 * 60) - (minutes * 60 + seconds);
    const m = Math.floor(remainingSeconds / 60);
    const s = remainingSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }, [now]);

  const initiateBooking = (timeSlot: string) => {
    if (!selectedMember) {
      setMemberError(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    
    const uniqueBookedMembers = Array.from(new Set(bookings.map(b => b.member_name)))
    const isAlreadyBooked = uniqueBookedMembers.includes(selectedMember)
    
    if (!isAlreadyBooked && uniqueBookedMembers.length >= 3) {
      alert("Daily limit reached! Only 3 unique members are allowed to book per day.")
      return
    }

    setMemberError(false)
    setSlotToBook(timeSlot)
  }

  const confirmBooking = async () => {
    if (!slotToBook) return;
    setBookingInProgress(slotToBook)
    const slot = slotToBook
    setSlotToBook(null)
    
    const newBooking = {
      member_name: selectedMember,
      booking_date: dateStr,
      time_slot: slot,
    }

    const { error } = await supabase
      .from('bookings')
      .insert([newBooking])

    if (error) {
      console.error('Error inserting booking:', error)
      alert('Failed to book.')
    } else {
      // Refresh the list
      await fetchBookings()
    }
    setBookingInProgress(null)
  }

  return (
    <div className="relative min-h-screen bg-white flex flex-col items-center font-sans pb-10 overflow-hidden">
      
      {/* Animated Washing Machine Background */}
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-multiply opacity-50">
        <div className="absolute w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] bg-gradient-to-tr from-slate-200 via-slate-300 to-slate-200 rounded-full blur-[100px] animate-[spin_15s_linear_infinite]" />
        <div className="absolute w-[60vw] h-[60vw] max-w-[400px] max-h-[400px] bg-gradient-to-bl from-slate-300 via-slate-200 to-slate-300 rounded-full blur-[80px] animate-[spin-reverse_20s_linear_infinite] mix-blend-overlay" />
        <div className="absolute w-[40vw] h-[40vw] max-w-[300px] max-h-[300px] bg-slate-400/20 rounded-full blur-[60px] animate-[pulse_8s_ease-in-out_infinite]" />
      </div>

      {/* Header section (Glassmorphism) */}
      <div className="w-full bg-white/90 backdrop-blur-xl shadow-lg shadow-indigo-500/5 p-4 sticky top-0 z-20 border-b border-white">
        <div className="max-w-md mx-auto space-y-4 relative z-10">
          <div className="flex items-center justify-between">
             <div className="flex flex-col">
                <h1 className="text-2xl font-bold text-slate-800 tracking-tight leading-none">Roomy</h1>
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mt-1">Bedspace Management</span>
             </div>
             <div className="flex flex-col items-end">
                <div className="text-[10px] font-semibold text-slate-500 border border-slate-200 px-2 py-0.5 rounded-full uppercase tracking-widest bg-slate-50/50">Live Status</div>
                <div className="text-xs font-mono font-semibold text-slate-400 mt-1">{format(now, 'hh:mm:ss a')}</div>
             </div>
          </div>

          {/* Live Banner Section (Glassmorphism) */}
          <div className={cn(
             "p-4 rounded-3xl border transition-all duration-500 backdrop-blur-md",
             liveBooking 
                ? "bg-slate-900 border-slate-700 text-white shadow-xl shadow-slate-900/10" 
                : "bg-white/80 border-white/40 text-slate-600 shadow-sm"
          )}>
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className={cn("w-10 h-10 rounded-2xl flex items-center justify-center", liveBooking ? "bg-white/10" : "bg-slate-100")}>
                      <Clock className={cn("w-5 h-5", liveBooking ? "text-white" : "text-slate-400")} />
                   </div>
                   <div className="flex flex-col">
                      <span className={cn("text-[10px] font-bold uppercase tracking-widest opacity-80", liveBooking ? "text-slate-300" : "text-slate-400")}>
                         {liveBooking ? "Current Session" : "No Active Session"}
                      </span>
                      <span className="text-base font-semibold leading-none pt-0.5">
                         {liveBooking ? `Booked by ${liveBooking.member_name}` : "Machine Idle"}
                      </span>
                   </div>
                </div>
                {liveBooking && (
                   <div className="flex flex-col items-end">
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-80 text-slate-300">Time Left</span>
                      <span className="text-xl font-mono font-bold tabular-nums">{timeLeft}</span>
                   </div>
                )}
             </div>
          </div>
          
          {/* Controls */}
          <div className="flex flex-col gap-3">
            <div className="space-y-1">
              <label className={cn("text-[10px] font-bold uppercase tracking-widest pl-1", memberError ? "text-amber-600" : "text-slate-500")}>
                {memberError ? "Please Select Member" : "Booking as:"}
              </label>
              {currentUser.role === 'admin' ? (
                <div className="relative">
                  <select 
                    className={cn(
                      "w-full p-3 pl-10 border rounded-2xl shadow-sm bg-white/60 backdrop-blur-md text-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-400/20 font-semibold transition-all text-lg appearance-none",
                      memberError ? "border-amber-400 focus:border-amber-400 bg-amber-50" : "border-white/60 focus:border-slate-400"
                    )}
                    value={selectedMember}
                    onChange={(e) => {
                      setSelectedMember(e.target.value)
                      setMemberError(false)
                    }}
                  >
                    <option value="" disabled>Select Member</option>
                    {members.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                  <User className={cn("absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5", memberError ? "text-amber-500" : "text-slate-400")} />
                </div>
              ) : (
                <div className="relative border border-slate-200/50 bg-slate-50 p-3 pl-10 rounded-2xl shadow-sm">
                   <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                   <div className="font-bold text-slate-800 text-lg leading-none pt-0.5">{currentUser.name}</div>
                </div>
              )}
            </div>

            <div className="relative" ref={calendarRef}>
              <div className="flex items-center justify-between bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-white/60 shadow-sm group">
                <button 
                  onClick={() => setSelectedDate(subDays(selectedDate, 1))} 
                  className="p-2.5 bg-white/80 rounded-xl shadow-sm hover:bg-white hover:text-slate-900 transition-all text-slate-600 active:scale-95"
                  aria-label="Previous Day"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                
                <button 
                  onClick={() => setShowCalendar(!showCalendar)}
                  className="flex flex-col items-center gap-0.5 px-4 h-full justify-center group-hover:bg-white/50 rounded-lg transition-colors py-1"
                >
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <CalendarIcon className="w-2.5 h-2.5" /> Selected Date
                  </span>
                  <div className="font-bold text-slate-700">
                    {format(selectedDate, 'MMM do, yyyy')}
                  </div>
                </button>

                <button 
                  onClick={() => setSelectedDate(addDays(selectedDate, 1))} 
                  className="p-2.5 bg-white/80 rounded-xl shadow-sm hover:bg-white hover:text-slate-900 transition-all text-slate-600 active:scale-95"
                  aria-label="Next Day"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>

              {/* Calendar Popover */}
              {showCalendar && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border-2 border-slate-100 p-4 z-30 animate-in fade-in zoom-in duration-200 fill-mode-forwards max-w-[340px] mx-auto sm:max-w-none">
                   <div className="flex justify-between items-center mb-2 px-1">
                    <span className="text-xs font-bold text-slate-500 tracking-widest uppercase">Pick a Date</span>
                    <button onClick={() => setShowCalendar(false)} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
                      <X className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                  <style>{`
                    .rdp { --rdp-accent-color: #0f172a; --rdp-background-color: #f1f5f9; margin: 0; }
                    .rdp-day_selected { background-color: var(--rdp-accent-color) !important; color: white !important; font-weight: bold; border-radius: 12px; }
                    .rdp-button:hover:not([disabled]):not(.rdp-day_selected) { background-color: var(--rdp-background-color); border-radius: 12px; }
                    .rdp-day { border-radius: 12px; }
                  `}</style>
                  <DayPicker
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (date) {
                        setSelectedDate(date)
                        setShowCalendar(false)
                      }
                    }}
                    className="mx-auto"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* Grid section (Glassmorphism slots) */}
      <div className="w-full max-w-md p-4 pt-6 relative z-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-slate-400" />
            <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Checking Slots...</span>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {timeSlots.map((slot) => {
              const booking = bookings.find(b => b.time_slot === slot)
              const isBooked = !!booking
              const isItMe = isBooked && booking.member_name === selectedMember
              const isBookingNow = bookingInProgress === slot
              const slotDateTime = parse(slot, 'hh:mm a', selectedDate)
              const isPast = isBefore(slotDateTime, now)
              
              const uniqueBookedMembers = Array.from(new Set(bookings.map(b => b.member_name)))
              const isLimitReached = !isBooked && uniqueBookedMembers.length >= 3 && !uniqueBookedMembers.includes(selectedMember)

              return (
                <div 
                  key={slot} 
                  onClick={() => {
                     if (!isBooked && !isPast && !isLimitReached) {
                        initiateBooking(slot)
                     }
                  }}
                  className={cn(
                    "relative flex overflow-hidden flex-col gap-2 p-5 rounded-[2rem] border transition-all duration-300 group backdrop-blur-xl",
                    isBooked 
                      ? isItMe 
                        ? 'bg-gradient-to-br from-orange-50 to-white border-orange-200 shadow-md shadow-orange-100/50 scale-[1.02] z-[1] ring-1 ring-orange-100' 
                        : 'bg-orange-50/50 border-orange-100 shadow-inner opacity-80 cursor-not-allowed'
                      : isPast || isLimitReached
                        ? 'bg-slate-50/50 border-slate-100 opacity-60 cursor-not-allowed'
                        : 'bg-white border-slate-100 shadow-lg shadow-slate-200/50 hover:border-indigo-100 hover:shadow-xl hover:shadow-indigo-200/50 hover:-translate-y-0.5 cursor-pointer active:scale-95'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-20 h-12 rounded-2xl flex items-center justify-center text-sm font-bold font-mono tracking-tighter",
                        isBooked ? (isItMe ? 'bg-orange-100 text-orange-700' : 'bg-orange-100/60 text-orange-600') : 'bg-slate-50 text-slate-600 border border-slate-100'
                      )}>
                        {slot}
                      </div>
                      <div className="flex flex-col">
                        <span className={cn(
                          "text-[10px] font-semibold uppercase tracking-[0.2em]",
                          isBooked ? (isItMe ? 'text-orange-600/80' : 'text-orange-500/70') : 'text-slate-400'
                        )}>
                          {isBooked ? 'Status' : 'Availability'}
                        </span>
                        <span className={cn(
                          "text-xl font-bold tracking-tight leading-none pt-0.5",
                          isBooked ? (isItMe ? 'text-orange-900' : 'text-orange-700') : 'text-slate-800'
                        )}>
                          {isBooked ? 'Reserved' : 'Available'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center h-full">
                      {isBookingNow ? (
                        <div className="bg-slate-100 p-3 rounded-full animate-pulse">
                          <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                        </div>
                      ) : isBooked ? (
                        isItMe 
                          ? <div className="bg-orange-500 p-2.5 rounded-full shadow-md shadow-orange-200 ring-4 ring-orange-50"><Check className="w-6 h-6 text-white stroke-[3px]" /></div>
                          : <div className="text-[10px] font-bold text-orange-600 border border-orange-200 px-3 py-1 rounded-full bg-orange-50 shadow-sm">RESERVED</div>
                      ) : isPast ? (
                        <div className="bg-slate-200 text-slate-500 font-semibold text-[10px] tracking-widest px-4 py-2 rounded-xl shadow-none uppercase">
                          Passed
                        </div>
                      ) : isLimitReached ? (
                        <div className="bg-slate-100 text-slate-400 font-semibold text-[10px] tracking-widest px-4 py-2 rounded-xl shadow-none uppercase">
                          Full
                        </div>
                      ) : (
                        <div className="bg-slate-900 text-white font-semibold text-[10px] tracking-widest px-4 py-2 rounded-xl shadow-md hover:bg-slate-800 transition-colors uppercase">
                          Book
                        </div>
                      )}
                    </div>
                  </div>

                  {isBooked && (
                    <div className="mt-1 pt-3 border-t border-slate-100 flex items-center justify-between">
                       <div className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full", isItMe ? "bg-slate-800 animate-pulse" : "bg-slate-300")}></div>
                          <span className={cn(
                            "text-sm font-medium tracking-tight",
                            isItMe ? "text-slate-800" : "text-slate-500"
                          )}>
                            Booked by <span className="text-base font-bold uppercase">{booking.member_name}</span>
                          </span>
                       </div>
                    </div>
                  )}

                  {/* Visual flourish for empty slots */}
                  {!isBooked && (
                    <div className="absolute top-0 right-0 w-32 h-32 bg-slate-100 rounded-full -mr-16 -mt-16 opacity-40 group-hover:scale-150 transition-transform duration-700"></div>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Daily Schedule Summary (Glassmorphism) */}
        <div className="bg-white/60 backdrop-blur-xl rounded-[32px] border border-white/60 overflow-hidden shadow-xl shadow-slate-200/50 mt-8 relative z-10">
           <div className="bg-white/60 p-6 flex items-center gap-3 border-b border-white/50">
              <div className="bg-slate-800 p-2 rounded-xl text-white shadow-md shadow-slate-900/10">
                 <ListOrdered className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                 <h2 className="text-lg font-bold text-slate-800 tracking-tight leading-none">Daily Schedule</h2>
                 <span className="text-[10px] font-medium text-slate-500 uppercase tracking-widest mt-0.5">{dateStr} Overview</span>
              </div>
           </div>
           <div className="p-6">
              {bookings.length === 0 ? (
                 <div className="py-10 text-center flex flex-col items-center gap-3">
                    <X className="w-8 h-8 text-slate-200" />
                    <span className="text-sm font-bold text-slate-400 tracking-widest uppercase">No Bookings Yet</span>
                 </div>
              ) : (
                 <div className="space-y-4">
                    {bookings.sort((a,b) => timeSlots.indexOf(a.time_slot) - timeSlots.indexOf(b.time_slot)).map((b, i) => (
                        <div key={b.id || i} className="flex justify-between items-center group">
                          <div className="flex items-center gap-4">
                             <span className="text-xs font-bold text-slate-300 group-hover:text-slate-500 transition-colors w-4">#{(i+1).toString().padStart(2, '0')}</span>
                             <div className="flex flex-col">
                                <span className="text-base font-bold text-slate-800 uppercase tracking-tight">{b.member_name}</span>
                                <span className="text-[10px] font-medium text-slate-400 tracking-widest uppercase">Member Reservation</span>
                             </div>
                          </div>
                          <div className="bg-white/50 backdrop-blur-sm border border-slate-200 px-3 py-1.5 rounded-xl font-mono text-xs font-bold text-slate-600 shadow-sm">
                             {b.time_slot}
                          </div>
                       </div>
                    ))}
                 </div>
              )}
           </div>
        </div>
      </div>

      {/* Simple Sticky Footer Summary */}
      {!loading && (
         <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-xs bg-white/70 backdrop-blur-2xl border border-white/60 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] rounded-[32px] p-4 py-3 z-50 flex items-center justify-between gap-4">
            <div className="flex flex-col">
               <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Active Member</span>
               <span className="text-base font-bold text-slate-800 uppercase">{selectedMember || "None"}</span>
            </div>
            <div className="h-8 w-[2px] bg-slate-200/50"></div>
            <div className="flex flex-col items-end">
               <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Daily Capacity</span>
               <span className={cn("text-base font-bold", Array.from(new Set(bookings.map(b => b.member_name))).length >= 3 ? "text-orange-600" : "text-slate-800")}>
                 {Array.from(new Set(bookings.map(b => b.member_name))).length} / 3 People
               </span>
            </div>
         </div>
      )}

      {/* Confirmation Bottom Sheet */}
      {slotToBook && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div 
             className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" 
             onClick={() => setSlotToBook(null)}
          ></div>
          <div className="relative bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl animate-in slide-in-from-bottom-8 fade-in duration-300">
             <div className="flex justify-between items-start mb-6">
                <div className="flex flex-col">
                   <h3 className="text-xl font-bold text-slate-800 tracking-tight">Confirm Booking</h3>
                   <span className="text-sm font-medium text-slate-500">You are about to reserve this slot.</span>
                </div>
                <button onClick={() => setSlotToBook(null)} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors">
                   <X className="w-5 h-5 text-slate-500" />
                </button>
             </div>
             
             <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100 flex items-center justify-between">
                <div className="flex flex-col">
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Time Slot</span>
                   <span className="text-lg font-bold text-slate-800">{slotToBook}</span>
                </div>
                <div className="h-10 w-px bg-slate-200"></div>
                <div className="flex flex-col items-end">
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Date</span>
                   <span className="text-lg font-bold text-slate-800">{format(selectedDate, 'MMM do')}</span>
                </div>
             </div>
             
             <div className="flex gap-3">
                <button 
                  onClick={() => setSlotToBook(null)}
                  className="flex-1 py-3.5 px-4 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={confirmBooking}
                  className="flex-1 py-3.5 px-4 bg-slate-900 text-white font-bold rounded-xl shadow-lg shadow-slate-900/20 hover:bg-slate-800 transition-colors"
                >
                  Confirm
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  )
}
