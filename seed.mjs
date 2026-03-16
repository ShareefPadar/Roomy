import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://wwibrvxlsulpbmpdiuxw.supabase.co'
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind3aWJydnhsc3VscGJtcGRpdXh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMxNjg5MDksImV4cCI6MjA4ODc0NDkwOX0.qgKXnjCAs7YZw7BTM_X65YcKF64qUzq19eoTi__zddE'

const supabase = createClient(supabaseUrl, supabaseKey)

const members = [
  { name: "Anas", role: "member" },
  { name: "Anfal", role: "member" },
  { name: "Basi", role: "member" },
  { name: "Chappa", role: "member" }, 
  { name: "Chekku", role: "member" },
  { name: "Cheppu", role: "admin" },  // Admin
  { name: "Fouz", role: "member" },
  { name: "Mashu", role: "member" },
  { name: "Mibu", role: "member" },
  { name: "Muhaz", role: "member" },
  { name: "Nadu", role: "member" },
  { name: "Naufi", role: "member" },
  { name: "Pachu", role: "member" },
  { name: "Rinu", role: "member" },
  { name: "Saheer", role: "member" },
  { name: "Shaadi", role: "member" },
  { name: "Shahbaz", role: "member" },
  { name: "Shani", role: "member" },
  { name: "Sinu", role: "member" },
  { name: "Sraju", role: "admin" }, // Admin
  { name: "Suru", role: "member" },
  { name: "Visitor", role: "member" }
]

async function seed() {
  console.log('Seeding profiles...')
  for (const m of members) {
    const { error } = await supabase
      .from('profiles')
      .upsert({
        name: m.name,
        pin: m.role === 'admin' ? '1234' : '0000', // simple pins
        role: m.role,
        base_rent: 550.00 // standard example
      }, { onConflict: 'name' })
    
    if (error) {
       console.error(`Error upserting ${m.name}:`, error)
    } else {
       console.log(`Upserted ${m.name}`)
    }
  }
  console.log('Done seeding.')
}

seed()
