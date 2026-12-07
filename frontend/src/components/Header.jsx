import React, { useState, useEffect } from 'react';
import {
  ShieldCheck, UserCheck, Calendar, GraduationCap, Bell,
  Home, LayoutDashboard, LogIn, LogOut
} from 'lucide-react';
import api from '../services/api.js';

const ROLE_META = {
  SUPER_ADMIN: { label: 'Authorities', fullLabel: 'Authorities (Super Admin)', icon: ShieldCheck, badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  DEPT_ADMIN: { label: 'Dean', fullLabel: 'Dean / School Head', icon: UserCheck, badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  EVENT_COORDINATOR: { label: 'Coordinator', fullLabel: 'Event Coordinator', icon: Calendar, badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  VOLUNTEER: { label: 'Student', fullLabel: 'Student Volunteer', icon: GraduationCap, badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' }
};

export default function Header({ currentUser, viewMode, onToggleView, onOpenLogin, onLogout }) {
  const [notifications, setNotifications] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  useEffect(() => {
    if (currentUser) {
      api.getNotifications().then(res => {
        if (res.success) setNotifications(res.data || []);
      }).catch(() => {});
    } else {
      setNotifications([]);
    }
  }, [currentUser]);

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const roleInfo = currentUser ? ROLE_META[currentUser.role] : null;

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        
        {/* Brand / Logo (Clicking returns to Home) */}
        <div
          onClick={() => onToggleView('HOME')}
          className="flex items-center space-x-3 cursor-pointer group shrink-0"
        >
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-600 to-amber-500 flex items-center justify-center text-white font-bold text-lg shadow-md group-hover:scale-105 transition">
            ES
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-serif italic font-extrabold text-xl tracking-tight text-slate-900 group-hover:text-orange-600 transition">
                EventSphere
              </span>
              <span className="text-[10px] bg-orange-100 text-orange-800 font-bold px-2 py-0.5 rounded-full border border-orange-200">
                LPU Pilot
              </span>
              <span className="hidden lg:inline-flex items-center text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200" title="Database Connected">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                DB Connected
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block">Lovely Professional University • Workforce Operations</p>
          </div>
        </div>

        {/* Center Navigation Switcher: Home, Login, Workspace */}
        <div className="hidden md:flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            onClick={() => onToggleView('HOME')}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg transition ${
              viewMode === 'HOME' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home & Clubs</span>
          </button>

          <button
            onClick={() => onOpenLogin()}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg transition ${
              viewMode === 'LOGIN' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{currentUser ? 'Switch Role' : 'Login Page'}</span>
          </button>

          {currentUser && (
            <button
              onClick={() => onToggleView('CONSOLE')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg transition ${
                viewMode === 'CONSOLE' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{roleInfo?.label} Workspace</span>
            </button>
          )}
        </div>

        {/* Right Action: Auth / Role Indicator & Notifications */}
        <div className="flex items-center space-x-2.5">
          {!currentUser ? (
            <button
              onClick={() => onOpenLogin()}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-700 hover:to-amber-600 text-white text-xs font-bold shadow-md transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login / Choose Role</span>
            </button>
          ) : (
            <>
              <span className={`hidden sm:inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full border ${roleInfo?.badge || 'bg-slate-100 text-slate-700'}`}>
                {roleInfo?.label || currentUser.role}
              </span>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifMenu(!showNotifMenu)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 relative transition"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 h-3.5 w-3.5 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifMenu && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-100 font-bold text-xs text-slate-700 flex justify-between items-center">
                      <span>Notifications</span>
                      <span className="text-xs text-slate-400">{notifications.length} total</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-3 text-xs text-slate-500 text-center">No notifications</p>
                      ) : (
                        notifications.map(n => (
                          <div key={n.id} className={`px-4 py-2.5 text-xs ${n.is_read ? 'text-slate-600' : 'bg-orange-50/40 text-slate-900 font-medium'}`}>
                            <div className="font-semibold">{n.title}</div>
                            <div className="text-slate-500 text-[11px] mt-0.5">{n.message}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar Badge */}
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                <div className="h-8 w-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">
                  {currentUser.full_name ? currentUser.full_name[0] : 'U'}
                </div>
                <div className="hidden lg:block text-left">
                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    {currentUser.full_name?.split(' ')[0] || 'User'}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium leading-none">
                    {currentUser.email}
                  </div>
                </div>
              </div>

              {/* Sign Out button */}
              <button
                onClick={onLogout}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-600 text-xs font-bold transition"
                title="Sign out and switch role"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
