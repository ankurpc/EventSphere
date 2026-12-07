import React, { useState, useEffect } from 'react';
import {
  GraduationCap, Calendar, Building2, ShieldCheck, Lock, Mail,
  ArrowRight, Sparkles, UserPlus, CheckCircle2, AlertCircle, Eye, EyeOff, ArrowLeft
} from 'lucide-react';
import api from '../services/api.js';

const PORTAL_ROLES = [
  {
    id: 'VOLUNTEER',
    title: 'Student',
    subtitle: 'Volunteer & Applicant',
    badge: 'Student Portal',
    description: 'Browse campus events, apply for roles, attend interviews & meetings, and download SHA-256 duty slips.',
    icon: GraduationCap,
    accent: 'from-emerald-500 to-teal-500',
    ring: 'ring-emerald-400 border-emerald-400/60 bg-emerald-500/15',
    demoEmail: 'rahul.12109845@lpu.in',
    demoPass: 'Volunteer@123',
    demoName: 'Rahul Sharma'
  },
  {
    id: 'EVENT_COORDINATOR',
    title: 'Coordinator',
    subtitle: 'Event & Club Coordinator',
    badge: 'Operations Console',
    description: 'Build event shifts, screen candidates, conduct interviews & meetings, run OR-Tools matching & live check-in.',
    icon: Calendar,
    accent: 'from-orange-500 to-amber-500',
    ring: 'ring-orange-400 border-orange-400/60 bg-orange-500/15',
    demoEmail: 'coordinator.techfest@lpu.in',
    demoPass: 'Admin@123',
    demoName: 'Vikramaditya Rao'
  },
  {
    id: 'DEPT_ADMIN',
    title: 'Dean',
    subtitle: 'School / Dept Head',
    badge: 'Dean Oversight',
    description: 'Supervise departmental events, review student volunteer rosters, and host school-level briefing meetings.',
    icon: Building2,
    accent: 'from-blue-500 to-indigo-500',
    ring: 'ring-blue-400 border-blue-400/60 bg-blue-500/15',
    demoEmail: 'scse.head@lpu.in',
    demoPass: 'Admin@123',
    demoName: 'Prof. Harpreet Kaur'
  },
  {
    id: 'SUPER_ADMIN',
    title: 'Authorities',
    subtitle: 'DSO & University Admin',
    badge: 'Apex Governance',
    description: 'University-wide analytics, DSO club governance, audit trails, and inter-departmental council meetings.',
    icon: ShieldCheck,
    accent: 'from-purple-500 to-fuchsia-500',
    ring: 'ring-purple-400 border-purple-400/60 bg-purple-500/15',
    demoEmail: 'admin@lpu.in',
    demoPass: 'Admin@123',
    demoName: 'Dr. Ramesh Sharma'
  }
];

