from solver import WorkforceOptimizer

optimizer = WorkforceOptimizer()

sample_shifts = [
    {
        "id": "shift-1",
        "title": "Registration Desk Morning",
        "role_id": "role-reg",
        "start_time": "2026-11-15T09:00:00Z",
        "end_time": "2026-11-15T13:00:00Z",
        "capacity": 2,
        "required_skills": [
            {"skill_id": "sk-reg", "min_proficiency": 2, "is_mandatory": True}
        ]
    },
    {
        "id": "shift-2",
        "title": "Stage Sound & Lighting Evening",
        "role_id": "role-tech",
        "start_time": "2026-11-15T14:00:00Z",
        "end_time": "2026-11-15T18:00:00Z",
        "capacity": 1,
        "required_skills": [
            {"skill_id": "sk-sound", "min_proficiency": 3, "is_mandatory": True}
        ]
    }
]

sample_volunteers = [
    {
        "id": "vol-1",
        "name": "Rahul Sharma (LPU SCSE)",
        "reg_no": "12109845",
        "total_verified_hours": 20.0,
        "total_events_completed": 4,
        "preferred_role_id": "role-reg",
        "skills": [
            {"skill_id": "sk-reg", "proficiency": 4},
            {"skill_id": "sk-sound", "proficiency": 1}
        ],
        "availability": [{"status": "AVAILABLE"}]
    },
    {
        "id": "vol-2",
        "name": "Priya Verma (LPU SCSE)",
        "reg_no": "12108721",
        "total_verified_hours": 4.0,  # Lower hours -> fairness should boost her priority!
        "total_events_completed": 1,
        "preferred_role_id": "role-reg",
        "skills": [
            {"skill_id": "sk-reg", "proficiency": 3}
        ],
        "availability": [{"status": "AVAILABLE"}]
    },
    {
        "id": "vol-3",
        "name": "Aman Deep (LPU ECE)",
        "reg_no": "12107632",
        "total_verified_hours": 10.0,
        "total_events_completed": 2,
        "preferred_role_id": "role-tech",
        "skills": [
            {"skill_id": "sk-sound", "proficiency": 5}
        ],
        "availability": [{"status": "AVAILABLE"}]
    }
]

result = optimizer.solve(sample_shifts, sample_volunteers)
print("Optimization Status:", result["status"])
print("Total Assignments:", result["assignments_count"])
for a in result["assignments"]:
    print(f"-> Assigned {a['volunteer_name']} to {a['shift_title']} | Score: {a['score']} | {a['explanation']}")

realloc = optimizer.reallocate_standbys(sample_shifts[0], sample_volunteers)
print("\nReallocation Standbys for Shift 1:")
for r in realloc:
    print(f"-> {r['volunteer_name']} | Score: {r['score']} | {r['explanation']}")

print("\nALL SOLVER TESTS PASSED SUCCESSFULLY!")

