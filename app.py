import os
import random
from flask import Flask, request, jsonify, render_template, session, redirect, url_for
import sqlite3

# Get the current directory where app.py is located
BASE_DIR = os.path.abspath(os.path.dirname(__file__))

# Tell Flask to use the current directory for HTML, CSS, and JS files
app = Flask(__name__, template_folder=BASE_DIR, static_folder=BASE_DIR, static_url_path='/static')
app.secret_key = 'super_secret_key'

db_path = os.path.join(BASE_DIR, 'college.db')

def get_db():
    return sqlite3.connect(db_path)

@app.route('/')
def home():
    return render_template('home.html')

@app.route('/login')
def login_page():
    return redirect(url_for('dashboard')) if 'teacher_id' in session else render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/admissions')
def admissions():
    return render_template('admissions.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/academic_planning')
def academic_planning():
    return render_template('academic_planning.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/online_exams')
def online_exams():
    return render_template('online_exams.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/assignments')
def assignments():
    return render_template('assignments.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/result_analysis')
def result_analysis():
    return render_template('result_analysis.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/leaderboard')
def leaderboard():
    return render_template('leaderboard.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/fee_management')
def fee_management():
    return render_template('fee_management.html') if 'teacher_id' in session else redirect(url_for('login_page'))

@app.route('/api/captcha', methods=['GET'])
def generate_captcha():
    num1 = random.randint(1, 9)
    num2 = random.randint(1, 9)
    session['captcha_answer'] = str(num1 + num2)
    return jsonify({"question": f"{num1} + {num2} = ?"})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    if data.get('captcha') != session.get('captcha_answer'):
        return jsonify({"success": False, "message": "Invalid CAPTCHA verification."}), 400
    try:
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT id FROM Teachers WHERE username=? AND password=?", (data['username'], data['password']))
            teacher = cursor.fetchone()
            if teacher:
                session['teacher_id'] = teacher[0]
                return jsonify({"success": True})
            return jsonify({"success": False, "message": "Invalid credentials"}), 401
    except Exception as e:
        return jsonify({"success": False, "message": f"Database Error: {str(e)}"}), 500

@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.json
    if data.get('captcha') != session.get('captcha_answer'):
        return jsonify({"success": False, "message": "Invalid CAPTCHA verification."}), 400
    try:
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("INSERT INTO Teachers (username, password) VALUES (?, ?)", (data['username'], data['password']))
            conn.commit()
            return jsonify({"success": True})
    except sqlite3.IntegrityError:
        return jsonify({"success": False, "message": "Username already exists"}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Database Error: {str(e)}"}), 500

@app.route('/api/logout')
def logout():
    session.pop('teacher_id', None)
    return redirect(url_for('home'))

@app.route('/api/students', methods=['POST'])
def add_student():
    if 'teacher_id' not in session: return jsonify({"error": "Unauthorized"}), 401
    with get_db() as conn:
        conn.cursor().execute("INSERT INTO Students (roll_number, name, subject, email) VALUES (?, ?, ?, ?)", (request.json['roll_number'], request.json['name'], request.json['subject'], request.json['email']))
        conn.commit()
    return jsonify({"success": True})

@app.route('/api/students/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    if 'teacher_id' not in session: return jsonify({"error": "Unauthorized"}), 401
    with get_db() as conn:
        conn.cursor().execute("DELETE FROM Attendance WHERE student_id = ?", (student_id,))
        conn.cursor().execute("DELETE FROM Students WHERE id = ?", (student_id,))
        conn.commit()
    return jsonify({"success": True})

@app.route('/api/attendance', methods=['POST'])
def mark_attendance():
    if 'teacher_id' not in session: return jsonify({"error": "Unauthorized"}), 401
    data = request.json
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO Attendance (student_id, date, status) VALUES (?, ?, ?)
            ON CONFLICT(student_id, date) DO UPDATE SET status=excluded.status
        """, (data['student_id'], data['date'], data['status']))
        conn.commit()
    return jsonify({"success": True})

@app.route('/api/report', methods=['GET'])
def report():
    if 'teacher_id' not in session: return jsonify({"error": "Unauthorized"}), 401
    date = request.args.get('date')
    try:
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT s.id, s.roll_number, s.name, s.subject, s.email, COALESCE(a.status, 'Not Marked'),
                       (SELECT COUNT(*) FROM Attendance WHERE student_id = s.id AND status = 'Present') * 100.0 /
                       NULLIF((SELECT COUNT(*) FROM Attendance WHERE student_id = s.id), 0)
                FROM Students s LEFT JOIN Attendance a ON s.id = a.student_id AND a.date = ?
            """, (date,))
            data = [{"id": r[0], "roll_number": r[1], "name": r[2], "subject": r[3], "email": r[4] or 'N/A', "status": r[5], "percentage": round(r[6] or 0, 2)} for r in cursor.fetchall()]
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/overall_report', methods=['GET'])
def overall_report():
    if 'teacher_id' not in session: return jsonify({"error": "Unauthorized"}), 401
    try:
        with get_db() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT s.roll_number, s.name, s.subject, s.email,
                       COUNT(a.id) as total_classes,
                       COALESCE(SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END), 0) as total_present,
                       COALESCE(SUM(CASE WHEN a.status = 'Absent' THEN 1 ELSE 0 END), 0) as total_absent,
                       COALESCE(SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(a.id), 0), 0) as percentage
                FROM Students s
                LEFT JOIN Attendance a ON s.id = a.student_id
                GROUP BY s.id, s.roll_number, s.name, s.subject, s.email
            """)
            data = [{"roll_number": r[0], "name": r[1], "subject": r[2], "email": r[3] or 'N/A', "total_classes": r[4], "total_present": r[5], "total_absent": r[6], "percentage": round(r[7], 2)} for r in cursor.fetchall()]
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Test database connection on startup
try:
    db_exists = os.path.exists(db_path)
    with sqlite3.connect(db_path) as conn:
        if not db_exists:
            with open(os.path.join(BASE_DIR, 'schema.sql'), 'r') as f:
                conn.executescript(f.read())
            print("\n✅ New SQLite database 'college.db' created and initialized!\n")
        else:
            print("\n✅ Successfully connected to the SQLite database!\n")
            try:
                conn.execute("ALTER TABLE Students ADD COLUMN email VARCHAR(100)")
                print("✅ Database updated: Added missing 'email' column!\n")
            except:
                pass # Column already exists
except Exception as e:
    print(f"\n❌ DATABASE ERROR: {e}\n")

if __name__ == '__main__':
    app.run(debug=True, port=5000)