'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import { format, addDays, subDays, isSameDay } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ChevronRight, Loader2, Check, Calendar as CalendarIcon, X, Clock, User, ListOrdered } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/dist/style.css'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 21 Members as requested
const members = [
  "Anfal", "Basi", "Chappa", "Chekku", "Cheppu", "Fouz", "Mashu", 
  "Mibu", "Muhaz", "Nadu", "Naufi", "Pachu", "Rinu", "Saheer", 
  "Shaadi", "Shahbaz", "Shani", "Sinu", "Sraju", "Suru", "Visitor"
]

// Generate 48 slots (00:00 to 23:30)
const generateTimeSlots = () => {
  const slots = []
  for (let i = 0; i < 24; i++) {
    const hour = i % 12 === 0 ? 12 : i % 12
    const ampm = i < 12 ? 'AM' : 'PM'
    const hourStr = hour.toString().padStart(2, '0')
    slots.push(`${hourStr}:00 ${ampm}`)
    slots.push(`${hourStr}:30 ${ampm}`)
  }
  return slots
}

const timeSlots = generateTimeSlots()

export default function BookingPage() {
  const [selectedMember, setSelectedMember] = useState(members[0])
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [bookingInProgress, setBookingInProgress] = useState<string | null>(null)
  const [showCalendar, setShowCalendar] = useState(false)
  const [now, setNow] = useState(new Date())
  const [isHeaderVisible, setIsHeaderVisible] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const calendarRef = useRef<HTMLDivElement>(null)

  const dateStr = format(selectedDate, 'yyyy-MM-dd')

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

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      if (currentScrollY < 10) {
        setIsHeaderVisible(true)
      } else if (currentScrollY > lastScrollY) {
        setIsHeaderVisible(false) // Scrolling down
      } else {
        setIsHeaderVisible(true) // Scrolling up
      }
      setLastScrollY(currentScrollY)
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [lastScrollY])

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

  const liveBooking = useMemo(() => {
    if (!isSameDay(selectedDate, now)) return null;
    const currentH = now.getHours();
    const currentM = now.getMinutes();
    const slotIdx = currentH * 2 + (currentM >= 30 ? 1 : 0);
    const currentSlotTime = timeSlots[slotIdx];
    return bookings.find(b => b.time_slot === currentSlotTime);
  }, [bookings, now, selectedDate]);

  const timeLeft = useMemo(() => {
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const remainingSeconds = (30 * 60) - ((minutes % 30) * 60 + seconds);
    const m = Math.floor(remainingSeconds / 60);
    const s = remainingSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }, [now]);

  const handleBookSlot = async (timeSlot: string) => {
    // If it's already booked by someone else, don't allow booking
    if (bookings.find(b => b.time_slot === timeSlot)) return;

    setBookingInProgress(timeSlot)
    
    const newBooking = {
      member_name: selectedMember,
      booking_date: dateStr,
      time_slot: timeSlot,
    }

    const { data, error } = await supabase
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
    <div className="relative min-h-screen bg-slate-50/50 flex flex-col items-center font-sans pb-10 overflow-hidden">
      
      {/* Animated Washing Machine Background */}
      <div className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden mix-blend-multiply opacity-50">
        <div className="absolute w-[80vw] h-[80vw] max-w-[600px] max-h-[600px] bg-gradient-to-tr from-slate-200 via-slate-300 to-slate-200 rounded-full blur-[100px] animate-[spin_15s_linear_infinite]" />
        <div className="absolute w-[60vw] h-[60vw] max-w-[400px] max-h-[400px] bg-gradient-to-bl from-slate-300 via-slate-200 to-slate-300 rounded-full blur-[80px] animate-[spin-reverse_20s_linear_infinite] mix-blend-overlay" />
        <div className="absolute w-[40vw] h-[40vw] max-w-[300px] max-h-[300px] bg-slate-400/20 rounded-full blur-[60px] animate-[pulse_8s_ease-in-out_infinite]" />
      </div>

      {/* Header section (Glassmorphism) */}
      <div className={cn(
        "w-full bg-white/70 backdrop-blur-xl shadow-lg shadow-indigo-500/5 p-4 sticky top-0 z-20 border-b border-white/50 transition-transform duration-300 ease-in-out",
        isHeaderVisible ? "translate-y-0" : "-translate-y-full"
      )}>
        <div className="max-w-md mx-auto space-y-4 relative z-10">
          <div className="flex items-center justify-between">
             <div className="flex flex-col">
                <h1 className="text-2xl font-bold text-slate-800 tracking-tight leading-none">Stackz</h1>
                <span className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mt-1">Laundry Management MVP</span>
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
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">Booking as:</label>
              <div className="relative">
                <select 
                  className="w-full p-3 pl-10 border border-white/60 rounded-2xl shadow-sm bg-white/60 backdrop-blur-md text-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-400/20 focus:border-slate-400 font-semibold transition-all text-lg appearance-none"
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                >
                  {members.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              </div>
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

              return (
                <div 
                  key={slot} 
                  onClick={() => handleBookSlot(slot)}
                  className={cn(
                    "relative flex overflow-hidden flex-col gap-2 p-5 rounded-[2rem] border transition-all duration-300 group backdrop-blur-xl",
                    isBooked 
                      ? isItMe 
                        ? 'bg-gradient-to-br from-white to-slate-50/50 border-slate-300 shadow-sm scale-[1.02] z-[1]' 
                        : 'bg-amber-50/30 border-amber-100/50 opacity-80 cursor-not-allowed'
                      : 'bg-white/60 border-white/60 shadow-lg shadow-slate-200/20 hover:bg-white/80 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-300/20 hover:-translate-y-1 cursor-pointer active:scale-95'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-20 h-12 rounded-2xl flex items-center justify-center text-sm font-bold font-mono tracking-tighter",
                        isBooked ? 'bg-slate-200 text-slate-500' : 'bg-slate-100 text-slate-600'
                      )}>
                        {slot}
                      </div>
                      <div className="flex flex-col">
                        <span className={cn(
                          "text-[10px] font-semibold uppercase tracking-[0.2em]",
                          isBooked ? (isItMe ? 'text-slate-500' : 'text-amber-600/70') : 'text-slate-400'
                        )}>
                          {isBooked ? 'Status' : 'Availability'}
                        </span>
                        <span className={cn(
                          "text-xl font-bold tracking-tight leading-none pt-0.5",
                          isBooked ? (isItMe ? 'text-slate-800' : 'text-amber-900/80') : 'text-slate-700'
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
                          ? <div className="bg-slate-800 p-2.5 rounded-full shadow-md ring-4 ring-slate-100"><Check className="w-6 h-6 text-white stroke-[3px]" /></div>
                          : <div className="text-[10px] font-bold text-amber-600/80 border border-amber-200/60 px-3 py-1 rounded-full bg-white/80 backdrop-blur-sm shadow-sm ring-4 ring-white/50">RESERVED</div>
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
               <span className="text-base font-bold text-slate-800 uppercase">{selectedMember}</span>
            </div>
            <div className="h-8 w-[2px] bg-slate-200/50"></div>
            <div className="flex flex-col items-end">
               <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">Reserved Today</span>
               <span className="text-base font-bold text-slate-800">{bookings.length} slots</span>
            </div>
         </div>
      )}
    </div>
  )
}