export default function LoginPage({ initialRole = 'VOLUNTEER', onLoginSuccess, onBackHome }) {
  const [selectedPersona, setSelectedPersona] = useState(initialRole || 'VOLUNTEER');
  const [authMode, setAuthMode] = useState('LOGIN'); // 'LOGIN' or 'REGISTER'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields (Student only)
  const [regForm, setRegForm] = useState({
    full_name: '',
    email: '',
    password: '',
    reg_no: '',
    phone: '',
    year_of_study: 2,
    bio: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialRole && PORTAL_ROLES.some(r => r.id === initialRole)) {
      setSelectedPersona(initialRole);
    }
  }, [initialRole]);

  const activeRoleObj = PORTAL_ROLES.find(r => r.id === selectedPersona) || PORTAL_ROLES[0];

  const handleSelectPersona = (roleId) => {
    setSelectedPersona(roleId);
    setError('');
    if (roleId !== 'VOLUNTEER' && authMode === 'REGISTER') {
      setAuthMode('LOGIN');
    }
  };

  const fillDemoCredentials = () => {
    setAuthMode('LOGIN');
    setEmail(activeRoleObj.demoEmail);
    setPassword(activeRoleObj.demoPass);
    setError('');
  };

  const handleInstantDemoLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.login(activeRoleObj.demoEmail, activeRoleObj.demoPass);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Please enter your LPU email and password.');
      return;
    }

    setLoading(true);
    try {
      const data = await api.login(email.trim(), password);
      if (data.user.role !== selectedPersona) {
        const actualRole = PORTAL_ROLES.find(r => r.id === data.user.role);
        setError(
          `This account belongs to "${actualRole?.title || data.user.role}", not "${activeRoleObj.title}". Switching your portal selection or use matching credentials.`
        );
        // Log out token so they explicitly confirm role or sign in cleanly
        api.logout();
        setLoading(false);
        return;
      }
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!regForm.full_name || !regForm.email || !regForm.password) {
      setError('Full name, email, and password are required.');
      return;
    }

    setLoading(true);
    try {
      const data = await api.register(regForm);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 sm:p-10 text-white shadow-2xl border border-white/10">
      {/* Ambient Glass Orbs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-orange-500/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 -right-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>

      <div className="relative z-10 max-w-5xl mx-auto space-y-8">
        {/* Top Row: Back & Branding */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center space-x-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-orange-500 via-amber-400 to-yellow-300 p-0.5 shadow-lg shadow-orange-500/20">
              <div className="h-full w-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <span className="text-lg font-black bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">ES</span>
              </div>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif italic font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-orange-100 to-amber-300">
                EventSphere Portal Login
              </h1>
              <p className="text-xs text-slate-300">Lovely Professional University • Identity & Role Gateway</p>
            </div>
          </div>

          {onBackHome && (
            <button
              onClick={onBackHome}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-xs font-bold text-slate-200 flex items-center space-x-1.5 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Campus Home</span>
            </button>
          )}
        </div>

        {/* Step 1: Choose Who You Are */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300">Step 1 of 2</span>
              <h2 className="text-lg sm:text-xl font-black text-white">Who are you signing in as?</h2>
            </div>
            <span className="text-xs text-slate-400 hidden sm:inline">Select your LPU campus role to continue</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {PORTAL_ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedPersona === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleSelectPersona(role.id)}
                  className={`text-left p-4 rounded-2xl border backdrop-blur-xl transition-all duration-200 relative group ${
                    isSelected
                      ? `${role.ring} ring-2 shadow-xl -translate-y-0.5`
                      : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2.5 rounded-xl bg-gradient-to-br ${role.accent} text-white shadow-md`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {isSelected && (
                      <span className="inline-flex items-center space-x-1 text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                        <span>Selected</span>
                      </span>
                    )}
                  </div>

                  <div className="font-black text-base text-white">{role.title}</div>
                  <div className="text-[11px] font-semibold text-orange-200 mb-1.5">{role.subtitle}</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-3">
                    {role.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Login / Register Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Selected Role Overview & Quick Demo Sign-In */}
          <div className="lg:col-span-5 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/15 p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-amber-200 border border-white/15">
                {activeRoleObj.badge}
              </span>
              <h3 className="text-xl font-black text-white">
                {activeRoleObj.title} Access Portal
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {activeRoleObj.description}
              </p>

              <div className="bg-slate-950/60 rounded-xl p-3.5 border border-white/10 space-y-1.5 text-xs">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Pre-Seeded LPU {activeRoleObj.title} Account
                </div>
                <div className="text-slate-200 font-semibold">{activeRoleObj.demoName}</div>
                <div className="font-mono text-[11px] text-amber-300">{activeRoleObj.demoEmail}</div>
                <div className="font-mono text-[11px] text-slate-400">Password: {activeRoleObj.demoPass}</div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleInstantDemoLogin}
                disabled={loading}
                className={`w-full py-2.5 px-4 rounded-xl bg-gradient-to-r ${activeRoleObj.accent} text-white font-bold text-xs shadow-lg hover:opacity-95 transition flex items-center justify-center space-x-2`}
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'Signing in...' : `Instant Sign In as ${activeRoleObj.title}`}</span>
              </button>

              <button
                type="button"
                onClick={fillDemoCredentials}
                className="w-full py-2 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-semibold text-xs border border-white/15 transition"
              >
                Fill Credentials into Form
              </button>
            </div>
          </div>

          {/* Right: Credentials Form */}
          <div className="lg:col-span-7 bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300">Step 2 of 2</span>
                <h3 className="text-lg font-black text-white">
                  {authMode === 'LOGIN' ? `Sign In as ${activeRoleObj.title}` : 'Create New Student Account'}
                </h3>
              </div>

              {selectedPersona === 'VOLUNTEER' && (
                <div className="flex p-1 bg-slate-950/60 rounded-xl border border-white/10 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { setAuthMode('LOGIN'); setError(''); }}
                    className={`px-3 py-1 rounded-lg transition ${authMode === 'LOGIN' ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'}`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('REGISTER'); setError(''); }}
                    className={`px-3 py-1 rounded-lg transition flex items-center space-x-1 ${authMode === 'REGISTER' ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'}`}
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>New Student</span>
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-400/40 text-xs text-red-100 flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {authMode === 'LOGIN' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-200 mb-1.5">University Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder={activeRoleObj.demoEmail}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-200 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs shadow-lg shadow-orange-500/25 transition flex items-center justify-center space-x-2"
                >
                  <span>{loading ? 'Verifying Credentials...' : `Enter ${activeRoleObj.title} Workspace`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 mb-1">Full Name *</label>
                    <input
                      type="text"
                      value={regForm.full_name}
                      onChange={e => setRegForm({ ...regForm, full_name: e.target.value })}
                      placeholder="e.g., Ananya Sharma"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 mb-1">LPU Reg No</label>
                    <input
                      type="text"
                      value={regForm.reg_no}
                      onChange={e => setRegForm({ ...regForm, reg_no: e.target.value })}
                      placeholder="e.g., 12104567"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-200 mb-1">LPU Email *</label>
                    <input
                      type="email"
                      value={regForm.email}
                      onChange={e => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="student@lpu.in"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-200 mb-1">Password *</label>
                    <input
                      type="password"
                      value={regForm.password}
                      onChange={e => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="Create a strong password"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-200 mb-1">Skills & Bio</label>
                  <textarea
                    rows={2}
                    value={regForm.bio}
                    onChange={e => setRegForm({ ...regForm, bio: e.target.value })}
                    placeholder="Stage management, sound tech, registration desk, hospitality..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-950/60 border border-white/20 text-white placeholder-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-xs shadow-lg transition flex items-center justify-center space-x-2"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{loading ? 'Creating Profile...' : 'Register & Enter Student Portal'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
