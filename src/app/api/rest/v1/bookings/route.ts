/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'bookings.json');

function getDb() {
  if (!fs.existsSync(dbPath)) {
    console.log("Creating bookings.json file at", dbPath);
    fs.writeFileSync(dbPath, JSON.stringify([]));
  }
  return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
}

function saveDb(data: any) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateEq = searchParams.get('booking_date');
    
    let data = getDb();
    if (dateEq && dateEq.startsWith('eq.')) {
      const date = dateEq.replace('eq.', '');
      data = data.filter((b: any) => b.booking_date === date);
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET API Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const data = getDb();
    const records = Array.isArray(body) ? body : [body];
    const newRecords = records.map((r: any) => ({ id: Date.now().toString() + Math.floor(Math.random() * 1000), ...r, created_at: new Date().toISOString() }));
    data.push(...newRecords);
    saveDb(data);
    return NextResponse.json(newRecords, { status: 201 });
  } catch (error) {
    console.error("POST API Error:", error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
