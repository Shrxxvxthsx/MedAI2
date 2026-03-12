import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const PORT = 3000;

// Supabase Setup
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

// Check for Supabase config
if (!supabaseUrl || !supabaseKey) {
  console.warn('⚠️ Supabase credentials missing. Database operations will fail.');
}

app.use(express.json());

// AI Logic (Gemini)
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

async function triageEmergency(symptoms: string) {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Triage this patient emergency based on symptoms: "${symptoms}". 
    Categorize as: LOW, MODERATE, HIGH, CRITICAL. 
    Return ONLY the category name.`,
  });
  return response.text.trim().toUpperCase();
}

async function matchDoctor(symptoms: string, availableDoctors: any[]) {
  const doctorsList = availableDoctors.map(d => `${d.id}: ${d.specialization} (${d.department})`).join('\n');
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Match this patient with the best doctor. 
    Symptoms: "${symptoms}"
    Available Doctors:
    ${doctorsList}
    
    Return ONLY the doctor ID of the best match.`,
  });
  return response.text.trim();
}

// API Routes
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Auth Mock
app.post('/api/auth/login', async (req, res) => {
  const { email, name, role } = req.body;
  
  const { data: existingUser, error: fetchError } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (existingUser) {
    return res.json(existingUser);
  }

  const id = Math.random().toString(36).substr(2, 9);
  const { data: newUser, error: insertError } = await supabase
    .from('users')
    .insert([{ id, email, name, role }])
    .select()
    .single();

  if (insertError) return res.status(500).json({ error: insertError.message });
  res.json(newUser);
});

// Doctor Management
app.get('/api/doctors', async (req, res) => {
  const { data: doctors, error } = await supabase
    .from('doctors')
    .select(`
      *,
      users:userId (name)
    `);
  
  if (error) return res.status(500).json({ error: error.message });
  
  // Flatten the user name
  const formatted = doctors.map(d => ({
    ...d,
    name: (d as any).users?.name
  }));
  
  res.json(formatted);
});

app.post('/api/doctors', async (req, res) => {
  const { userId, specialization, department } = req.body;
  const id = Math.random().toString(36).substr(2, 9);
  
  const { error } = await supabase
    .from('doctors')
    .insert([{ id, userId, specialization, department }]);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ id });
});

// Appointment Booking
app.post('/api/appointments', async (req, res) => {
  const { patientId, symptoms } = req.body;
  
  const { data: availableDoctors, error: docError } = await supabase
    .from('doctors')
    .select('*')
    .eq('available', true);

  if (docError) return res.status(500).json({ error: docError.message });
  
  if (!availableDoctors || availableDoctors.length === 0) {
    return res.status(400).json({ error: 'No doctors available' });
  }

  const doctorId = await matchDoctor(symptoms, availableDoctors);
  const id = Math.random().toString(36).substr(2, 9);
  
  const { error: apptError } = await supabase
    .from('appointments')
    .insert([{ id, patientId, doctorId, symptoms }]);

  if (apptError) return res.status(500).json({ error: apptError.message });
  
  io.emit('queue_update');
  res.json({ id, doctorId });
});

// Emergency Request
app.post('/api/emergencies', async (req, res) => {
  const { patientId, symptoms } = req.body;
  const severity = await triageEmergency(symptoms);
  const id = Math.random().toString(36).substr(2, 9);
  
  const { error } = await supabase
    .from('emergencies')
    .insert([{ id, patientId, symptoms, severity }]);

  if (error) return res.status(500).json({ error: error.message });
  
  io.emit('emergency_alert', { id, severity, symptoms });
  io.emit('queue_update');
  res.json({ id, severity });
});

// Queue Status
app.get('/api/queue', async (req, res) => {
  const { data: emergencies, error: eError } = await supabase
    .from('emergencies')
    .select('*')
    .eq('status', 'ACTIVE');

  const { data: appointments, error: aError } = await supabase
    .from('appointments')
    .select('*')
    .eq('status', 'PENDING');

  if (eError || aError) return res.status(500).json({ error: (eError || aError)?.message });
  
  // Simple priority logic
  const queue = [
    ...(emergencies || []).map(e => ({ ...e, type: 'EMERGENCY', priority: e.severity === 'CRITICAL' ? 1 : 2 })),
    ...(appointments || []).map(a => ({ ...a, type: 'APPOINTMENT', priority: 3 }))
  ].sort((a, b) => a.priority - b.priority);
  
  res.json(queue);
});

// Vite Integration
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
