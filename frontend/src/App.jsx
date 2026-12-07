import React, { useState, useEffect } from 'react';
import Header from './components/Header.jsx';
import HomePage from './components/HomePage.jsx';
import LoginPage from './components/LoginPage.jsx';
import AdminView from './components/AdminView.jsx';
import DeptAdminView from './components/DeptAdminView.jsx';
import CoordinatorView from './components/CoordinatorView.jsx';
import VolunteerView from './components/VolunteerView.jsx';
import api from './services/api.js';

const ROLE_DISPLAY = {
  VOLUNTEER: 'Student',
  EVENT_COORDINATOR: 'Coordinator',
  DEPT_ADMIN: 'Dean',
  SUPER_ADMIN: 'Authorities'
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('HOME'); // 'HOME' | 'LOGIN' | 'CONSOLE'
  const [loginInitialRole, setLoginInitialRole] = useState('VOLUNTEER');

  useEffect(() => {
    restoreSession();
  }, []);

  const restoreSession = async () => {
    const token = localStorage.getItem('eventsphere_token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await api.getMe();
      if (res.success && res.data) {
        setCurrentUser(res.data);
      } else {
        api.logout();
      }
    } catch {
      api.logout();
    } finally {
      setLoading(false);
    }
  };

  const openLoginForRole = (roleId = 'VOLUNTEER') => {
    if (currentUser && currentUser.role === roleId) {
      setViewMode('CONSOLE');
      return;
    }
    setLoginInitialRole(roleId);
    setViewMode('LOGIN');
  };

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setViewMode('CONSOLE');
  };

  const handleLogout = () => {
    api.logout();
    setCurrentUser(null);
    setViewMode('LOGIN');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Universal Top Header */}
      <Header
        currentUser={currentUser}
        viewMode={viewMode}
        onToggleView={(mode) => {
          if (mode === 'CONSOLE' && !currentUser) {
            setViewMode('LOGIN');
          } else {
            setViewMode(mode);
          }
        }}
        onOpenLogin={(roleId) => {
          if (roleId) setLoginInitialRole(roleId);
          setViewMode('LOGIN');
        }}
        onLogout={handleLogout}
      />

      {/* Main Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
            <p className="text-xs text-slate-500 font-medium">Restoring EventSphere session...</p>
          </div>
        ) : viewMode === 'LOGIN' ? (
          <LoginPage
            initialRole={loginInitialRole}
            onLoginSuccess={handleLoginSuccess}
            onBackHome={() => setViewMode('HOME')}
          />
        ) : viewMode === 'HOME' ? (
          <HomePage
            onSelectRole={(role) => openLoginForRole(role)}
            onOpenEvent={() => openLoginForRole('EVENT_COORDINATOR')}
          />
        ) : !currentUser ? (
          <LoginPage
            initialRole={loginInitialRole}
            onLoginSuccess={handleLoginSuccess}
            onBackHome={() => setViewMode('HOME')}
          />
        ) : (
          <div className="space-y-4">
            {/* Active Workspace Context Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-xs shadow-sm">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-slate-700">Signed in as:</span>
                <span className="bg-orange-50 text-orange-700 font-bold px-2.5 py-0.5 rounded border border-orange-200">
                  {ROLE_DISPLAY[currentUser.role] || currentUser.role}
                </span>
                <span className="text-slate-400 hidden sm:inline">•</span>
                <span className="text-slate-600 font-medium hidden sm:inline">{currentUser.full_name} ({currentUser.email})</span>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setViewMode('LOGIN')}
                  className="text-indigo-600 hover:text-indigo-700 font-bold"
                >
                  Switch Role / Account
                </button>
                <button
                  onClick={() => setViewMode('HOME')}
                  className="text-orange-600 hover:text-orange-700 font-bold"
                >
                  ← Back to Campus Home
                </button>
              </div>
            </div>

            {currentUser.role === 'SUPER_ADMIN' && <AdminView currentUser={currentUser} />}
            {currentUser.role === 'DEPT_ADMIN' && <DeptAdminView currentUser={currentUser} />}
            {currentUser.role === 'EVENT_COORDINATOR' && <CoordinatorView currentUser={currentUser} />}
            {currentUser.role === 'VOLUNTEER' && <VolunteerView currentUser={currentUser} />}
          </div>
        )}
      </main>

      {/* University Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-slate-700 font-serif italic text-sm">EventSphere</span>
            <span>•</span>
            <span>Lovely Professional University (LPU) Pilot</span>
            <span>•</span>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">v1.0.0</span>
          </div>
          <div className="text-slate-400 text-center sm:text-right">
            Deterministic Optimization (Google OR-Tools CP-SAT) • SHA-256 Verifiable Duty Records • Single-Tenant LPU
          </div>
        </div>
      </footer>
    </div>
  );
}
