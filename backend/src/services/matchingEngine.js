import db from '../db/db.js';

const PYTHON_OPTIMIZER_URL = process.env.OPTIMIZER_URL || 'http://localhost:8000';

export class MatchingEngineService {
  constructor() {
    this.weights = {
      skill: 0.35,
      availability: 0.25,
      fairness: 0.20,
      experience: 0.10,
      preference: 0.10
    };
  }

  /**
   * Main matching dispatcher: attempts Python OR-Tools solver first,
   * falls back to deterministic local solver if microservice is offline.
   */
  async matchEventShifts(eventId, weightsOverride = null) {
    const weights = weightsOverride || this.weights;

    // 1. Fetch event, roles, shifts
    const event = db.findOne('events', e => e.id === eventId);
    if (!event) throw new Error(`Event not found: ${eventId}`);

    const roles = db.find('event_roles', r => r.event_id === eventId);
    const roleIds = roles.map(r => r.id);
    const shifts = db.find('shifts', s => roleIds.includes(s.event_role_id));

    // Role skill requirements
    const roleSkills = db.find('role_required_skills', rs => roleIds.includes(rs.event_role_id));

    // 2. Fetch confirmed applications for this event
    const applications = db.find('applications', a => a.event_id === eventId && ['CONFIRMED', 'APPLIED', 'OFFERED'].includes(a.status));
    const volunteerProfileIds = applications.map(a => a.volunteer_profile_id);

    const profiles = db.find('volunteer_profiles', vp => volunteerProfileIds.includes(vp.id));
    const users = db.find('users', u => profiles.map(p => p.user_id).includes(u.id));
    const skills = db.find('skills');
    const volunteerSkills = db.find('volunteer_skills', vs => volunteerProfileIds.includes(vs.volunteer_profile_id));
    const volunteerAvail = db.find('volunteer_availability', va => volunteerProfileIds.includes(va.volunteer_profile_id));

    // Prepare shifts payload
    const shiftsPayload = shifts.map(s => {
      const role = roles.find(r => r.id === s.event_role_id);
      const reqs = roleSkills.filter(rs => rs.event_role_id === s.event_role_id).map(rs => ({
        skill_id: rs.skill_id,
        min_proficiency: rs.min_proficiency,
        is_mandatory: rs.is_mandatory
      }));
      return {
        id: s.id,
        title: s.title,
        role_id: s.event_role_id,
        role_title: role ? role.title : 'Staff',
        start_time: s.start_time,
        end_time: s.end_time,
        capacity: s.capacity,
        required_skills: reqs
      };
    });

    // Prepare volunteers payload
    const volunteersPayload = profiles.map(p => {
      const user = users.find(u => u.id === p.user_id) || {};
      const app = applications.find(a => a.volunteer_profile_id === p.id) || {};
      const vSkills = volunteerSkills.filter(vs => vs.volunteer_profile_id === p.id).map(vs => ({
        skill_id: vs.skill_id,
        proficiency: vs.proficiency_level
      }));
      const vAvail = volunteerAvail.filter(va => va.volunteer_profile_id === p.id);

      return {
        id: p.id,
        name: user.full_name || 'Volunteer',
        reg_no: p.reg_no,
        total_verified_hours: p.total_verified_hours,
        total_events_completed: p.total_events_completed,
        average_rating: p.average_rating,
        preferred_role_id: app.preferred_role_id,
        skills: vSkills,
        availability: vAvail
      };
    });

    // Try Python OR-Tools microservice via fetch
    try {
      const response = await fetch(`${PYTHON_OPTIMIZER_URL}/api/v1/optimize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shifts: shiftsPayload,
          volunteers: volunteersPayload,
          weights
        }),
        signal: AbortSignal.timeout(3000)
      });

      if (response.ok) {
        const json = await response.json();
        if (json.success && json.data) {
          return {
            source: 'OR-Tools CP-SAT Microservice',
            status: json.data.status,
            assignments: json.data.assignments,
            unassigned_shifts: json.data.unassigned_shifts,
            objective_value: json.data.objective_value
          };
        }
      }
    } catch (err) {
      // Microservice is offline -> fallback to deterministic local solver
      console.log('OR-Tools microservice not responding, executing deterministic local matcher.');
    }

    // Fallback: Local Deterministic Constraint Matcher
    return this.solveLocally(shiftsPayload, volunteersPayload, weights);
  }

  /**
   * Phase 1 Deterministic Explainable Heuristic Solver
   */
  solveLocally(shifts, volunteers, weights) {
    const assignments = [];
    const assignedVolunteers = new Set();
    const assignedShifts = new Set();

    const maxHistHours = Math.max(...volunteers.map(v => v.total_verified_hours || 0), 1.0);

    for (const shift of shifts) {
      const candidates = [];

      for (const v of volunteers) {
        if (assignedVolunteers.has(v.id)) continue; // 1 shift per volunteer in basic pass

        // Hard constraint: mandatory skills
        const vSkillsMap = new Map(v.skills.map(s => [s.skill_id, s.proficiency]));
        let mandatorySatisfied = true;
        let skillMatches = 0;
        const totalReq = shift.required_skills.length;

        for (const rs of shift.required_skills) {
          const prof = vSkillsMap.get(rs.skill_id) || 0;
          if (prof >= rs.min_proficiency) {
            skillMatches++;
          } else if (rs.is_mandatory) {
            mandatorySatisfied = false;
            break;
          }
        }

        if (!mandatorySatisfied) continue;

        // Hard constraint: availability
        const isAvailable = (v.availability.length === 0) || v.availability.some(a => a.status === 'AVAILABLE');
        if (!isAvailable) continue;

        // Soft score calculation
        const skillFit = totalReq > 0 ? skillMatches / totalReq : 0.8;
        const availFit = isAvailable ? 1.0 : 0.0;
        const expScore = Math.min((v.total_events_completed || 0) / 5.0, 1.0);
        const prefScore = shift.role_id === v.preferred_role_id ? 1.0 : 0.5;
        const fairnessPenalty = (v.total_verified_hours || 0) / (maxHistHours * 1.5);

        const compositeScore = Math.max(0.01, Math.min(1.0,
          weights.skill * skillFit +
          weights.availability * availFit +
          weights.experience * expScore +
          weights.preference * prefScore -
          weights.fairness * fairnessPenalty
        ));

        const breakdown = {
          skill_fit: Number(skillFit.toFixed(3)),
          availability_fit: Number(availFit.toFixed(3)),
          experience_score: Number(expScore.toFixed(3)),
          preference_score: Number(prefScore.toFixed(3)),
          fairness_penalty: Number(fairnessPenalty.toFixed(3)),
          composite_score: Number(compositeScore.toFixed(4)),
          reason: `100% hard constraints satisfied. Skill fit: ${Math.round(skillFit * 100)}%, Availability: Exact. Fairness score adjusted for ${v.total_verified_hours || 0} prior hours.`
        };

        candidates.push({
          volunteer_id: v.id,
          volunteer_name: v.name,
          reg_no: v.reg_no,
          shift_id: shift.id,
          shift_title: shift.title,
          score: Number(compositeScore.toFixed(4)),
          score_breakdown: breakdown,
          explanation: breakdown.reason
        });
      }

      // Sort descending by deterministic composite score
      candidates.sort((a, b) => b.score - a.score);

      const capacity = shift.capacity || 1;
      const selected = candidates.slice(0, capacity);

      for (const sel of selected) {
        assignments.push(sel);
        assignedVolunteers.add(sel.volunteer_id);
      }
      if (selected.length > 0) {
        assignedShifts.add(shift.id);
      }
    }

    const unassignedShifts = shifts.filter(s => !assignedShifts.has(s.id)).map(s => s.id);

    return {
      source: 'Internal Deterministic Constraint Matcher',
      status: assignments.length > 0 ? 'FEASIBLE' : 'NO_SOLUTION',
      assignments_count: assignments.length,
      assignments,
      unassigned_shifts: unassignedShifts,
      objective_value: assignments.reduce((acc, a) => acc + a.score, 0)
    };
  }

  /**
   * Reallocation finder for no-shows and vacant shifts
   */
  async findReallocationStandbys(shiftId, limit = 3) {
    const shift = db.findOne('shifts', s => s.id === shiftId);
    if (!shift) throw new Error(`Shift not found: ${shiftId}`);

    const role = db.findOne('event_roles', r => r.id === shift.event_role_id);
    const reqSkills = db.find('role_required_skills', rs => rs.event_role_id === shift.event_role_id);

    // Get active assignments to exclude already busy volunteers
    const activeAssignments = db.find('assignments', a => ['ASSIGNED', 'CHECKED_IN'].includes(a.status));
    const busyVolunteerIds = new Set(activeAssignments.map(a => a.volunteer_profile_id));

    // Candidate pool: volunteers not currently on duty
    const candidates = db.find('volunteer_profiles', vp => !busyVolunteerIds.has(vp.id));
    const users = db.find('users');
    const vSkills = db.find('volunteer_skills');

    const availableVolunteers = candidates.map(c => {
      const u = users.find(usr => usr.id === c.user_id) || {};
      const skills = vSkills.filter(vs => vs.volunteer_profile_id === c.id).map(vs => ({
        skill_id: vs.skill_id,
        proficiency: vs.proficiency_level
      }));
      return {
        id: c.id,
        name: u.full_name || 'Student Volunteer',
        reg_no: c.reg_no,
        phone: u.phone,
        total_verified_hours: c.total_verified_hours,
        average_rating: c.average_rating,
        skills
      };
    });

    const shiftPayload = {
      id: shift.id,
      title: shift.title,
      required_skills: reqSkills.map(rs => ({
        skill_id: rs.skill_id,
        min_proficiency: rs.min_proficiency,
        is_mandatory: rs.is_mandatory
      }))
    };

    // Try Python microservice
    try {
      const response = await fetch(`${PYTHON_OPTIMIZER_URL}/api/v1/reallocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shift: shiftPayload,
          available_volunteers: availableVolunteers,
          limit
        }),
        signal: AbortSignal.timeout(2000)
      });
      if (response.ok) {
        const json = await response.json();
        if (json.success) return json.data;
      }
    } catch (e) {
      // Fallback
    }

    // Local standby ranking
    const ranked = [];
    const totalReq = shiftPayload.required_skills.length;

    for (const v of availableVolunteers) {
      const skillsMap = new Map(v.skills.map(s => [s.skill_id, s.proficiency]));
      const mandatoryOk = shiftPayload.required_skills.every(rs => !rs.is_mandatory || (skillsMap.get(rs.skill_id) || 0) >= rs.min_proficiency);
      if (!mandatoryOk) continue;

      const matches = shiftPayload.required_skills.filter(rs => (skillsMap.get(rs.skill_id) || 0) >= rs.min_proficiency).length;
      const skillFit = totalReq > 0 ? matches / totalReq : 0.8;
      const hours = v.total_verified_hours || 0;
      const score = 0.5 * skillFit + 0.3 * (1.0 / (1.0 + hours * 0.1)) + 0.2 * ((v.average_rating || 4.0) / 5.0);

      ranked.push({
        volunteer_id: v.id,
        volunteer_name: v.name,
        reg_no: v.reg_no,
        phone: v.phone,
        score: Number(score.toFixed(4)),
        verified_hours: hours,
        explanation: `Standby ready with ${Math.round(skillFit * 100)}% required skill match, rating ${v.average_rating || 4.5}★, and ${hours} prior hours.`
      });
    }

    ranked.sort((a, b) => b.score - a.score);
    return ranked.slice(0, limit);
  }
}

export const matchingService = new MatchingEngineService();
export default matchingService;

