import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { User, Role, QueueItem } from './types';
import { 
  Activity, 
  Calendar, 
  AlertCircle, 
  Users, 
  Clock, 
  LogOut, 
  Plus, 
  CheckCircle2, 
  Stethoscope,
  LayoutDashboard
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const socket = io();

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <Router>
      <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans selection:bg-[#5A5A40] selection:text-white">
        {user ? (
          <div className="flex flex-col md:flex-row min-h-screen">
            <Sidebar user={user} onLogout={logout} />
            <main className="flex-1 p-6 md:p-10 overflow-y-auto">
              <Routes>
                <Route path="/" element={<Dashboard user={user} />} />
                <Route path="/appointments" element={<Appointments user={user} />} />
                <Route path="/emergency" element={<Emergency user={user} />} />
                <Route path="/queue" element={<QueueView />} />
                {user.role === 'ADMIN' && <Route path="/admin" element={<AdminPanel />} />}
              </Routes>
            </main>
          </div>
        ) : (
          <Login onLogin={login} />
        )}
      </div>
    </Router>
  );
}

function Sidebar({ user, onLogout }: { user: User; onLogout: () => void }) {
  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { label: 'Appointments', icon: Calendar, path: '/appointments' },
    { label: 'Emergency', icon: AlertCircle, path: '/emergency' },
    { label: 'Queue', icon: Clock, path: '/queue' },
  ];

  if (user.role === 'ADMIN') {
    navItems.push({ label: 'Admin', icon: Users, path: '/admin' });
  }

  return (
    <aside className="w-full md:w-64 bg-white border-r border-[#141414]/10 flex flex-col p-6">
      <div className="flex items-center gap-3 mb-10">
        <div className="w-10 h-10 bg-[#5A5A40] rounded-full flex items-center justify-center text-white">
          <Activity size={24} />
        </div>
        <span className="font-serif italic text-xl font-bold tracking-tight">MediAI</span>
      </div>

      <nav className="flex-1 space-y-2">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#F5F5F0] transition-colors group"
          >
            <item.icon size={20} className="text-[#141414]/50 group-hover:text-[#5A5A40]" />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto pt-6 border-t border-[#141414]/10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 bg-[#141414]/5 rounded-full flex items-center justify-center font-bold">
            {user.name[0]}
          </div>
          <div className="flex flex-col overflow-hidden">
            <span className="font-bold truncate">{user.name}</span>
            <span className="text-xs text-[#141414]/50 uppercase tracking-wider">{user.role}</span>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-red-600 transition-colors"
        >
          <LogOut size={20} />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
}

function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('PATIENT');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, role }),
    });
    const userData = await res.json();
    onLogin(userData);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-[32px] p-10 shadow-xl shadow-[#5A5A40]/5 border border-[#141414]/5">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-[#5A5A40] rounded-full flex items-center justify-center text-white mx-auto mb-6">
            <Activity size={32} />
          </div>
          <h1 className="font-serif italic text-4xl font-bold mb-2">Welcome to MediAI</h1>
          <p className="text-[#141414]/50">Sign in to access your healthcare portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#141414]/50 mb-2">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-4 rounded-2xl bg-[#F5F5F0] border-none focus:ring-2 focus:ring-[#5A5A40] transition-all"
              placeholder="John Doe"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#141414]/50 mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-4 rounded-2xl bg-[#F5F5F0] border-none focus:ring-2 focus:ring-[#5A5A40] transition-all"
              placeholder="john@example.com"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#141414]/50 mb-2">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full p-4 rounded-2xl bg-[#F5F5F0] border-none focus:ring-2 focus:ring-[#5A5A40] transition-all appearance-none"
            >
              <option value="PATIENT">Patient</option>
              <option value="DOCTOR">Doctor</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full bg-[#5A5A40] text-white p-4 rounded-2xl font-bold hover:bg-[#4A4A30] transition-all shadow-lg shadow-[#5A5A40]/20"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

function Dashboard({ user }: { user: User }) {
  return (
    <div className="space-y-10">
      <header>
        <h2 className="text-4xl font-serif italic font-bold mb-2">Hello, {user.name}</h2>
        <p className="text-[#141414]/50">Here's what's happening at the hospital today.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[32px] border border-[#141414]/5 shadow-sm">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6">
            <Calendar size={24} />
          </div>
          <h3 className="text-xl font-bold mb-2">Appointments</h3>
          <p className="text-[#141414]/50 mb-6">Manage your scheduled visits and treatments.</p>
          <Link to="/appointments" className="text-[#5A5A40] font-bold underline underline-offset-8">View Schedule</Link>
        </div>

        <div className="bg-white p-8 rounded-[32px] border border-[#141414]/5 shadow-sm">
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-6">
            <AlertCircle size={24} />
          </div>
          <h3 className="text-xl font-bold mb-2">Emergency</h3>
          <p className="text-[#141414]/50 mb-6">Immediate medical assistance and triage.</p>
          <Link to="/emergency" className="text-red-600 font-bold underline underline-offset-8">Request Help</Link>
        </div>

        <div className="bg-white p-8 rounded-[32px] border border-[#141414]/5 shadow-sm">
          <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-6">
            <Clock size={24} />
          </div>
          <h3 className="text-xl font-bold mb-2">Live Queue</h3>
          <p className="text-[#141414]/50 mb-6">Real-time status of hospital patient flow.</p>
          <Link to="/queue" className="text-green-600 font-bold underline underline-offset-8">Track Status</Link>
        </div>
      </div>

      <div className="bg-white rounded-[32px] border border-[#141414]/5 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between">
          <h3 className="text-xl font-bold">Recent Activity</h3>
          <span className="text-xs font-bold uppercase tracking-widest text-[#141414]/50">Updated just now</span>
        </div>
        <div className="p-8">
          <div className="flex items-center justify-center h-40 text-[#141414]/30 italic">
            No recent activity to show.
          </div>
        </div>
      </div>
    </div>
  );
}

function Appointments({ user }: { user: User }) {
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId: user.id, symptoms }),
      });
      if (res.ok) {
        setSuccess(true);
        setSymptoms('');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-10">
      <header className="text-center">
        <h2 className="text-4xl font-serif italic font-bold mb-2">Book Appointment</h2>
        <p className="text-[#141414]/50">Our AI will match you with the best available specialist.</p>
      </header>

      {success ? (
        <div className="bg-green-50 border border-green-200 p-8 rounded-[32px] text-center">
          <div className="w-16 h-16 bg-green-600 text-white rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={32} />
          </div>
          <h3 className="text-2xl font-bold text-green-900 mb-2">Appointment Scheduled!</h3>
          <p className="text-green-800/70 mb-6">You have been matched with a doctor. Check the queue for your status.</p>
          <button 
            onClick={() => setSuccess(false)}
            className="text-green-900 font-bold underline underline-offset-8"
          >
            Book Another
          </button>
        </div>
      ) : (
        <form onSubmit={handleBook} className="bg-white p-10 rounded-[32px] border border-[#141414]/5 shadow-sm space-y-8">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#141414]/50 mb-4">Describe your symptoms</label>
            <textarea
              required
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="w-full p-6 rounded-2xl bg-[#F5F5F0] border-none focus:ring-2 focus:ring-[#5A5A40] transition-all min-h-[200px]"
              placeholder="Please describe what you're feeling in detail..."
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#5A5A40] text-white p-6 rounded-2xl font-bold hover:bg-[#4A4A30] transition-all disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <Clock className="animate-spin" size={20} />
                AI Matching in progress...
              </>
            ) : (
              <>
                <Calendar size={20} />
                Book Appointment
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}

function Emergency({ user }: { user: User }) {
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ severity: string } | null>(null);

  const handleEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/emergencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId: user.id, symptoms }),
      });
      const data = await res.json();
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-10">
      <header className="text-center">
        <h2 className="text-4xl font-serif italic font-bold mb-2 text-red-600">Emergency Help</h2>
        <p className="text-[#141414]/50">Immediate AI triage for critical medical conditions.</p>
      </header>

      {result ? (
        <div className={cn(
          "p-10 rounded-[32px] text-center border",
          result.severity === 'CRITICAL' ? "bg-red-50 border-red-200" : "bg-orange-50 border-orange-200"
        )}>
          <div className={cn(
            "w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-white",
            result.severity === 'CRITICAL' ? "bg-red-600" : "bg-orange-600"
          )}>
            <AlertCircle size={40} />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-2 opacity-50">Triage Result</h3>
          <h4 className={cn(
            "text-5xl font-serif italic font-black mb-6",
            result.severity === 'CRITICAL' ? "text-red-600" : "text-orange-600"
          )}>
            {result.severity}
          </h4>
          <p className="text-[#141414]/70 mb-8 max-w-md mx-auto">
            {result.severity === 'CRITICAL' 
              ? "A medical team has been alerted immediately. Please stay where you are and wait for assistance."
              : "Your case has been prioritized. Please proceed to the emergency desk."}
          </p>
          <button 
            onClick={() => setResult(null)}
            className="font-bold underline underline-offset-8"
          >
            New Request
          </button>
        </div>
      ) : (
        <form onSubmit={handleEmergency} className="bg-white p-10 rounded-[32px] border border-[#141414]/5 shadow-sm space-y-8">
          <div className="p-6 bg-red-50 rounded-2xl border border-red-100 flex gap-4 items-start">
            <AlertCircle className="text-red-600 shrink-0" size={24} />
            <p className="text-sm text-red-900 font-medium">
              If this is a life-threatening emergency, please call your local emergency number immediately.
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-[#141414]/50 mb-4">Describe the emergency</label>
            <textarea
              required
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              className="w-full p-6 rounded-2xl bg-[#F5F5F0] border-none focus:ring-2 focus:ring-red-600 transition-all min-h-[200px]"
              placeholder="What is the nature of the emergency?"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white p-6 rounded-2xl font-bold hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-3 shadow-lg shadow-red-600/20"
          >
            {loading ? (
              <>
                <Clock className="animate-spin" size={20} />
                AI Triage in progress...
              </>
            ) : (
              <>
                <AlertCircle size={20} />
                Submit Emergency Request
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}

function QueueView() {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQueue = async () => {
    const res = await fetch('/api/queue');
    const data = await res.json();
    setQueue(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchQueue();
    socket.on('queue_update', fetchQueue);
    return () => {
      socket.off('queue_update', fetchQueue);
    };
  }, []);

  return (
    <div className="space-y-10">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-serif italic font-bold mb-2">Live Queue</h2>
          <p className="text-[#141414]/50">Real-time patient flow and priority status.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-[#141414]/5 text-xs font-bold uppercase tracking-widest">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            Live Updates
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="h-64 flex items-center justify-center text-[#141414]/30 italic">
            Loading queue data...
          </div>
        ) : queue.length === 0 ? (
          <div className="h-64 bg-white rounded-[32px] border border-[#141414]/5 flex items-center justify-center text-[#141414]/30 italic">
            The queue is currently empty.
          </div>
        ) : (
          queue.map((item, index) => (
            <div 
              key={item.id}
              className={cn(
                "bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm flex items-center gap-6 transition-all hover:translate-x-2",
                item.type === 'EMERGENCY' && "border-l-4 border-l-red-600"
              )}
            >
              <div className="w-12 h-12 bg-[#F5F5F0] rounded-xl flex items-center justify-center font-serif italic font-bold text-xl">
                {index + 1}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className={cn(
                    "text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full",
                    item.type === 'EMERGENCY' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600"
                  )}>
                    {item.type}
                  </span>
                  {item.severity && (
                    <span className="text-[10px] font-bold uppercase tracking-widest text-red-600">
                      • {item.severity}
                    </span>
                  )}
                </div>
                <p className="font-medium line-clamp-1 text-[#141414]/70">{item.symptoms}</p>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold uppercase tracking-widest text-[#141414]/30 mb-1">Status</div>
                <div className="flex items-center gap-2 text-[#5A5A40] font-bold">
                  <Clock size={14} />
                  Waiting
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AdminPanel() {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/doctors')
      .then(res => res.json())
      .then(data => {
        setDoctors(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-10">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-serif italic font-bold mb-2">Hospital Administration</h2>
          <p className="text-[#141414]/50">Manage medical staff and hospital resources.</p>
        </div>
        <button className="bg-[#5A5A40] text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-[#4A4A30] transition-all">
          <Plus size={20} />
          Add Doctor
        </button>
      </header>

      <div className="bg-white rounded-[32px] border border-[#141414]/5 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F5F5F0]">
              <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/50">Doctor Name</th>
              <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/50">Specialization</th>
              <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/50">Department</th>
              <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/50">Status</th>
              <th className="p-6 text-xs font-bold uppercase tracking-widest text-[#141414]/50">Workload</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="p-20 text-center text-[#141414]/30 italic">Loading staff data...</td>
              </tr>
            ) : doctors.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-20 text-center text-[#141414]/30 italic">No doctors registered yet.</td>
              </tr>
            ) : (
              doctors.map(doc => (
                <tr key={doc.id} className="border-t border-[#141414]/5 hover:bg-[#F5F5F0]/50 transition-colors">
                  <td className="p-6 font-bold">{doc.name}</td>
                  <td className="p-6 text-[#141414]/70">{doc.specialization}</td>
                  <td className="p-6 text-[#141414]/70">{doc.department}</td>
                  <td className="p-6">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                      doc.available ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                    )}>
                      {doc.available ? 'Available' : 'Busy'}
                    </span>
                  </td>
                  <td className="p-6">
                    <div className="w-full bg-[#F5F5F0] h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-[#5A5A40] h-full transition-all" 
                        style={{ width: `${Math.min(doc.workload * 20, 100)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
