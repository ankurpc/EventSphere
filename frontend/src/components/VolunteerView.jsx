import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, Award, CheckCircle2, QrCode, FileText, Download,
  Send, Sparkles, Trophy, ChevronRight, MapPin, User, ShieldCheck, Video
} from 'lucide-react';
import api from '../services/api.js';
import InterviewsMeetingsPanel from './InterviewsMeetingsPanel.jsx';

export default function VolunteerView({ currentUser }) {
  const [activeTab, setActiveTab] = useState('events'); // 'events', 'schedule', 'passport', 'availability', 'leaderboard'
  const [events, setEvents] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [passport, setPassport] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  // Apply Modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedEventForApply, setSelectedEventForApply] = useState(null);
  const [applyForm, setApplyForm] = useState({ preferred_role_id: '', statement: '' });

  useEffect(() => {
    loadVolunteerData();
  }, [activeTab]);

  const loadVolunteerData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'events') {
        const res = await api.getEvents();
        if (res.success) setEvents(res.data);
      } else if (activeTab === 'schedule') {
        const res = await api.getVolunteerSchedule();
        if (res.success) setSchedule(res.data);
      } else if (activeTab === 'passport') {
        const res = await api.getVolunteerPassport();
        if (res.success) setPassport(res.data);
      } else if (activeTab === 'leaderboard') {
        const res = await api.getLeaderboard();
        if (res.success) setLeaderboard(res.data);
      }
    } catch (err) {
      console.error('Failed to load volunteer data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!applyForm.statement) {
      alert('Please enter a brief statement of interest');
      return;
    }
    try {
      const res = await api.applyToEvent(selectedEventForApply.id, applyForm);
      if (res.success) {
        alert('Application submitted successfully! Skills extracted for matching engine.');
        setShowApplyModal(false);
        setApplyForm({ preferred_role_id: '', statement: '' });
      }
    } catch (err) {
      alert('Application failed: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">

      {/* Profile & Passport Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="text-emerald-300 text-xs font-bold uppercase tracking-wider mb-1 flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>LPU Student Volunteer Portal</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">{currentUser?.full_name}</h1>
            <p className="text-emerald-100 text-xs mt-1">
              Registration No: <span className="font-mono font-bold text-white">{currentUser?.profile?.reg_no || '12109845'}</span> • School of Computer Science & Engineering
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <div className="bg-white/10 backdrop-blur px-4 py-2 rounded-xl text-center border border-white/10">
              <div className="text-xl font-black text-white">{currentUser?.profile?.total_verified_hours || 24.0}</div>
              <div className="text-[10px] text-emerald-200 uppercase font-bold">Verified Hours</div>
            </div>
            <div className="bg-white/10 backdrop-blur px-4 py-2 rounded-xl text-center border border-white/10">
              <div className="text-xl font-black text-amber-300">★ {currentUser?.profile?.average_rating || 4.8}</div>
              <div className="text-[10px] text-emerald-200 uppercase font-bold">Rating</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'events', label: 'Explore Events & Apply', icon: Calendar },
          { id: 'schedule', label: 'My Assigned Shifts & Check-In', icon: Clock },
          { id: 'interviews', label: 'Interviews & Meetings', icon: Video },
          { id: 'passport', label: 'Volunteer Passport & DL Slips', icon: Award },
          { id: 'leaderboard', label: 'Campus Leaderboard', icon: Trophy }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                isActive ? 'bg-orange-600 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* TAB 1: EXPLORE EVENTS & 1-CLICK APPLY                         */}
      {/* ============================================================== */}
      {activeTab === 'events' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-900">Open Volunteer Opportunities at LPU</h2>
            <span className="text-xs text-slate-500">{events.length} Events Available</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map(event => (
              <div key={event.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div className="p-5 space-y-3">
                  <div className="flex justify-between items-start">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800">
                      {event.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      📅 {new Date(event.start_date).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base">{event.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{event.description}</p>
                  
                  <div className="text-xs text-slate-500 flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{event.venue_name}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium">
                    Deadline: {new Date(event.registration_deadline).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedEventForApply(event);
                      setShowApplyModal(true);
                    }}
                    className="px-4 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold transition flex items-center space-x-1"
                  >
                    <span>Apply Now</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: MY SCHEDULE & LIVE CHECK-IN                            */}
      {/* ============================================================== */}
      {activeTab === 'schedule' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-900">Confirmed Shifts & Reporting Locations</h2>
            <span className="text-xs text-slate-500">{schedule.length} Shift(s) Assigned</span>
          </div>

          <div className="space-y-4">
            {schedule.map(item => (
              <div key={item.assignment_id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-orange-600">{item.event?.title}</span>
                    <h3 className="font-black text-lg text-slate-900 mt-0.5">{item.shift?.title}</h3>
                    <div className="text-xs text-slate-500 mt-1 flex items-center space-x-2">
                      <span>📍 {item.shift?.location || 'Auditorium Gate 1'}</span>
                      <span>•</span>
                      <span>⏰ {item.shift?.start_time && new Date(item.shift.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
                    item.status === 'CHECKED_IN' ? 'bg-emerald-100 text-emerald-800' :
                    item.status === 'CHECKED_OUT' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {item.status}
                  </span>
                </div>

                {/* Live Check-In Card */}
                <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-xl p-4 text-white flex flex-col sm:flex-row justify-between items-center gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <div className="text-xs text-orange-400 font-bold uppercase tracking-wider">Duty Check-In Pass</div>
                    <div className="font-mono text-sm font-bold tracking-widest text-slate-200">
                      TOKEN: LPU-{currentUser?.profile?.reg_no || '12109845'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Show this token or QR to your shift coordinator on-site for instant attendance check-in.
                    </div>
                  </div>
                  <div className="p-2 bg-white rounded-lg shadow">
                    <QrCode className="w-12 h-12 text-slate-900" />
                  </div>
                </div>

                {/* Matching Explanation Quote */}
                <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-100 italic">
                  <span className="font-bold text-slate-700 not-italic">Allocation Basis: </span>
                  "{item.explanation}"
                </div>
              </div>
            ))}

            {schedule.length === 0 && (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-2">
                <Clock className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="text-sm font-bold text-slate-700">No shifts assigned yet</div>
                <p className="text-xs text-slate-500">Apply to upcoming campus events to get matched to event shifts.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2B: INTERVIEWS & MEETINGS                                  */}
      {/* ============================================================== */}
      {activeTab === 'interviews' && (
        <InterviewsMeetingsPanel currentUser={currentUser} />
      )}

      {/* ============================================================== */}
      {/* TAB 3: VOLUNTEER PASSPORT & DL VERIFICATION SLIPS             */}
      {/* ============================================================== */}
      {activeTab === 'passport' && (
        <div className="space-y-6">
          
          {/* Badges Earned Strip */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Earned Performance & Punctuality Badges</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(passport?.badges || []).map(b => (
                <div key={b.id} className="p-3 rounded-lg bg-amber-50/60 border border-amber-200 text-xs space-y-1">
                  <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                    <Award className="w-4 h-4 text-amber-600" />
                    <span>{b.name}</span>
                  </div>
                  <p className="text-slate-600 text-[11px]">{b.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Verified Duty Records Table */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Official Duty Leave (DL) Verified Records</h3>
                <p className="text-xs text-slate-500">Cryptographically verifiable attendance records for submission to HOD / UMS</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Event Name</th>
                    <th className="py-2.5 px-3">Assigned Shift</th>
                    <th className="py-2.5 px-3">Verified Hours</th>
                    <th className="py-2.5 px-3">Verification Hash (SHA-256)</th>
                    <th className="py-2.5 px-3 text-right">Official Slip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {passport?.verified_duties?.map(d => (
                    <tr key={d.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-3 font-semibold text-slate-900">{d.event_title}</td>
                      <td className="py-3 px-3 text-slate-600">{d.shift_title}</td>
                      <td className="py-3 px-3 font-bold text-emerald-600">{d.verified_hours} hrs</td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                        {d.verification_hash.substring(0, 16)}...
                      </td>
                      <td className="py-3 px-3 text-right">
                        <a
                          href={d.slip_pdf_url}
                          target="_blank"
                          className="inline-flex items-center space-x-1 px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded text-xs transition"
                        >
                          <Download className="w-3 h-3" />
                          <span>PDF Slip</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: CAMPUS LEADERBOARD                                      */}
      {/* ============================================================== */}
      {activeTab === 'leaderboard' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>LPU Volunteer Honor Roll</span>
              </h3>
              <p className="text-xs text-slate-500">Recognizing university-wide service hours and operational excellence</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">LPU Reg No</th>
                  <th className="py-2.5 px-3">Verified Hours</th>
                  <th className="py-2.5 px-3">Rating</th>
                  <th className="py-2.5 px-3">Badges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((v, idx) => (
                  <tr key={v.profile_id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3 font-black text-slate-800">#{idx + 1}</td>
                    <td className="py-3 px-3 font-bold text-slate-900">{v.name}</td>
                    <td className="py-3 px-3 font-mono text-slate-500">{v.reg_no}</td>
                    <td className="py-3 px-3 font-black text-emerald-600">{v.total_hours} hrs</td>
                    <td className="py-3 px-3 font-bold text-amber-600">★ {v.rating}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center space-x-1">
                        {v.badges?.map(b => (
                          <span key={b.id} className="text-[10px] bg-purple-100 text-purple-800 font-bold px-1.5 py-0.5 rounded">
                            {b.name}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Application Submission Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Apply for Volunteer Workforce</h3>
            <p className="text-xs text-slate-500">Event: {selectedEventForApply?.title}</p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Statement of Interest & Experience</label>
                <textarea
                  rows={4}
                  placeholder="Detail your relevant skills (e.g. stage audio, registration desk, VIP protocol, first aid)..."
                  value={applyForm.statement}
                  onChange={e => setApplyForm({ ...applyForm, statement: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-orange-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  ✨ EventSphere Assistive AI will extract normalized skills from this text for matching.
                </span>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button onClick={() => setShowApplyModal(false)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
              <button
                onClick={handleApply}
                className="px-4 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold transition"
              >
                Submit Application
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

