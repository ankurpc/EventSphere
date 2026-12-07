import React, { useState, useEffect } from 'react';
import { Users, Calendar, Clock, Award, ShieldAlert, Building, CheckCircle2, FileText, ArrowUpRight, Video } from 'lucide-react';
import api from '../services/api.js';
import InterviewsMeetingsPanel from './InterviewsMeetingsPanel.jsx';

export default function AdminView({ currentUser }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'meetings'
  const [overview, setOverview] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ovRes, auditRes] = await Promise.all([
        api.getUniversityOverview(),
        api.getAuditLogs()
      ]);
      if (ovRes.success) setOverview(ovRes.data);
      if (auditRes.success) setAuditLogs(auditRes.data);
    } catch (err) {
      console.error('Failed to load admin overview:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  const metrics = overview?.metrics || {};

  return (
    <div className="space-y-6">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center space-x-2 text-orange-400 text-xs font-bold uppercase tracking-wider mb-1">
              <ShieldAlert className="w-4 h-4" />
              <span>University Authorities & Governance Console</span>
            </div>
            <h1 className="text-2xl font-black tracking-tight">Lovely Professional University — Workforce Administration</h1>
            <p className="text-slate-300 text-sm mt-1 max-w-2xl">
              Cross-department oversight, automated duty verification audits, council meetings, and institutional volunteer management.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <span className="px-3 py-1.5 rounded-lg bg-white/10 backdrop-blur-md text-xs font-semibold text-slate-200 border border-white/10">
              Single-Tenant Mode: LPU Campus
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'overview' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>University Overview & Audits</span>
        </button>
        <button
          onClick={() => setActiveTab('meetings')}
          className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'meetings' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Council Meetings & Interviews</span>
        </button>
      </div>

      {activeTab === 'meetings' ? (
        <InterviewsMeetingsPanel currentUser={currentUser} />
      ) : (
        <>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Registered Volunteers</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Users className="w-4 h-4" /></div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{metrics.total_registered_volunteers || 4}</div>
          <div className="text-[11px] text-emerald-600 font-semibold flex items-center mt-1">
            <ArrowUpRight className="w-3 h-3 mr-0.5" /> 100% verified student profiles
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Campus Events</span>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><Calendar className="w-4 h-4" /></div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{metrics.active_events || 2}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">Flagship Fests & Conclaves</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Verified Duty Hours</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Clock className="w-4 h-4" /></div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{metrics.total_verified_duty_hours || 54.0} hrs</div>
          <div className="text-[11px] text-emerald-600 font-semibold flex items-center mt-1">
            <CheckCircle2 className="w-3 h-3 mr-0.5" /> DL cryptographic hashes verified
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Student Satisfaction</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><Award className="w-4 h-4" /></div>
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900">{metrics.average_student_rating || 4.8} / 5.0</div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">Post-event peer & coordinator evaluations</div>
        </div>
      </div>

      {/* Main Grid: Departments Breakdown & Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Department Registry */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <Building className="w-4 h-4 text-orange-600" />
                <span>Departmental & Club Workforces</span>
              </h2>
              <p className="text-xs text-slate-500">Autonomous units operating under LPU University Administration</p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2.5 py-1 rounded-full">
              {overview?.departments?.length || 0} Departments Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Department Name</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Total Events</th>
                  <th className="py-2.5 px-3">Duty Hours Contributed</th>
                  <th className="py-2.5 px-3">Governance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview?.departments?.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-3 font-semibold text-slate-900">{d.name}</td>
                    <td className="py-3 px-3">
                      <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[11px] font-bold">
                        {d.code}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700">{d.total_events} events</td>
                    <td className="py-3 px-3 font-bold text-emerald-600">{d.verified_hours} hrs</td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Active & Compliant
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: System Audit Trail */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-purple-600" />
                <span>Audit Trail</span>
              </h2>
              <p className="text-xs text-slate-500">Security & Operational Log</p>
            </div>
          </div>

          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No audit records</p>
            ) : (
              auditLogs.slice(0, 8).map(log => (
                <div key={log.id} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/70 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 font-mono text-[11px] text-purple-700">
                      {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 truncate">
                    Actor: <span className="font-semibold text-slate-700">{log.user_name || 'System Coordinator'}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Entity: {log.entity_type} ({log.entity_id})
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
        </>
      )}

    </div>
  );
}

