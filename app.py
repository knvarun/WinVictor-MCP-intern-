from flask import Flask, request, jsonify

app = Flask(__name__)

# Core Python Student Database (List of student profile dictionaries)
# In-memory database initialized with sample data
# Each student profile dictionary will have:
#   - 'name': str
#   - 'cgpa': float
#   - 'role': str
#   - 'student_id': tuple (Fixed Student ID)
#   - 'projects': list of strings
#   - 'skills': set of unique strings (ensures uniqueness, no duplicates)
students_list = []

def create_student_profile(name, cgpa, role, student_id, projects, skills):
    """
    Creates and returns a student profile dictionary.
    Ensures student_id is stored as a Tuple (immutable).
    Ensures skills are stored in a Set to automatically eliminate duplicates.
    Ensures projects are stored in a List.
    """
    # Student ID stored as a Tuple (Fixed Student ID)
    student_id_tuple = (student_id.strip(),)
    
    # Skills stored in a Set (removes duplicates automatically)
    # Strip whitespace from each skill
    cleaned_skills = {skill.strip() for skill in skills if skill.strip()}
    
    # Projects stored in a List
    cleaned_projects = [proj.strip() for proj in projects if proj.strip()]
    
    profile = {
        "name": name.strip(),
        "cgpa": float(cgpa),
        "role": role.strip(),
        "student_id": student_id_tuple,
        "projects": cleaned_projects,
        "skills": cleaned_skills
    }
    return profile

def is_eligible(student):
    """
    Check eligibility based on conditions:
      - CGPA >= 7
      - Must have 'Python' skill (case-insensitive check)
    """
    # Check if CGPA is greater than or equal to 7
    cgpa_check = student["cgpa"] >= 7.0
    
    # Check if 'Python' is in the skills set (case-insensitive)
    has_python = any(skill.lower() == "python" for skill in student["skills"])
    
    return cgpa_check and has_python

# Pre-populate database with initial interns
initial_students = [
    {
        "name": "Alice Smith",
        "cgpa": 8.5,
        "role": "Backend Intern",
        "student_id": "STU001",
        "projects": ["Weather Dashboard", "Task API"],
        "skills": ["Python", "Flask", "SQL", "Python"] # Note duplicate "Python" to test set deduplication
    },
    {
        "name": "Bob Jones",
        "cgpa": 6.8,
        "role": "Frontend Intern",
        "student_id": "STU002",
        "projects": ["Portfolio Website"],
        "skills": ["HTML", "CSS", "JavaScript", "React", "Python"]
    },
    {
        "name": "Charlie Brown",
        "cgpa": 9.2,
        "role": "Data Analyst Intern",
        "student_id": "STU003",
        "projects": ["E-commerce Data Visualization"],
        "skills": ["R", "SQL", "Tableau", "Excel"]
    },
    {
        "name": "Diana Prince",
        "cgpa": 7.5,
        "role": "Fullstack Intern",
        "student_id": "STU004",
        "projects": ["E-commerce Platform", "CI/CD Pipeline"],
        "skills": ["Python", "JavaScript", "Docker", "Git"]
    }
]

for s in initial_students:
    profile = create_student_profile(
        name=s["name"],
        cgpa=s["cgpa"],
        role=s["role"],
        student_id=s["student_id"],
        projects=s["projects"],
        skills=s["skills"]
    )
    students_list.append(profile)

# Helper function to serialize student profiles for JSON output
def serialize_student(student):
    return {
        "name": student["name"],
        "cgpa": student["cgpa"],
        "role": student["role"],
        # Student ID is stored as a tuple, return the first element (string) for JSON compatibility
        "student_id": student["student_id"][0],
        "projects": student["projects"],
        # Convert set to sorted list for display/JSON
        "skills": sorted(list(student["skills"])),
        "eligible": is_eligible(student)
    }

# CORS headers setup
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Routes
@app.route('/api/students', methods=['GET', 'POST'])
def handle_students():
    if request.method == 'GET':
        return jsonify([serialize_student(s) for s in students_list])
    
    elif request.method == 'POST':
        data = request.json
        try:
            # Validate required fields
            name = data.get("name")
            cgpa = data.get("cgpa")
            role = data.get("role")
            student_id = data.get("student_id")
            projects = data.get("projects", [])
            skills = data.get("skills", [])
            
            if not all([name, cgpa is not None, role, student_id]):
                return jsonify({"error": "Missing required student details"}), 400
            
            # Check if student ID already exists
            if any(s["student_id"][0] == student_id.strip() for s in students_list):
                return jsonify({"error": f"Student ID '{student_id}' already exists"}), 400
                
            new_student = create_student_profile(
                name=name,
                cgpa=cgpa,
                role=role,
                student_id=student_id,
                projects=projects,
                skills=skills
            )
            students_list.append(new_student)
            return jsonify(serialize_student(new_student)), 201
            
        except Exception as e:
            return jsonify({"error": str(e)}), 400

@app.route('/api/students/<string:student_id>', methods=['DELETE'])
def delete_student(student_id):
    global students_list
    original_len = len(students_list)
    students_list[:] = [s for s in students_list if s["student_id"][0] != student_id]
    if len(students_list) < original_len:
        return jsonify({"message": f"Student {student_id} removed successfully"}), 200
    return jsonify({"error": "Student not found"}), 404

@app.route('/api/students/search', methods=['GET'])
def search_student():
    query = request.args.get("name", "").strip().lower()
    if not query:
        return jsonify([serialize_student(s) for s in students_list])
    
    # Challenge 4: Search student by name (case-insensitive substring search)
    results = []
    for s in students_list:
        if query in s["name"].lower():
            results.append(s)
            
    return jsonify([serialize_student(s) for s in results])

@app.route('/api/challenges', methods=['GET'])
def get_challenges():
    """
    Returns data for the five challenges:
    1. Count total students
    2. Find the topper (highest CGPA)
    3. Display all unique skills across students
    4. Search student by name (shows search capability, handled by /api/students/search)
    5. Convert data into JSON-like structure (nested dictionary format)
    """
    # Challenge 1: Count total students
    total_students = len(students_list)
    
    # Challenge 2: Find the topper (highest CGPA)
    topper = None
    if students_list:
        # Loop through list to find student with highest CGPA
        topper = students_list[0]
        for s in students_list:
            if s["cgpa"] > topper["cgpa"]:
                topper = s
                
    # Challenge 3: Display all unique skills across students
    all_unique_skills = set()
    for s in students_list:
        # Union sets
        all_unique_skills.update(s["skills"])
        
    # Challenge 5: Convert data into JSON-like structure (Nested Dictionary database)
    # Nested Dictionary: mapping ID (string representation of the ID tuple) -> Student profile details
    nested_db = {}
    for s in students_list:
        id_str = s["student_id"][0]
        nested_db[id_str] = {
            "name": s["name"],
            "cgpa": s["cgpa"],
            "role": s["role"],
            "student_id": list(s["student_id"]),  # Represent tuple as a list in JSON
            "projects": s["projects"],
            "skills": sorted(list(s["skills"])),
            "eligible": is_eligible(s)
        }
        
    return jsonify({
        "challenge1_count": total_students,
        "challenge2_topper": serialize_student(topper) if topper else None,
        "challenge3_unique_skills": sorted(list(all_unique_skills)),
        "challenge5_nested_db": nested_db
    })

if __name__ == '__main__':
    # Running Flask on port 5000
    app.run(host='127.0.0.1', port=5000, debug=True)
