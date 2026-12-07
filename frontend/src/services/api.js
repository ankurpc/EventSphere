const RAW_API_URL = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/$/, '') : '';
const API_BASE = RAW_API_URL ? `${RAW_API_URL}/api/v1` : '/api/v1';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('eventsphere_token') || null;
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('eventsphere_token', token);
    } else {
      localStorage.removeItem('eventsphere_token');
    }
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (res.status === 401 && !endpoint.includes('/auth/login')) {
      console.warn('Session expired or unauthorized');
    }

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || `Request failed (${res.status})`);
    }
    return json;
  }

  // Auth
  async login(email, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (res.success && res.data?.token) {
      this.setToken(res.data.token);
    }
    return res.data;
  }

  async getMe() {
    return this.request('/auth/me');
  }

  async register(userData) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    if (res.success && res.data?.token) {
      this.setToken(res.data.token);
    }
    return res.data;
  }

  logout() {
    this.setToken(null);
  }

  // Events
  async getEvents(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/events${query ? `?${query}` : ''}`);
  }

  async getEvent(id) {
    return this.request(`/events/${id}`);
  }

  async createEvent(eventData) {
    return this.request('/events', {
      method: 'POST',
      body: JSON.stringify(eventData)
    });
  }

  async updateEventStatus(id, status) {
    return this.request(`/events/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  async addRole(eventId, roleData) {
    return this.request(`/events/${eventId}/roles`, {
      method: 'POST',
      body: JSON.stringify(roleData)
    });
  }

  async addShift(roleId, shiftData) {
    return this.request(`/events/roles/${roleId}/shifts`, {
      method: 'POST',
      body: JSON.stringify(shiftData)
    });
  }

  // Applications
  async applyToEvent(eventId, data) {
    return this.request(`/events/${eventId}/apply`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async getApplications(eventId) {
    return this.request(`/events/${eventId}/applications`);
  }

  async updateApplicationStatus(id, status, notes = '') {
    return this.request(`/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, screening_notes: notes })
    });
  }

  async scheduleInterview(applicationId, data) {
    return this.request(`/applications/${applicationId}/interview`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async evaluateInterview(interviewId, rubric) {
    return this.request(`/interviews/${interviewId}/evaluations`, {
      method: 'POST',
      body: JSON.stringify(rubric)
    });
  }

  // Matching & Optimization
  async generateMatches(eventId, weights = null) {
    return this.request(`/events/${eventId}/generate`, {
      method: 'POST',
      body: JSON.stringify({ weights })
    });
  }

  async confirmMatches(eventId) {
    return this.request(`/events/${eventId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({})
    });
  }

  async overrideAssignment(assignmentId, data) {
    return this.request(`/assignments/${assignmentId}/override`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // Live Operations
  async getLiveRoster(eventId) {
    return this.request(`/operations/events/${eventId}/live-roster`);
  }

  async checkInVolunteer(assignmentId, method = 'COORDINATOR_TOGGLE') {
    return this.request(`/operations/assignments/${assignmentId}/check-in`, {
      method: 'POST',
      body: JSON.stringify({ checkin_method: method })
    });
  }

  async checkOutVolunteer(assignmentId) {
    return this.request(`/operations/assignments/${assignmentId}/check-out`, {
      method: 'POST',
      body: JSON.stringify({})
    });
  }

  async markNoShow(assignmentId) {
    return this.request(`/operations/assignments/${assignmentId}/no-show`, {
      method: 'POST',
      body: JSON.stringify({})
    });
  }

  async getReallocationStandbys(shiftId) {
    return this.request(`/operations/shifts/${shiftId}/reallocation-standbys`);
  }

  async commitReallocation(shiftId, data) {
    return this.request(`/operations/shifts/${shiftId}/reallocate`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // Duty & DL Slips
  async verifyDuty(assignmentId, hours, notes = '') {
    return this.request(`/duty/assignments/${assignmentId}/verify-duty`, {
      method: 'POST',
      body: JSON.stringify({ verified_hours: hours, notes })
    });
  }

  // Volunteer Portal
  async getVolunteerSchedule() {
    return this.request('/volunteer/schedule');
  }

  async getVolunteerPassport() {
    return this.request('/volunteer/passport');
  }

  async updateAvailability(slots) {
    return this.request('/volunteer/availability', {
      method: 'POST',
      body: JSON.stringify({ slots })
    });
  }

  async getNotifications() {
    return this.request('/volunteer/notifications');
  }

  // Assistive AI
  async planEventAI(title, type, attendees) {
    return this.request('/ai/plan-event', {
      method: 'POST',
      body: JSON.stringify({ event_title: title, event_type: type, expected_attendees: attendees })
    });
  }

  async extractSkillsAI(text) {
    return this.request('/ai/extract-skills', {
      method: 'POST',
      body: JSON.stringify({ text })
    });
  }

  async getRiskAnalysis(eventId) {
    return this.request(`/ai/risk-analysis/${eventId}`);
  }

  // Analytics
  async getUniversityOverview() {
    return this.request('/analytics/university-overview');
  }

  async getLeaderboard() {
    return this.request('/analytics/leaderboard');
  }

  async getAuditLogs() {
    return this.request('/analytics/audit-logs');
  }

  // Interviews & Meetings
  async getMeetings(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/meetings${query ? `?${query}` : ''}`);
  }

  async createMeeting(meetingData) {
    return this.request('/meetings', {
      method: 'POST',
      body: JSON.stringify(meetingData)
    });
  }

  async updateMeetingStatus(id, data) {
    return this.request(`/meetings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  async rsvpMeeting(id, status) {
    return this.request(`/meetings/${id}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ status })
    });
  }

  async getInterviews(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/meetings/interviews${query ? `?${query}` : ''}`);
  }

  async scheduleDirectInterview(data) {
    return this.request('/meetings/interviews/direct', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateInterviewStatus(id, data) {
    return this.request(`/meetings/interviews/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }
}

export const api = new ApiService();
export default api;

