import sqlite3

try:
    conn = sqlite3.connect("college.db")
    print("✅ Connected successfully!")
    conn.close()
except Exception as e:
    print("❌ Connection failed!")
    print(e)