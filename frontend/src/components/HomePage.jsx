import React, { useState, useEffect } from 'react';
import {
  Sparkles, Calendar, Users, Award, ShieldCheck, Plus, ArrowRight,
  Music, Code, Cpu, Heart, CheckCircle2, Search, ExternalLink,
  MapPin, Clock, Tag, X, ChevronRight, Building2, Flame
} from 'lucide-react';
import api from '../services/api.js';

export default function HomePage({ onSelectRole, onOpenEvent }) {
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Club Modal State
  const [showAddClubModal, setShowAddClubModal] = useState(false);
  const [submittingClub, setSubmittingClub] = useState(false);
  const [clubForm, setClubForm] = useState({
    name: '',
    code: '',
    category: 'Technical & Innovation Club',
    contact_email: '',
    lead_name: '',
    description: '',
    logo_url: ''
  });

  useEffect(() => {
    loadHomeData();
  }, []);

  const loadHomeData = async () => {
    setLoading(true);
    try {
      const [eventsRes, clubsRes] = await Promise.all([
        api.getEvents(),
        api.request('/departments')
      ]);
      if (eventsRes.success) setEvents(eventsRes.data);
      if (clubsRes.success) setClubs(clubsRes.data);
    } catch (err) {
      console.error('Failed to load homepage data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClub = async (e) => {
    e.preventDefault();
    if (!clubForm.name || !clubForm.code) {
      alert('Please enter club name and code');
      return;
    }

    setSubmittingClub(true);
    try {
      const res = await api.request('/departments', {
        method: 'POST',
        body: JSON.stringify(clubForm)
      });
      if (res.success) {
        alert(`🎉 Club "${clubForm.name}" registered successfully!`);
        setShowAddClubModal(false);
        setClubForm({
          name: '',
          code: '',
          category: 'Technical & Innovation Club',
          contact_email: '',
          lead_name: '',
          description: '',
          logo_url: ''
        });
        // Reload clubs list
        const clubsRes = await api.request('/departments');
        if (clubsRes.success) setClubs(clubsRes.data);
      }
    } catch (err) {
      alert('Failed to add club: ' + err.message);
    } finally {
      setSubmittingClub(false);
    }
  };

  // Find Sartaaj event
  const sartaajEvent = events.find(e => e.id === 'evt-sartaaj-live') || events[0];
  const otherEvents = events.filter(e => e.id !== 'evt-sartaaj-live');

  // Filtered clubs
  const filteredClubs = clubs.filter(c => {
    const matchesCat = selectedCategory === 'ALL' || c.category?.toLowerCase().includes(selectedCategory.toLowerCase()) || c.code?.includes(selectedCategory);
    const matchesSearch = c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-16 pb-16">

      {/* ============================================================== */}
      {/* 1. HERO SECTION WITH GLASS VISUAL EFFECTS & CALLIGRAPHY        */}
      {/* ============================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-8 sm:p-12 lg:p-16 text-white shadow-2xl border border-white/10">
        
        {/* Glowing Gradient Mesh Background Elements */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-orange-500/25 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
        <div className="absolute top-1/2 -right-24 w-96 h-96 bg-indigo-500/25 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 left-1/3 w-80 h-80 bg-amber-500/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          
          {/* Institution Pill */}
          <div className="inline-flex items-center space-x-2.5 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold text-orange-200 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-orange-400 animate-ping"></span>
            <span>Lovely Professional University • LPU Event Operations</span>
          </div>

          {/* Logo & Calligraphic Title */}
          <div className="space-y-3">
            <div className="flex items-center justify-center space-x-3 mb-2">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-orange-500 via-amber-400 to-yellow-300 p-0.5 shadow-xl shadow-orange-500/20">
                <div className="h-full w-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <span className="text-2xl font-black bg-gradient-to-r from-orange-400 to-amber-300 bg-clip-text text-transparent">ES</span>
                </div>
              </div>
            </div>

            {/* Stylized Calligraphy of EventSphere */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif italic tracking-tight font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-orange-100 to-amber-300 drop-shadow-sm">
              EventSphere
            </h1>

            <p className="text-base sm:text-xl font-sans font-medium text-slate-300 max-w-2xl mx-auto leading-relaxed">
              The Intelligent Workforce & Operations Platform for University Events, Student Organizations & Live Mega-Fests.
            </p>
          </div>

          {/* Glass Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <button
              onClick={() => onSelectRole('EVENT_COORDINATOR')}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-sm shadow-lg shadow-orange-500/25 transition transform hover:-translate-y-0.5 flex items-center space-x-2"
            >
              <span>Launch Event Operations</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onSelectRole('VOLUNTEER')}
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 backdrop-blur-md text-white font-bold text-sm border border-white/20 transition transform hover:-translate-y-0.5 flex items-center space-x-2"
            >
              <span>Student Volunteer Portal</span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            <button
              onClick={() => setShowAddClubModal(true)}
              className="px-5 py-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 backdrop-blur-md text-indigo-200 font-bold text-sm border border-indigo-400/30 transition flex items-center space-x-2"
            >
              <Plus className="w-4 h-4 text-indigo-400" />
              <span>Register New Club</span>
            </button>
          </div>

          {/* Glass KPI Counter Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-6 border-t border-white/10">
            <div className="bg-white/5 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-2xl font-black text-amber-300">25,000+</div>
              <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Sartaaj Fest Crowd</div>
            </div>
            <div className="bg-white/5 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-2xl font-black text-orange-400">100+</div>
              <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">LPU Student Clubs</div>
            </div>
            <div className="bg-white/5 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-2xl font-black text-emerald-400">5,400+</div>
              <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Verified Duty Hours</div>
            </div>
            <div className="bg-white/5 backdrop-blur-md rounded-xl p-3 border border-white/10">
              <div className="text-2xl font-black text-indigo-300">100%</div>
              <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">SHA-256 DL Slips</div>
            </div>
          </div>

        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. RECENT EVENTS SECTION (INCL. SARTAAJ CONCERT)               */}
      {/* ============================================================== */}
      <div className="space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2">
          <div>
            <div className="text-xs font-bold text-orange-600 uppercase tracking-wider flex items-center space-x-1.5">
              <Flame className="w-4 h-4 text-orange-600" />
              <span>Campus Live Track</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Recent Landmark Events at LPU</h2>
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Grand cultural fests, star nights, and technical conclaves coordinated end-to-end via EventSphere.
          </p>
        </div>

        {/* FEATURED MEGA CARD: SATINDER SARTAAJ LIVE CONCERT */}
        {sartaajEvent && (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 text-white shadow-xl hover:shadow-2xl transition group">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              
              {/* Event Image Banner with Glass Vignette */}
              <div className="lg:col-span-5 h-72 lg:h-96 relative overflow-hidden">
                <img
                  src={sartaajEvent.banner_url || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80"}
                  alt={sartaajEvent.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-500 text-slate-950 shadow-lg flex items-center space-x-1">
                    <Music className="w-3.5 h-3.5" />
                    <span>Mega Musical Night</span>
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md text-white border border-white/20">
                    25,000+ Attendees
                  </span>
                </div>
              </div>

              {/* Event Content & Workforce Stats */}
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
                <div className="flex items-center space-x-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                  <Building2 className="w-4 h-4" />
                  <span>Division of Student Organization (DSO) & DSW Showcase</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-serif italic font-bold text-white leading-tight">
                  {sartaajEvent.title}
                </h3>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {sartaajEvent.description}
                </p>

                {/* Location & Schedule Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-300">
                  <div className="flex items-center space-x-2 bg-white/5 p-2.5 rounded-xl border border-white/10">
                    <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                    <span className="truncate">{sartaajEvent.venue_name}</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-white/5 p-2.5 rounded-xl border border-white/10">
                    <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{new Date(sartaajEvent.start_date).toLocaleDateString()} • Live Sufi Symphony</span>
                  </div>
                </div>

                {/* Event Highlights Badges */}
                <div className="flex flex-wrap gap-2 pt-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
                    ✓ 320+ Volunteer Marshals
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-bold">
                    ✓ Stage Sound & Lighting Crew
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-bold">
                    ✓ 100% Verified Duty Leaves Generated
                  </span>
                </div>

                <div className="pt-2 flex items-center space-x-3">
                  <button
                    onClick={() => onSelectRole('EVENT_COORDINATOR')}
                    className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs shadow-md transition flex items-center space-x-1.5"
                  >
                    <span>View Workforce Roster</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onSelectRole('VOLUNTEER')}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition"
                  >
                    Download Sartaaj DL Slip
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Other Recent Events Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {otherEvents.map(event => (
            <div key={event.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    event.status === 'STAFFING_FINALIZED' ? 'bg-emerald-100 text-emerald-800' :
                    event.status === 'RECRUITMENT_OPEN' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {event.status?.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    📅 {new Date(event.start_date).toLocaleDateString()}
                  </span>
                </div>

                <h4 className="text-lg font-bold text-slate-900 leading-snug">{event.title}</h4>
                <p className="text-xs text-slate-600 line-clamp-2">{event.description}</p>

                <div className="flex items-center space-x-2 text-xs text-slate-500 pt-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{event.venue_name}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-xs text-slate-500 font-semibold">
                  {event.attendees_count || '5,000+ Attendees'}
                </span>
                <button
                  onClick={() => onSelectRole('EVENT_COORDINATOR')}
                  className="text-xs font-bold text-orange-600 hover:text-orange-800 flex items-center space-x-1"
                >
                  <span>Operations Console</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* ============================================================== */}
      {/* 3. LPU CLUBS & STUDENT ORGANIZATIONS DIRECTORY                 */}
      {/* ============================================================== */}
      <div className="space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-2 border-b border-slate-200">
          <div>
            <div className="text-xs font-bold text-orange-600 uppercase tracking-wider flex items-center space-x-1.5">
              <Building2 className="w-4 h-4 text-orange-600" />
              <span>Campus Ecosystem</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Student Organizations & Clubs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Featuring DSO, DSW, Coding Blocks, Robotics, and university technical councils.
            </p>
          </div>

          <button
            onClick={() => setShowAddClubModal(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold text-xs shadow-md transition flex items-center space-x-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Club</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'All Organizations' },
              { id: 'DSO', label: 'DSO (Division of Student Org)' },
              { id: 'DSW', label: 'DSW (Student Welfare)' },
              { id: 'Technical', label: 'Coding & Tech' },
              { id: 'Cultural', label: 'Cultural & Arts' }
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  selectedCategory === cat.id ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search club name or code..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Clubs Showcase Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredClubs.map(club => {
            const isDso = club.code === 'DSO';
            const isDsw = club.code === 'DSW';
            const isCoding = club.code === 'CODING_BLOCKS';

            return (
              <div
                key={club.id}
                className={`bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition space-y-4 flex flex-col justify-between border ${
                  isDso ? 'border-amber-400 ring-2 ring-amber-400/20 bg-gradient-to-br from-amber-50/40 via-white to-white' :
                  isDsw ? 'border-indigo-200' : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
                      {club.code}
                    </span>
                    {isDso && (
                      <span className="text-[10px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full shadow-sm">
                        ⭐ Apex Body
                      </span>
                    )}
                    {isCoding && (
                      <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                        💻 Tech Hackathon Hub
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-black text-slate-900 text-base leading-snug">{club.name}</h3>
                    <p className="text-[11px] font-semibold text-orange-600 mt-0.5">{club.category || 'Student Organization'}</p>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {club.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                  {club.lead_name && (
                    <div className="text-[11px] text-slate-500">
                      Lead: <span className="font-semibold text-slate-700">{club.lead_name}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-[11px] text-slate-500">
                    <span>{club.contact_email}</span>
                    <span className="font-bold text-slate-800">{club.events_count || 1} Event(s)</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* ============================================================== */}
      {/* 4. "ADD NEW CLUB" GLASS MODAL                                  */}
      {/* ============================================================== */}
      {showAddClubModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-white/20 space-y-5 animate-in fade-in duration-200">
            
            <div className="flex justify-between items-start">
              <div>
                <div className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">
                  Organization Registry
                </div>
                <h3 className="text-xl font-black text-slate-900">Register New Club / Student Body</h3>
                <p className="text-xs text-slate-500">Add an autonomous student society to LPU EventSphere</p>
              </div>
              <button
                onClick={() => setShowAddClubModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClub} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Club / Organization Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Google Developer Student Club LPU, Drama Society..."
                  value={clubForm.name}
                  onChange={e => setClubForm({ ...clubForm, name: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Short Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GDSC, LIT_CLUB"
                    value={clubForm.code}
                    onChange={e => setClubForm({ ...clubForm, code: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl uppercase font-mono focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Category</label>
                  <select
                    value={clubForm.category}
                    onChange={e => setClubForm({ ...clubForm, category: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  >
                    <option value="Technical & Innovation Club">Technical & Innovation Club</option>
                    <option value="Cultural & Arts Society">Cultural & Arts Society</option>
                    <option value="Student Welfare & Social">Student Welfare & Social</option>
                    <option value="Sports & Athletics Council">Sports & Athletics Council</option>
                    <option value="Academic & Departmental Body">Academic & Departmental Body</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Lead Coordinator / Mentor</label>
                  <input
                    type="text"
                    placeholder="Faculty/Student Lead Name"
                    value={clubForm.lead_name}
                    onChange={e => setClubForm({ ...clubForm, lead_name: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Official Contact Email</label>
                  <input
                    type="email"
                    placeholder="club@lpu.in"
                    value={clubForm.contact_email}
                    onChange={e => setClubForm({ ...clubForm, contact_email: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description & Mandate</label>
                <textarea
                  rows={3}
                  placeholder="Summarize the club's mission, regular events, and student volunteer opportunities..."
                  value={clubForm.description}
                  onChange={e => setClubForm({ ...clubForm, description: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddClubModal(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:text-slate-900 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingClub}
                  className="px-5 py-2 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-bold rounded-xl text-xs shadow-md transition"
                >
                  {submittingClub ? 'Registering...' : 'Confirm Registration'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}

