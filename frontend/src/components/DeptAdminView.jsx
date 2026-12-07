import React, { useState, useEffect } from 'react';
import { Calendar, Users, Clock, Award, CheckCircle2, ChevronRight, UserPlus, Sparkles, Video, Building2 } from 'lucide-react';
import api from '../services/api.js';
import InterviewsMeetingsPanel from './InterviewsMeetingsPanel.jsx';

export default function DeptAdminView({ currentUser }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'meetings'
  const [events, setEvents] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeptData();
  }, []);

  const loadDeptData = async () => {
    setLoading(true);
    try {
      const [evtRes, leadRes] = await Promise.all([
        api.getEvents({ department_id: 'dept-scse' }),
        api.getLeaderboard()
      ]);
      if (evtRes.success) setEvents(evtRes.data);
      if (leadRes.success) setLeaderboard(leadRes.data);
    } catch (err) {
      console.error('Failed to load dept data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="text-blue-300 text-xs font-bold uppercase tracking-wider mb-1">
              Dean / School Head Portal
            </div>
            <h1 className="text-2xl font-black tracking-tight">School of Computer Science & Engineering (SCSE)</h1>
            <p className="text-blue-100 text-sm mt-1 max-w-2xl">
              Coordinating technical workshops, hackathons, departmental symposiums, and review meetings.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 bg-white/10 backdrop-blur rounded-lg text-xs font-semibold text-blue-100 border border-white/10">
              Department Code: SCSE
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'overview' ? 'bg-blue-700 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Department Events & Volunteers</span>
        </button>
        <button
          onClick={() => setActiveTab('meetings')}
          className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'meetings' ? 'bg-blue-700 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Dean Meetings & Interviews</span>
        </button>
      </div>

      {activeTab === 'meetings' ? (
        <InterviewsMeetingsPanel currentUser={currentUser} />
      ) : (
        <>

      {/* Events Managed by this Department */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">Department Events & Staffing Quotas</h2>
            <p className="text-xs text-slate-500">Events organized and coordinated by SCSE</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map(event => (
            <div key={event.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-2 ${
                    event.status === 'STAFFING_FINALIZED' ? 'bg-emerald-100 text-emerald-800' :
                    event.status === 'RECRUITMENT_OPEN' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {event.status.replace('_', ' ')}
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">{event.title}</h3>
                </div>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2">{event.description}</p>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>📍 {event.venue_name}</span>
                <span>📅 {new Date(event.start_date).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Department Volunteer Pool Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Department Registered Student Volunteers</h2>
            <p className="text-xs text-slate-500">Students with verified skills and duty hours under SCSE</p>
          </div>
          <span className="text-xs text-blue-700 font-bold bg-blue-50 px-2.5 py-1 rounded-full">
            {leaderboard.length} Verified Volunteers
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">LPU Reg No</th>
                <th className="py-2.5 px-3">Total Verified Hours</th>
                <th className="py-2.5 px-3">Events Done</th>
                <th className="py-2.5 px-3">Rating</th>
                <th className="py-2.5 px-3">Badges Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaderboard.map(v => (
                <tr key={v.profile_id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-3 font-semibold text-slate-900">{v.name}</td>
                  <td className="py-3 px-3 font-mono text-slate-600">{v.reg_no}</td>
                  <td className="py-3 px-3 font-bold text-emerald-600">{v.total_hours} hrs</td>
                  <td className="py-3 px-3 font-medium text-slate-700">{v.events_completed}</td>
                  <td className="py-3 px-3 font-semibold text-amber-600">★ {v.rating}</td>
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
        </>
      )}

    </div>
  );
}

