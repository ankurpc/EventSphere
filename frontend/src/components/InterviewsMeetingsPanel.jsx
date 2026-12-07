import React, { useState, useEffect } from 'react';
import {
  Video, Calendar, Clock, MapPin, Users, Plus, CheckCircle2,
  XCircle, MessageSquare, Award, Sparkles, UserCheck, FileText, X
} from 'lucide-react';
import api from '../services/api.js';

const ROLE_LABELS = {
  VOLUNTEER: 'Students',
  EVENT_COORDINATOR: 'Coordinators',
  DEPT_ADMIN: 'Deans',
  SUPER_ADMIN: 'Authorities'
};

const MEETING_TYPES = [
  { id: 'VOLUNTEER_BRIEFING', label: 'Volunteer Briefing' },
  { id: 'COORDINATOR_SYNC', label: 'Coordinator Sync' },
  { id: 'DEAN_REVIEW', label: 'Dean Review Panel' },
  { id: 'AUTHORITY_COUNCIL', label: 'Authorities & DSO Council' },
  { id: 'ONE_ON_ONE', label: '1-on-1 Consultation' }
];

export default function InterviewsMeetingsPanel({ currentUser, eventId = '' }) {
  const [section, setSection] = useState('meetings'); // 'meetings' | 'interviews'
  const [meetings, setMeetings] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Schedule Meeting Modal
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    title: '',
    meeting_type: currentUser?.role === 'VOLUNTEER' ? 'ONE_ON_ONE' : 'COORDINATOR_SYNC',
    event_id: eventId || '',
    scheduled_at: '',
    duration_minutes: 30,
    location_or_link: 'Block 32 Seminar Hall / Google Meet',
    agenda: '',
    target_roles: currentUser?.role === 'VOLUNTEER'
      ? ['EVENT_COORDINATOR', 'VOLUNTEER']
      : ['VOLUNTEER', 'EVENT_COORDINATOR', 'DEPT_ADMIN', 'SUPER_ADMIN']
  });

  // Direct Interview Scheduling Modal (for Coordinator / Dean / Authorities)
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [selectedIntvEventId, setSelectedIntvEventId] = useState(eventId || '');
  const [eventApps, setEventApps] = useState([]);
  const [interviewForm, setInterviewForm] = useState({
    application_id: '',
    scheduled_at: '',
    duration_minutes: 15,
    location_or_link: 'Block 32 Interview Cabin 4'
  });

  // Rubric Modal
  const [evalTarget, setEvalTarget] = useState(null);
  const [evalForm, setEvalForm] = useState({
    communication_score: 4,
    commitment_score: 5,
    skill_score: 4,
    notes: 'Strong candidate',
    recommendation: 'SELECT'
  });

  // Minutes Modal
  const [notesTarget, setNotesTarget] = useState(null);
  const [minutesText, setMinutesText] = useState('');

  const isStaff = ['SUPER_ADMIN', 'DEPT_ADMIN', 'EVENT_COORDINATOR'].includes(currentUser?.role);

  useEffect(() => {
    loadData();
  }, [eventId, currentUser?.role]);

  useEffect(() => {
    if (showInterviewModal && isStaff && selectedIntvEventId) {
      api.getApplications(selectedIntvEventId)
        .then(res => {
          if (res.success) {
            setEventApps(res.data || []);
            if (res.data?.length > 0) {
              setInterviewForm(f => ({ ...f, application_id: res.data[0].id }));
            } else {
              setInterviewForm(f => ({ ...f, application_id: '' }));
            }
          }
        })
        .catch(() => {});
    }
  }, [showInterviewModal, selectedIntvEventId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = eventId ? { event_id: eventId } : {};
      const [mtgRes, intvRes, evtRes] = await Promise.all([
        api.getMeetings(params),
        api.getInterviews(params),
        api.getEvents()
      ]);
      if (mtgRes.success) setMeetings(mtgRes.data || []);
      if (intvRes.success) setInterviews(intvRes.data || []);
      if (evtRes.success) {
        setEvents(evtRes.data || []);
        if (!selectedIntvEventId && evtRes.data?.length > 0) {
          setSelectedIntvEventId(evtRes.data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load interviews & meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTargetRole = (roleId) => {
    setMeetingForm(prev => {
      const exists = prev.target_roles.includes(roleId);
      const next = exists
        ? prev.target_roles.filter(r => r !== roleId)
        : [...prev.target_roles, roleId];
      return { ...prev, target_roles: next.length > 0 ? next : [roleId] };
    });
  };

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    if (!meetingForm.title || !meetingForm.scheduled_at) {
      alert('Please enter meeting title and date/time.');
      return;
    }
    try {
      const res = await api.createMeeting(meetingForm);
      if (res.success) {
        setShowMeetingModal(false);
        setMeetingForm({
          ...meetingForm,
          title: '',
          scheduled_at: '',
          agenda: ''
        });
        loadData();
      }
    } catch (err) {
      alert('Failed to schedule meeting: ' + err.message);
    }
  };

  const handleRSVP = async (meetingId, status) => {
    try {
      await api.rsvpMeeting(meetingId, status);
      loadData();
    } catch (err) {
      alert('RSVP failed: ' + err.message);
    }
  };

  const handleUpdateMeetingStatus = async (meetingId, status) => {
    try {
      await api.updateMeetingStatus(meetingId, { status });
      loadData();
    } catch (err) {
      alert('Update failed: ' + err.message);
    }
  };

  const handleSaveMinutes = async () => {
    if (!notesTarget) return;
    try {
      await api.updateMeetingStatus(notesTarget.id, {
        status: 'COMPLETED',
        notes: minutesText
      });
      setNotesTarget(null);
      setMinutesText('');
      loadData();
    } catch (err) {
      alert('Failed to save notes: ' + err.message);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewForm.application_id || !interviewForm.scheduled_at) {
      alert('Please select an applicant and interview date/time.');
      return;
    }
    try {
      await api.scheduleDirectInterview(interviewForm);
      setShowInterviewModal(false);
      loadData();
    } catch (err) {
      alert('Failed to schedule interview: ' + err.message);
    }
  };

  const handleSubmitEvaluation = async () => {
    if (!evalTarget) return;
    try {
      await api.evaluateInterview(evalTarget.id, evalForm);
      setEvalTarget(null);
      loadData();
    } catch (err) {
      alert('Failed to record evaluation: ' + err.message);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white shadow-md flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
            <Video className="w-4 h-4" />
            <span>Campus Coordination & Screening Hub</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black">Interviews & Operational Meetings</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {isStaff
              ? 'Schedule event briefings, dean reviews, authority councils, and volunteer screening interviews.'
              : 'View your upcoming interview slots, RSVP to event briefings, or request a sync meeting.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowMeetingModal(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold shadow flex items-center space-x-1.5 transition"
          >
            <Plus className="w-4 h-4" />
            <span>{isStaff ? 'Schedule Meeting' : 'Request Meeting'}</span>
          </button>

          {isStaff && (
            <button
              onClick={() => setShowInterviewModal(true)}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 backdrop-blur text-white text-xs font-bold border border-white/20 flex items-center space-x-1.5 transition"
            >
              <UserCheck className="w-4 h-4 text-emerald-300" />
              <span>Schedule Interview</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setSection('meetings')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 transition ${
            section === 'meetings'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Meetings & Briefings</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${section === 'meetings' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {meetings.length}
          </span>
        </button>

        <button
          onClick={() => setSection('interviews')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 transition ${
            section === 'interviews'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Candidate Interviews</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${section === 'interviews' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {interviews.length}
          </span>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-orange-600"></div>
        </div>
      ) : section === 'meetings' ? (
        /* ============================================================== */
        /* MEETINGS LIST                                                  */
        /* ============================================================== */
        <div className="space-y-4">
          {meetings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <Video className="w-9 h-9 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-800">No meetings scheduled yet</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click "{isStaff ? 'Schedule Meeting' : 'Request Meeting'}" above to organize a briefing, coordinator sync, dean review, or council session.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {meetings.map(m => {
                const myRsvp = (m.rsvps || []).find(r => r.user_id === currentUser?.id);
                const acceptedCount = (m.rsvps || []).filter(r => r.status === 'ACCEPTED').length;
                return (
                  <div key={m.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {MEETING_TYPES.find(t => t.id === m.meeting_type)?.label || m.meeting_type}
                          </span>
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            m.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                            m.status === 'CANCELLED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {m.status}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400">{m.duration_minutes} mins</span>
                      </div>

                      <h3 className="font-black text-slate-900 text-base">{m.title}</h3>

                      {m.event_title && (
                        <div className="text-[11px] font-semibold text-orange-600">
                          Event: {m.event_title}
                        </div>
                      )}

                      {m.agenda && (
                        <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                          {m.agenda}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                        <div className="flex items-center space-x-1.5">
                          <Calendar className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                          <span>{new Date(m.scheduled_at).toLocaleString()}</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">{m.location_or_link}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                        <span>Host: <strong className="text-slate-700">{m.organizer_name}</strong> ({ROLE_LABELS[m.organizer_role] || m.organizer_role})</span>
                        <span>{acceptedCount} Attending</span>
                      </div>

                      {m.target_roles?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {m.target_roles.map(r => (
                            <span key={r} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-semibold">
                              {ROLE_LABELS[r] || r}
                            </span>
                          ))}
                        </div>
                      )}

                      {m.notes && (
                        <div className="text-xs bg-emerald-50 text-emerald-900 p-2.5 rounded-xl border border-emerald-200">
                          <div className="text-[10px] font-bold uppercase text-emerald-700 mb-0.5">Minutes / Outcome</div>
                          {m.notes}
                        </div>
                      )}
                    </div>

                    {/* Actions Footer */}
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {/* RSVP buttons */}
                      <div className="flex items-center space-x-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">RSVP:</span>
                        {['ACCEPTED', 'MAYBE', 'DECLINED'].map(opt => (
                          <button
                            key={opt}
                            onClick={() => handleRSVP(m.id, opt)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                              myRsvp?.status === opt
                                ? opt === 'ACCEPTED' ? 'bg-emerald-600 text-white' :
                                  opt === 'MAYBE' ? 'bg-amber-500 text-white' : 'bg-red-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {opt === 'ACCEPTED' ? 'Attend' : opt === 'MAYBE' ? 'Maybe' : 'Decline'}
                          </button>
                        ))}
                      </div>

                      {/* Staff/Organizer controls */}
                      {(isStaff || m.organizer_id === currentUser?.id) && m.status === 'SCHEDULED' && (
                        <div className="flex items-center space-x-1.5">
                          <button
                            onClick={() => {
                              setNotesTarget(m);
                              setMinutesText(m.notes || '');
                            }}
                            className="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-[11px] font-bold"
                          >
                            Complete & Notes
                          </button>
                          <button
                            onClick={() => handleUpdateMeetingStatus(m.id, 'CANCELLED')}
                            className="px-2 py-1 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-[11px] font-bold"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ============================================================== */
        /* INTERVIEWS LIST                                                */
        /* ============================================================== */
        <div className="space-y-4">
          {interviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <UserCheck className="w-9 h-9 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-800">No interviews scheduled yet</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {isStaff
                  ? 'Click "Schedule Interview" above to invite an event applicant for screening.'
                  : 'Once an event coordinator schedules an interview for your application, it will appear here with time and venue details.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {interviews.map(intv => (
                <div key={intv.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                        Interview • {intv.status}
                      </span>
                      <h3 className="font-black text-slate-900 text-base mt-2">
                        {intv.volunteer?.name}
                      </h3>
                      <div className="text-xs text-slate-500 font-mono">
                        Reg No: {intv.volunteer?.reg_no || 'N/A'}
                      </div>
                    </div>

                    {intv.evaluation && (
                      <div className="text-right bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                        <div className="text-sm font-black text-emerald-700">{intv.evaluation.total_score} / 5.0</div>
                        <div className="text-[10px] font-bold text-emerald-600">{intv.evaluation.recommendation}</div>
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1">
                    <div className="font-bold text-slate-800">{intv.event?.title || 'Campus Event'}</div>
                    {intv.role && <div className="text-slate-600">Role: {intv.role.title}</div>}
                    <div className="text-slate-500">Interviewer: {intv.interviewer?.name}</div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    <div className="flex items-center space-x-1.5">
                      <Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                      <span>{new Date(intv.scheduled_at).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="truncate">{intv.location_or_link}</span>
                    </div>
                  </div>

                  {intv.evaluation?.notes && (
                    <div className="text-xs bg-indigo-50/70 p-2.5 rounded-xl border border-indigo-100 text-indigo-900">
                      <span className="font-bold">Panel Feedback:</span> {intv.evaluation.notes}
                    </div>
                  )}

                  {isStaff && intv.status === 'SCHEDULED' && (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-end space-x-2">
                      <button
                        onClick={() => setEvalTarget(intv)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold"
                      >
                        Record Rubric Evaluation
                      </button>
                      <button
                        onClick={async () => {
                          await api.updateInterviewStatus(intv.id, { status: 'CANCELLED' });
                          loadData();
                        }}
                        className="px-2.5 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: SCHEDULE MEETING                                        */}
      {/* ============================================================== */}
      {showMeetingModal && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-white/20 rounded-3xl max-w-lg w-full p-6 text-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-black">{isStaff ? 'Schedule Campus Meeting' : 'Request Meeting'}</h3>
                <p className="text-xs text-slate-400">Notify participants and track RSVPs in real time</p>
              </div>
              <button onClick={() => setShowMeetingModal(false)} className="p-1.5 rounded-full hover:bg-white/10 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Meeting Title *</label>
                <input
                  type="text"
                  required
                  value={meetingForm.title}
                  onChange={e => setMeetingForm({ ...meetingForm, title: e.target.value })}
                  placeholder="e.g., Sartaaj Concert Crowd Security Briefing"
                  className="w-full p-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Meeting Category</label>
                  <select
                    value={meetingForm.meeting_type}
                    onChange={e => setMeetingForm({ ...meetingForm, meeting_type: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-800 border border-white/20 text-white"
                  >
                    {MEETING_TYPES.map(t => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Linked Event (Optional)</label>
                  <select
                    value={meetingForm.event_id}
                    onChange={e => setMeetingForm({ ...meetingForm, event_id: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-800 border border-white/20 text-white"
                  >
                    <option value="">General / Campus-wide</option>
                    {events.map(ev => (
                      <option key={ev.id} value={ev.id}>{ev.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={meetingForm.scheduled_at}
                    onChange={e => setMeetingForm({ ...meetingForm, scheduled_at: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-white/10 border border-white/20 text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Duration (Minutes)</label>
                  <input
                    type="number"
                    min="10"
                    max="240"
                    value={meetingForm.duration_minutes}
                    onChange={e => setMeetingForm({ ...meetingForm, duration_minutes: parseInt(e.target.value, 10) || 30 })}
                    className="w-full p-2.5 rounded-xl bg-white/10 border border-white/20 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Venue or Meeting Link</label>
                <input
                  type="text"
                  value={meetingForm.location_or_link}
                  onChange={e => setMeetingForm({ ...meetingForm, location_or_link: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-white/10 border border-white/20 text-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">Invite Roles</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(ROLE_LABELS).map(([roleKey, label]) => {
                    const active = meetingForm.target_roles.includes(roleKey);
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => toggleTargetRole(roleKey)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                          active
                            ? 'bg-orange-500 text-white border-orange-400'
                            : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Agenda / Notes</label>
                <textarea
                  rows={2}
                  value={meetingForm.agenda}
                  onChange={e => setMeetingForm({ ...meetingForm, agenda: e.target.value })}
                  placeholder="Key topics to review..."
                  className="w-full p-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-white/10">
                <button type="button" onClick={() => setShowMeetingModal(false)} className="px-4 py-2 text-slate-300 font-bold">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold shadow"
                >
                  Publish Meeting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: SCHEDULE INTERVIEW DIRECTLY                             */}
      {/* ============================================================== */}
      {showInterviewModal && isStaff && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">Schedule Candidate Interview</h3>
              <button onClick={() => setShowInterviewModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterview} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Event</label>
                <select
                  value={selectedIntvEventId}
                  onChange={e => setSelectedIntvEventId(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                >
                  {events.map(ev => (
                    <option key={ev.id} value={ev.id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Applicant *</label>
                <select
                  value={interviewForm.application_id}
                  onChange={e => setInterviewForm({ ...interviewForm, application_id: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                  required
                >
                  {eventApps.length === 0 ? (
                    <option value="">No applications found for this event</option>
                  ) : (
                    eventApps.map(app => (
                      <option key={app.id} value={app.id}>
                        {app.volunteer?.name} ({app.volunteer?.reg_no}) — {app.status}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Interview Date & Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={interviewForm.scheduled_at}
                  onChange={e => setInterviewForm({ ...interviewForm, scheduled_at: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Location / Video Link</label>
                <input
                  type="text"
                  value={interviewForm.location_or_link}
                  onChange={e => setInterviewForm({ ...interviewForm, location_or_link: e.target.value })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button type="button" onClick={() => setShowInterviewModal(false)} className="px-3 py-1.5 text-slate-600 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-1.5 bg-orange-600 text-white rounded-lg font-bold">
                  Schedule Interview
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: RECORD INTERVIEW EVALUATION                             */}
      {/* ============================================================== */}
      {evalTarget && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Record Interview Rubric Evaluation</h3>
            <p className="text-xs text-slate-500">Candidate: {evalTarget.volunteer?.name}</p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Communication (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={evalForm.communication_score}
                  onChange={e => setEvalForm({ ...evalForm, communication_score: parseInt(e.target.value, 10) })}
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
                  onChange={e => setEvalForm({ ...evalForm, commitment_score: parseInt(e.target.value, 10) })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Role Skill Fit (1-5)</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={evalForm.skill_score}
                  onChange={e => setEvalForm({ ...evalForm, skill_score: parseInt(e.target.value, 10) })}
                  className="w-full p-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Panel Feedback</label>
                <input
                  type="text"
                  value={evalForm.notes}
                  onChange={e => setEvalForm({ ...evalForm, notes: e.target.value })}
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
              <button onClick={() => setEvalTarget(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
              <button onClick={handleSubmitEvaluation} className="px-4 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-bold">
                Submit Evaluation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: MEETING MINUTES / COMPLETE                              */}
      {/* ============================================================== */}
      {notesTarget && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Complete Meeting & Save Minutes</h3>
            <p className="text-xs text-slate-500">{notesTarget.title}</p>
            <textarea
              rows={4}
              value={minutesText}
              onChange={e => setMinutesText(e.target.value)}
              placeholder="Record key decisions, action items, or attendance summary..."
              className="w-full p-3 border border-slate-300 rounded-xl text-xs"
            />
            <div className="flex justify-end space-x-2">
              <button onClick={() => setNotesTarget(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancel</button>
              <button onClick={handleSaveMinutes} className="px-4 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold">
                Mark Completed & Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
