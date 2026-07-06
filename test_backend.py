import unittest
import json
from app import app, create_student_profile, is_eligible, students_list

class TestInternManagerBackend(unittest.TestCase):
    def setUp(self):
        # Configure app for testing
        app.config['TESTING'] = True
        self.client = app.test_client()
        
        # Save original database and start with fresh sample
        self.original_students = list(students_list)
        students_list.clear()
        
        # Prepopulate with 3 items for testing
        self.s1 = create_student_profile("Alice Smith", 8.5, "Developer", "STU001", ["ProjA"], ["Python", "SQL", "Python"])
        self.s2 = create_student_profile("Bob Jones", 6.5, "Designer", "STU002", ["ProjB"], ["Python", "UI"])
        self.s3 = create_student_profile("Charlie Brown", 9.0, "Analyst", "STU003", ["ProjC"], ["SQL", "Excel"])
        
        students_list.extend([self.s1, self.s2, self.s3])

    def tearDown(self):
        # Restore original database
        students_list.clear()
        students_list.extend(self.original_students)

    def test_create_student_profile(self):
        profile = create_student_profile(
            name=" Test User ",
            cgpa=7.8,
            role=" QA Intern ",
            student_id="TST001",
            projects=[" Project X ", "Project Y "],
            skills=["Python", "Java", "Python", " Git "]
        )
        # Check student_id is stored as a tuple
        self.assertEqual(profile["student_id"], ("TST001",))
        # Check skills are stored as a set and duplicates are removed
        self.assertEqual(profile["skills"], {"Python", "Java", "Git"})
        # Check name and role are trimmed
        self.assertEqual(profile["name"], "Test User")
        self.assertEqual(profile["role"], "QA Intern")
        # Check projects are stored as list of cleaned strings
        self.assertEqual(profile["projects"], ["Project X", "Project Y"])

    def test_is_eligible(self):
        # Alice: CGPA 8.5, has Python -> True
        self.assertTrue(is_eligible(self.s1))
        # Bob: CGPA 6.5, has Python -> False (CGPA < 7)
        self.assertFalse(is_eligible(self.s2))
        # Charlie: CGPA 9.0, no Python -> False (No Python skill)
        self.assertFalse(is_eligible(self.s3))

    def test_get_students(self):
        response = self.client.get('/api/students')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(len(data), 3)
        self.assertEqual(data[0]["name"], "Alice Smith")
        # Check skills list is sorted
        self.assertEqual(data[0]["skills"], ["Python", "SQL"])
        # Check tuple student_id is serialized to string
        self.assertEqual(data[0]["student_id"], "STU001")

    def test_post_student(self):
        new_student_data = {
            "name": "Diana Prince",
            "cgpa": 7.5,
            "role": "Engineer",
            "student_id": "STU004",
            "projects": ["Web Project"],
            "skills": ["Python", "Django"]
        }
        response = self.client.post('/api/students', 
                                   data=json.dumps(new_student_data), 
                                   content_type='application/json')
        self.assertEqual(response.status_code, 201)
        res_data = json.loads(response.data)
        self.assertEqual(res_data["name"], "Diana Prince")
        self.assertTrue(res_data["eligible"])
        
        # Check total count in DB increased
        self.assertEqual(len(students_list), 4)

    def test_post_student_duplicate_id(self):
        # STU001 already exists
        duplicate_data = {
            "name": "Fake Student",
            "cgpa": 8.0,
            "role": "Role",
            "student_id": "STU001",
            "projects": [],
            "skills": []
        }
        response = self.client.post('/api/students', 
                                   data=json.dumps(duplicate_data), 
                                   content_type='application/json')
        self.assertEqual(response.status_code, 400)
        res_data = json.loads(response.data)
        self.assertIn("error", res_data)

    def test_delete_student(self):
        response = self.client.delete('/api/students/STU002')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(students_list), 2)
        
        # Delete non-existent
        response_fake = self.client.delete('/api/students/STU999')
        self.assertEqual(response_fake.status_code, 404)

    def test_search_student(self):
        response = self.client.get('/api/students/search?name=ali')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["name"], "Alice Smith")
        
        # Case insensitive check
        response_case = self.client.get('/api/students/search?name=SMITH')
        self.assertEqual(response_case.status_code, 200)
        data_case = json.loads(response_case.data)
        self.assertEqual(len(data_case), 1)

    def test_challenges_endpoint(self):
        response = self.client.get('/api/challenges')
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        
        # Challenge 1: Count
        self.assertEqual(data["challenge1_count"], 3)
        
        # Challenge 2: Topper (Charlie has 9.0, which is the highest)
        self.assertEqual(data["challenge2_topper"]["name"], "Charlie Brown")
        self.assertEqual(data["challenge2_topper"]["cgpa"], 9.0)
        
        # Challenge 3: Unique skills across all students (Python, SQL, UI, Excel)
        self.assertEqual(sorted(data["challenge3_unique_skills"]), ["Excel", "Python", "SQL", "UI"])
        
        # Challenge 5: Nested Dictionary database format check
        nested_db = data["challenge5_nested_db"]
        self.assertIn("STU001", nested_db)
        self.assertIn("STU002", nested_db)
        self.assertIn("STU003", nested_db)
        self.assertEqual(nested_db["STU001"]["name"], "Alice Smith")
        self.assertEqual(nested_db["STU001"]["student_id"], ["STU001"])

if __name__ == '__main__':
    unittest.main()
