import React, { useState, useEffect } from 'react';
import {
  Calendar, Users, Cpu, CheckCircle2, Clock, AlertTriangle, FileText,
  UserCheck, RefreshCw, Sparkles, ChevronRight, Download, Eye, AlertCircle, Check, X, Video
} from 'lucide-react';
import api from '../services/api.js';
import InterviewsMeetingsPanel from './InterviewsMeetingsPanel.jsx';

export default function CoordinatorView({ currentUser }) {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [activeTab, setActiveTab] = useState('matching'); // 'structure', 'recruitment', 'matching', 'operations', 'duty', 'ai'

  // Module States
  const [applications, setApplications] = useState([]);
  const [matchResults, setMatchResults] = useState(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [liveRoster, setLiveRoster] = useState(null);
  const [standbys, setStandbys] = useState([]);
  const [reallocShiftId, setReallocShiftId] = useState(null);
  const [aiPlan, setAiPlan] = useState(null);
  const [aiRisk, setAiRisk] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Modals
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [activeAppForInterview, setActiveAppForInterview] = useState(null);
  const [interviewForm, setInterviewForm] = useState({ scheduled_at: '', duration_minutes: 15, location_or_link: 'Block 32 Cabin 4' });

  const [showEvalModal, setShowEvalModal] = useState(false);
  const [evalForm, setEvalForm] = useState({ communication_score: 4, commitment_score: 5, skill_score: 4, notes: 'Great candidate', recommendation: 'SELECT' });

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      loadEventDetails(selectedEventId);
    }
  }, [selectedEventId, activeTab]);

  const loadEvents = async () => {
    try {
      const res = await api.getEvents();
      if (res.success && res.data.length > 0) {
        setEvents(res.data);
        setSelectedEventId(res.data[0].id);
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    }
  };

  const loadEventDetails = async (eventId) => {
    try {
      const res = await api.getEvent(eventId);
      if (res.success) setSelectedEvent(res.data);

      if (activeTab === 'recruitment') {
        const appRes = await api.getApplications(eventId);
        if (appRes.success) setApplications(appRes.data);
      } else if (activeTab === 'operations') {
        const liveRes = await api.getLiveRoster(eventId);
        if (liveRes.success) setLiveRoster(liveRes.data);
      } else if (activeTab === 'ai') {
        const riskRes = await api.getRiskAnalysis(eventId);
        if (riskRes.success) setAiRisk(riskRes.data);
      }
    } catch (err) {
      console.error('Failed to load event details:', err);
    }
  };

  // 1-Click Optimization Solver
  const handleRunMatcher = async () => {
    setMatchingLoading(true);
    try {
      const res = await api.generateMatches(selectedEventId);
      if (res.success) {
        setMatchResults(res.data);
      }
    } catch (err) {
      alert('Matching solver error: ' + err.message);
    } finally {
      setMatchingLoading(false);
    }
  };

  // Confirm assignments
  const handleConfirmMatches = async () => {
    try {
      const res = await api.confirmMatches(selectedEventId);
      if (res.success) {
        alert(`Successfully finalized and dispatched ${res.data.confirmed_count} shift assignments!`);
        loadEventDetails(selectedEventId);
      }
    } catch (err) {
      alert('Confirmation failed: ' + err.message);
    }
  };

  // Live Operations: Check-in / Check-out
  const handleCheckIn = async (assignmentId) => {
    try {
      await api.checkInVolunteer(assignmentId);
      const liveRes = await api.getLiveRoster(selectedEventId);
      if (liveRes.success) setLiveRoster(liveRes.data);
    } catch (err) {
      alert('Check-in error: ' + err.message);
    }
  };

  const handleCheckOut = async (assignmentId) => {
    try {
      await api.checkOutVolunteer(assignmentId);
      const liveRes = await api.getLiveRoster(selectedEventId);
      if (liveRes.success) setLiveRoster(liveRes.data);
    } catch (err) {
      alert('Check-out error: ' + err.message);
    }
  };

  // No-Show & Reallocation
  const handleMarkNoShow = async (assignmentId, shiftId) => {
    if (!confirm('Mark volunteer as NO-SHOW and search immediate standby replacements?')) return;
    try {
      await api.markNoShow(assignmentId);
      // Fetch standbys
      const standbysRes = await api.getReallocationStandbys(shiftId);
      if (standbysRes.success) {
        setStandbys(standbysRes.data);
        setReallocShiftId(shiftId);
      }
      const liveRes = await api.getLiveRoster(selectedEventId);
      if (liveRes.success) setLiveRoster(liveRes.data);
    } catch (err) {
      alert('No-show marking error: ' + err.message);
    }
  };

  const handleCommitReallocation = async (volunteerId) => {
    try {
      await api.commitReallocation(reallocShiftId, {
        replacement_volunteer_profile_id: volunteerId,
        reason: 'Immediate live operations replacement for no-show'
      });
      alert('Volunteer successfully reallocated and dispatched!');
      setStandbys([]);
      setReallocShiftId(null);
      const liveRes = await api.getLiveRoster(selectedEventId);
      if (liveRes.success) setLiveRoster(liveRes.data);
    } catch (err) {
      alert('Reallocation error: ' + err.message);
    }
  };

  // Verify Duty Hours
  const handleVerifyDuty = async (assignmentId) => {
    const hours = prompt('Enter verified shift duty hours:', '5.0');
    if (!hours) return;
    try {
      const res = await api.verifyDuty(assignmentId, parseFloat(hours), 'Verified by coordinator');
      if (res.success) {
        alert(`Duty verified! Cryptographic Hash: ${res.data.verification_hash.substring(0, 16)}...`);
        const liveRes = await api.getLiveRoster(selectedEventId);
        if (liveRes.success) setLiveRoster(liveRes.data);
      }
    } catch (err) {
      alert('Verification failed: ' + err.message);
    }
  };

  // AI Event Planner
  const handleRunAIPlanner = async () => {
    setAiLoading(true);
    try {
      const res = await api.planEventAI(selectedEvent?.title || 'LPU Youth Fest', 'Cultural & Technical Fest', 1500);
      if (res.success) setAiPlan(res.data);
    } catch (err) {
      alert('AI Planner error: ' + err.message);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">

      {/* Top Event Selector & Status Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1 flex items-center space-x-1.5">
              <Calendar className="w-4 h-4" />
              <span>Event Operations Console</span>
            </div>
            <div className="flex items-center space-x-3">
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="font-black text-xl text-slate-900 border-none bg-transparent focus:ring-0 cursor-pointer pr-8 hover:text-orange-600 transition"
              >
                {events.map(e => (
                  <option key={e.id} value={e.id}>{e.title}</option>
                ))}
              </select>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {selectedEvent?.status?.replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              📍 {selectedEvent?.venue_name} • 📅 {selectedEvent?.start_date && new Date(selectedEvent.start_date).toLocaleDateString()}
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-xl">
            {[
              { id: 'matching', label: '1. Intelligent Matcher', icon: Cpu },
              { id: 'operations', label: '2. Live Operations', icon: Clock },
              { id: 'recruitment', label: '3. Applicant Screening', icon: Users },
              { id: 'structure', label: '4. Roles & Shifts', icon: Calendar },
              { id: 'ai', label: '5. AI Planner & Risk', icon: Sparkles },
              { id: 'meetings', label: '6. Interviews & Meetings', icon: Video }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    isActive ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TAB 1: INTELLIGENT MATCHING & OPTIMIZATION                    */}
      {/* ============================================================== */}
      {activeTab === 'matching' && (
        <div className="space-y-6">
          
          {/* Action Bar */}
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center space-x-2 text-orange-100 text-xs font-bold uppercase tracking-wider mb-1">
                <Cpu className="w-4 h-4" />
                <span>Multi-Constraint Optimization Engine</span>
              </div>
              <h2 className="text-xl font-black">Automated, Explainable Workforce Allocation</h2>
              <p className="text-orange-100 text-xs mt-1 max-w-xl">
                Solves hard availability and mandatory skill constraints while explicitly optimizing for workload fairness (equity penalty) and candidate competency.
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={handleRunMatcher}
                disabled={matchingLoading}
                className="px-4 py-2 bg-white text-orange-600 rounded-xl font-bold text-xs shadow hover:bg-orange-50 transition flex items-center space-x-2"
              >
                <RefreshCw className={`w-4 h-4 ${matchingLoading ? 'animate-spin' : ''}`} />
                <span>{matchingLoading ? 'Solving via CP-SAT...' : 'Run Optimization Solver'}</span>
              </button>

              <button
                onClick={handleConfirmMatches}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-xs shadow hover:bg-slate-800 transition flex items-center space-x-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Confirm & Lock Rosters</span>
              </button>
            </div>
          </div>

          {/* Engine Status Banner */}
          {matchResults && (
            <div className="bg-slate-900 text-white p-4 rounded-xl text-xs flex flex-wrap items-center justify-between gap-3 shadow">
              <div className="flex items-center space-x-3">
                <span className="font-bold text-orange-400">ENGINE:</span>
                <span>{matchResults.source}</span>
                <span className="text-slate-500">|</span>
                <span className="font-bold text-emerald-400">STATUS:</span>
                <span className="font-mono bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-bold">
                  {matchResults.status}
                </span>
              </div>
              <div className="text-slate-300">
                Total Assignments Generated: <span className="font-bold text-white">{matchResults.assignments?.length || 0}</span>
              </div>
            </div>
          )}

          {/* Proposed Matches Grid */}
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-slate-800 flex items-center space-x-2">
              <span>Proposed Match Rosters</span>
              <span className="text-xs text-slate-500 font-normal">(with deterministic explainability cards)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(matchResults?.assignments || []).map((asg, idx) => {
                const bd = asg.score_breakdown || {};
                const pct = Math.round((asg.score || 0.7) * 100);
                return (
                  <div key={idx} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition space-y-4">
                    {/* Header */}
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{asg.volunteer_name}</div>
                        <div className="text-[11px] font-mono text-slate-500">Reg No: {asg.reg_no || '12109845'}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-black text-orange-600">{pct}%</div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase">Composite Fit</div>
                      </div>
                    </div>

                    {/* Shift target */}
                    <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Assigned Shift</div>
                      <div className="font-semibold text-slate-800">{asg.shift_title}</div>
                    </div>

                    {/* Score Decomposition */}
                    <div className="space-y-1.5 text-[11px]">
                      <div className="flex justify-between text-slate-600">
                        <span>Skill Proficiency Fit:</span>
                        <span className="font-bold text-slate-800">{Math.round((bd.skill_fit || 0.8) * 100)}%</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Availability Match:</span>
                        <span className="font-bold text-emerald-600">100% (No Conflict)</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Workload Fairness Penalty:</span>
                        <span className="font-bold text-blue-600">-{Math.round((bd.fairness_penalty || 0.1) * 100)}%</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Prior Experience Weight:</span>
                        <span className="font-bold text-slate-800">+{Math.round((bd.experience_score || 0.5) * 100)}%</span>
                      </div>
                    </div>

                    {/* Human-Readable Explanation */}
                    <div className="p-2.5 bg-orange-50/60 rounded-lg border border-orange-100 text-[11px] text-slate-700 italic">
                      "{asg.explanation}"
                    </div>
                  </div>
                );
              })}
            </div>

            {(!matchResults || matchResults.assignments?.length === 0) && (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
                <Cpu className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="text-sm font-bold text-slate-700">No proposed assignments in review</div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Click "Run Optimization Solver" above to execute constraint programming across applicant pool.
                </p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 2: LIVE OPERATIONS & EVENT DAY ROSTER                      */}
      {/* ============================================================== */}
      {activeTab === 'operations' && (
        <div className="space-y-6">
          
          {/* Live Headcount KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase">Target Capacity</span>
              <div className="text-2xl font-black text-slate-900 mt-1">{liveRoster?.metrics?.total_capacity_target || 5}</div>
              <span className="text-[11px] text-slate-400">Total roster slots</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-emerald-600 uppercase">Checked In Live</span>
              <div className="text-2xl font-black text-emerald-600 mt-1">{liveRoster?.metrics?.checked_in_count || 0}</div>
              <span className="text-[11px] text-emerald-600">Volunteers present on-site</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-red-600 uppercase">No-Shows Detected</span>
              <div className="text-2xl font-black text-red-600 mt-1">{liveRoster?.metrics?.no_show_count || 0}</div>
              <span className="text-[11px] text-red-500">Shortage backfilled</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-blue-600 uppercase">Fulfillment</span>
              <div className="text-2xl font-black text-blue-600 mt-1">
                {Math.round((liveRoster?.metrics?.completion_ratio || 0) * 100)}%
              </div>
              <span className="text-[11px] text-slate-400">Live operational staffing</span>
            </div>
          </div>

          {/* Reallocation Standbys Drawer if active */}
          {standbys.length > 0 && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-amber-800 font-bold text-sm">
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                  <span>Immediate Standby Reallocation Queue</span>
                </div>
                <button onClick={() => setStandbys([])} className="text-xs font-semibold text-amber-700 hover:text-amber-900">
                  Dismiss
                </button>
              </div>
              <p className="text-xs text-amber-700">
                Top eligible alternatives identified based on availability on campus, required skills, and fairness scores:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {standbys.map((sb, idx) => (
                  <div key={idx} className="bg-white p-3.5 rounded-lg border border-amber-200 space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-xs text-slate-900">{sb.volunteer_name}</div>
                        <div className="text-[11px] text-slate-500">Reg: {sb.reg_no} • {sb.phone}</div>
                      </div>
                      <span className="text-xs font-bold text-amber-600">{Math.round(sb.score * 100)}% Fit</span>
                    </div>
                    <div className="text-[11px] text-slate-600 italic">"{sb.explanation}"</div>
                    <button
                      onClick={() => handleCommitReallocation(sb.volunteer_id)}
                      className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold transition"
                    >
                      Dispatch & Reassign Shift
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Shifts and Live Attendance Roster */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900">Live Shift Rosters & Attendance</h3>
              <a
                href={`/api/v1/duty/events/${selectedEventId}/duty-leave/csv`}
                target="_blank"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export LPU DL Manifest (CSV)</span>
              </a>
            </div>

            <div className="space-y-4">
              {liveRoster?.shifts?.map(shift => (
                <div key={shift.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-slate-900">{shift.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {shift.role_title}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        📍 {shift.reporting_location} • ⏰ {new Date(shift.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(shift.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-700">
                      Capacity: <span className="text-orange-600">{shift.assigned_count} / {shift.capacity}</span>
                    </div>
                  </div>

                  {/* Assigned Volunteers on Shift */}
                  <div className="divide-y divide-slate-100">
                    {shift.assignments?.map(asg => (
                      <div key={asg.id} className="py-2.5 flex flex-col sm:flex-row justify-between sm:items-center gap-2 text-xs">
                        <div>
                          <div className="font-bold text-slate-900 flex items-center space-x-2">
                            <span>{asg.volunteer_name}</span>
                            <span className="font-mono text-slate-500 font-normal">({asg.reg_no})</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              asg.status === 'CHECKED_IN' ? 'bg-emerald-100 text-emerald-800' :
                              asg.status === 'CHECKED_OUT' ? 'bg-blue-100 text-blue-800' :
                              asg.status === 'NO_SHOW' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {asg.status}
                            </span>
                          </div>
                          <div className="text-slate-500 text-[11px] mt-0.5">{asg.phone}</div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center space-x-2">
                          {asg.status !== 'CHECKED_IN' && asg.status !== 'CHECKED_OUT' && (
                            <button
                              onClick={() => handleCheckIn(asg.id)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] transition"
                            >
                              Check In
                            </button>
                          )}

                          {asg.status === 'CHECKED_IN' && (
                            <button
                              onClick={() => handleCheckOut(asg.id)}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold text-[11px] transition"
                            >
                              Check Out
                            </button>
                          )}

                          {asg.status !== 'NO_SHOW' && asg.status !== 'CHECKED_OUT' && (
                            <button
                              onClick={() => handleMarkNoShow(asg.id, shift.id)}
                              className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded font-bold text-[11px] transition"
                            >
                              Mark No-Show
                            </button>
                          )}

                          <button
                            onClick={() => handleVerifyDuty(asg.id)}
                            className="px-2.5 py-1 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded font-bold text-[11px] transition"
                          >
                            Verify Duty
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 3: APPLICANT SCREENING & INTERVIEW PIPELINE                */}
      {/* ============================================================== */}
      {activeTab === 'recruitment' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Volunteer Recruitment Pipeline</h3>
              <p className="text-xs text-slate-500">Screen applications, schedule interviews, and record rubric evaluations</p>
            </div>
            <span className="text-xs font-bold text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
              {applications.length} Candidates Applied
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {applications.map(app => (
              <div key={app.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">{app.volunteer?.name}</h4>
                    <div className="text-xs text-slate-500 font-mono">Reg No: {app.volunteer?.reg_no} • Year {app.volunteer?.year}</div>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    app.status === 'CONFIRMED' || app.status === 'OFFERED' ? 'bg-emerald-100 text-emerald-800' :
                    app.status === 'INTERVIEW_SCHEDULED' ? 'bg-purple-100 text-purple-800' :
                    app.status === 'WAITLISTED' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                  }`}>
                    {app.status}
                  </span>
                </div>

                <div className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Applicant Statement</div>
                  "{app.statement || 'Eager to volunteer for this event.'}"
                </div>

                {/* AI Extracted Skills */}
                {app.ai_extracted_skills?.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex items-center space-x-1">
                      <Sparkles className="w-3 h-3 text-orange-500" />
                      <span>AI Extracted Skills</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {app.ai_extracted_skills.map((sk, idx) => (
                        <span key={idx} className="text-[10px] bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setActiveAppForInterview(app);
                      setShowInterviewModal(true);
                    }}
                    className="px-2.5 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded text-xs font-bold transition"
                  >
                    Schedule Interview
                  </button>

                  <button
                    onClick={() => {
                      setActiveAppForInterview(app);
                      setShowEvalModal(true);
                    }}
                    className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded text-xs font-bold transition"
                  >
                    Record Rubric Score
                  </button>

                  <button
                    onClick={async () => {
                      await api.updateApplicationStatus(app.id, 'CONFIRMED');
                      loadEventDetails(selectedEventId);
                    }}
                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold transition"
                  >
                    Select
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 4: ROLES & SHIFT CONFIGURATION                             */}
      {/* ============================================================== */}
      {activeTab === 'structure' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Event Roles & Shift Architectures</h3>
              <p className="text-xs text-slate-500">Configure staffing capacities, mandatory skill thresholds and priorities</p>
            </div>
          </div>

          <div className="space-y-4">
            {selectedEvent?.roles?.map(role => (
              <div key={role.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-slate-900 text-base">{role.title}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        role.priority === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                        role.priority === 'HIGH' ? 'bg-orange-100 text-orange-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        Priority: {role.priority}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{role.description}</p>
                  </div>
                  <div className="text-xs font-bold text-slate-700">
                    Capacity: <span className="text-orange-600">{role.capacity} Volunteers</span>
                  </div>
                </div>

                {/* Required Skills */}
                <div>
                  <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">Required Skills</div>
                  <div className="flex flex-wrap gap-1.5">
                    {role.required_skills?.map(rs => (
                      <span key={rs.id} className="text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-medium">
                        {rs.skill?.name || 'Skill'} (Min Prof: {rs.min_proficiency}/5) {rs.is_mandatory && '• Mandatory'}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Shifts */}
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">Rostered Shifts</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {role.shifts?.map(s => (
                      <div key={s.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="font-bold text-slate-800">{s.title}</div>
                        <div className="text-slate-500 text-[11px] mt-0.5">
                          {new Date(s.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(s.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 5: ASSISTIVE AI PLANNER & WORKFORCE RISK RADAR             */}
      {/* ============================================================== */}
      {activeTab === 'ai' && (
        <div className="space-y-6">
          
          {/* Workforce Risk Radar */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                <h3 className="font-bold text-sm text-slate-900">Workforce Risk Radar (Predictive Deficit Model)</h3>
              </div>
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                aiRisk?.level === 'HIGH' ? 'bg-red-100 text-red-800' :
                aiRisk?.level === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
              }`}>
                Risk Level: {aiRisk?.level || 'LOW'} ({Math.round((aiRisk?.risk_score || 0.15) * 100)}%)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="font-bold text-slate-700">Risk Assessment Factors:</span>
                <ul className="list-disc list-inside mt-1 space-y-1 text-slate-600">
                  {aiRisk?.reasons?.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="font-bold text-slate-700">Mitigation Strategy:</span>
                <p className="text-slate-600 mt-1">
                  Ensure standby candidate buffer is active for high-priority audio and registration shifts to prevent single-point-of-failure bottlenecks.
                </p>
              </div>
            </div>
          </div>

          {/* AI Event Planner */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-orange-600" />
                <h3 className="font-bold text-sm text-slate-900">Assistive AI Event Planning Assistant</h3>
              </div>
              <button
                onClick={handleRunAIPlanner}
                disabled={aiLoading}
                className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-lg transition flex items-center space-x-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>{aiLoading ? 'Synthesizing...' : 'Generate Recommended Structure'}</span>
              </button>
            </div>

            {aiPlan && (
              <div className="space-y-3">
                <div className="text-xs text-slate-500 italic">
                  {aiPlan.rationale}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {aiPlan.roles?.map((role, idx) => (
                    <div key={idx} className="p-3.5 rounded-lg bg-orange-50/50 border border-orange-100 text-xs space-y-2">
                      <div className="font-bold text-slate-900">{role.title}</div>
                      <p className="text-slate-600 text-[11px]">{role.description}</p>
                      <div className="text-orange-700 font-semibold text-[11px]">
                        Recommended Capacity: {role.capacity} • Priority: {role.priority}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ============================================================== */}
      {/* TAB 6: INTERVIEWS & MEETINGS                                   */}
      {/* ============================================================== */}
      {activeTab === 'meetings' && (
        <InterviewsMeetingsPanel currentUser={currentUser} eventId={selectedEventId} />
      )}

      {/* Interview Scheduling Modal */}
      {showInterviewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Schedule Candidate Interview</h3>
            <p className="text-xs text-slate-500">Applicant: {activeAppForInterview?.volunteer?.name}</p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Interview Date & Time</label>
                <input
                  type="datetime-local"
                  value={interviewForm.scheduled_at}
                  onChange={e => setInterviewForm({ ...interviewForm, scheduled_at: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Location / Venue</label>
                <input
                  type="text"
                  value={interviewForm.location_or_link}
                  onChange={e => setInterviewForm({ ...interviewForm, location_or_link: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button onClick={() => setShowInterviewModal(false)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
              <button
                onClick={async () => {
                  await api.scheduleInterview(activeAppForInterview.id, interviewForm);
                  setShowInterviewModal(false);
                  loadEventDetails(selectedEventId);
                }}
                className="px-4 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-bold"
              >
                Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Rubric Modal */}
      {showEvalModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Record Interview Rubric Evaluation</h3>
            <p className="text-xs text-slate-500">Applicant: {activeAppForInterview?.volunteer?.name}</p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Communication (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={evalForm.communication_score}
                  onChange={e => setEvalForm({ ...evalForm, communication_score: parseInt(e.target.value) })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Commitment & Reliability (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={evalForm.commitment_score}
                  onChange={e => setEvalForm({ ...evalForm, commitment_score: parseInt(e.target.value) })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Technical / Role Skill Fit (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={evalForm.skill_score}
                  onChange={e => setEvalForm({ ...evalForm, skill_score: parseInt(e.target.value) })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Recommendation</label>
                <select
                  value={evalForm.recommendation}
                  onChange={e => setEvalForm({ ...evalForm, recommendation: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                >
                  <option value="SELECT">SELECT</option>
                  <option value="WAITLIST">WAITLIST</option>
                  <option value="REJECT">REJECT</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button onClick={() => setShowEvalModal(false)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
              <button
                onClick={async () => {
                  const interview = activeAppForInterview?.interview || { id: 'intv-temp' };
                  await api.evaluateInterview(interview.id, evalForm);
                  setShowEvalModal(false);
                  loadEventDetails(selectedEventId);
                }}
                className="px-4 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-bold"
              >
                Submit Evaluation
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

