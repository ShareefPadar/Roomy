'use client'

import { useState, useEffect } from 'react'
import { format, addDays, subDays } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ChevronRight, Loader2, Check } from 'lucide-react'

// 21 Members as requested
const members = [
  "Alice", "Bob", "Charlie", "Diana", "Eve", "Frank", "Grace", 
  "Hank", "Ivy", "Jack", "Karen", "Leo", "Mia", "Noah", 
  "Olivia", "Paul", "Quinn", "Rachel", "Sam", "Tom", "Uma"
]

// Generate 48 slots (00:00 to 23:30)
const generateTimeSlots = () => {
  const slots = []
  for (let i = 0; i < 24; i++) {
    const hour = i.toString().padStart(2, '0')
    slots.push(`${hour}:00`)
    slots.push(`${hour}:30`)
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

  const dateStr = format(selectedDate, 'yyyy-MM-dd')

  useEffect(() => {
    fetchBookings()
  }, [dateStr])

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
    <div className="min-h-screen bg-gray-50 flex flex-col items-center font-sans">
      {/* Header section */}
      <div className="w-full bg-white shadow-sm p-4 sticky top-0 z-10 border-b border-gray-200">
        <div className="max-w-md mx-auto space-y-4">
          <h1 className="text-xl font-bold text-gray-800 text-center tracking-tight">Washing Machine Booking</h1>
          
          {/* Controls */}
          <div className="flex flex-col gap-3">
            <select 
              className="p-3 border border-gray-300 rounded-lg shadow-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              value={selectedMember}
              onChange={(e) => setSelectedMember(e.target.value)}
            >
              {members.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <div className="flex items-center justify-between bg-gray-100 p-2 rounded-lg border border-gray-200">
              <button 
                onClick={() => setSelectedDate(subDays(selectedDate, 1))} 
                className="p-2 bg-white rounded-md shadow-sm hover:bg-gray-50 transition-colors"
                aria-label="Previous Day"
              >
                <ChevronLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div className="font-semibold text-gray-700">
                {format(selectedDate, 'MMM do, yyyy')}
              </div>
              <button 
                onClick={() => setSelectedDate(addDays(selectedDate, 1))} 
                className="p-2 bg-white rounded-md shadow-sm hover:bg-gray-50 transition-colors"
                aria-label="Next Day"
              >
                <ChevronRight className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid section */}
      <div className="w-full max-w-md p-4 pb-20">
        {loading ? (
          <div className="flex justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {timeSlots.map((slot) => {
              const booking = bookings.find(b => b.time_slot === slot)
              const isBooked = !!booking
              const isItMe = isBooked && booking.member_name === selectedMember
              const isBookingNow = bookingInProgress === slot

              return (
                <div 
                  key={slot} 
                  onClick={() => handleBookSlot(slot)}
                  className={`
                    flex items-center justify-between p-4 rounded-xl border transition-all duration-200 
                    ${isBooked 
                      ? isItMe 
                        ? 'bg-blue-50 border-blue-300 shadow-sm' 
                        : 'bg-gray-100 border-gray-200 opacity-70 cursor-not-allowed'
                      : 'bg-white border-green-200 hover:border-green-400 hover:shadow-md cursor-pointer'}
                  `}
                >
                  <div className="flex items-center gap-4">
                    <span className={`font-mono text-lg font-bold tracking-tight ${isBooked ? 'text-gray-500' : 'text-gray-800'}`}>
                      {slot}
                    </span>
                    {isBooked && (
                      <span className={`text-sm font-semibold py-1 px-2 rounded-full ${isItMe ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-600'}`}>
                        {booking.member_name}
                      </span>
                    )}
                  </div>
                  <div>
                    {isBookingNow ? (
                      <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
                    ) : isBooked ? (
                      isItMe 
                        ? <Check className="w-6 h-6 text-blue-600" /> 
                        : <div className="text-xs font-bold text-gray-500 tracking-wider">UNAVAILABLE</div>
                    ) : (
                      <div className="text-xs font-bold text-green-600 tracking-wider">BOOK NOW</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
