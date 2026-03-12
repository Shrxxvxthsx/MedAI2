-- Users Table
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK (role IN ('PATIENT', 'DOCTOR', 'ADMIN')) NOT NULL,
  specialization TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Doctors Table
CREATE TABLE doctors (
  id TEXT PRIMARY KEY,
  "userId" TEXT REFERENCES users(id) ON DELETE CASCADE,
  specialization TEXT NOT NULL,
  department TEXT NOT NULL,
  available BOOLEAN DEFAULT true,
  workload INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Appointments Table
CREATE TABLE appointments (
  id TEXT PRIMARY KEY,
  "patientId" TEXT REFERENCES users(id) ON DELETE CASCADE,
  "doctorId" TEXT REFERENCES doctors(id) ON DELETE SET NULL,
  symptoms TEXT NOT NULL,
  status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'TREATED', 'CANCELLED')),
  priority INTEGER DEFAULT 0,
  "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Emergencies Table
CREATE TABLE emergencies (
  id TEXT PRIMARY KEY,
  "patientId" TEXT REFERENCES users(id) ON DELETE CASCADE,
  symptoms TEXT NOT NULL,
  severity TEXT CHECK (severity IN ('LOW', 'MODERATE', 'HIGH', 'CRITICAL')),
  status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RESOLVED')),
  "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS) - Optional but recommended
-- For this demo, you might want to disable RLS or add policies.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergencies ENABLE ROW LEVEL SECURITY;

-- Simple policies for demo (Allow all authenticated access)
CREATE POLICY "Allow all access" ON users FOR ALL USING (true);
CREATE POLICY "Allow all access" ON doctors FOR ALL USING (true);
CREATE POLICY "Allow all access" ON appointments FOR ALL USING (true);
CREATE POLICY "Allow all access" ON emergencies FOR ALL USING (true);
