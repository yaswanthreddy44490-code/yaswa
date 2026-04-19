CREATE TABLE Teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE Students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    email VARCHAR(100)
);

CREATE TABLE Attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER REFERENCES Students(id),
    date DATE NOT NULL,
    status VARCHAR(10) CHECK (status IN ('Present', 'Absent')) NOT NULL,
    UNIQUE (student_id, date)
);

INSERT INTO Teachers (username, password) VALUES ('yaswanth', 'chinnu123');

-- Reference Data for Students
INSERT INTO Students (roll_number, name, subject) VALUES 
('2024BTAM305', 'Fiona Gallagher', 'Computer Science'),
('2024BTAM306', 'George Miller', 'Computer Science'),
('2024BTAM307', 'Hannah Abbott', 'Computer Science'),
('2024BTAM308', 'Ian Malcolm', 'Computer Science'),
('2024BTAM309', 'Julia Roberts', 'Computer Science'),
('2024BTAM310', 'Kevin Hart', 'Computer Science'),
('2024BTAM311', 'Liam Neeson', 'Computer Science'),
('2024BTAM312', 'Mia Wallace', 'Computer Science'),
('2024BTAM313', 'Noah Carter', 'Computer Science'),
('2024BTAM314', 'Olivia Pope', 'Computer Science'),
('2024BTAM315', 'Peter Parker', 'Computer Science'),
('2024BTAM316', 'Quinn Fabray', 'Computer Science'),
('2024BTAM317', 'Rachel Green', 'Computer Science'),
('2024BTAM318', 'Steve Rogers', 'Computer Science'),
('2024BTAM319', 'Tony Stark', 'Computer Science'),
('2024BTAM320', 'Ursula Buffay', 'Computer Science'),
('2024BTAM321', 'Victor Stone', 'Computer Science'),
('2024BTAM322', 'Wanda Maximoff', 'Computer Science'),
('2024BTAM323', 'Xander Harris', 'Computer Science'),
('2024BTAM324', 'Yara Greyjoy', 'Computer Science'),
('2024BTAM325', 'Zack Taylor', 'Computer Science'),
('2024BTAM326', 'Alice Adams', 'DBMS'),
('2024BTAM327', 'Brian Baker', 'DBMS'),
('2024BTAM328', 'Catherine Clark', 'DBMS'),
('2024BTAM329', 'David Davis', 'DBMS'),
('2024BTAM330', 'Emily Evans', 'DBMS'),
('2024BTAM331', 'Frank Foster', 'Java'),
('2024BTAM332', 'Grace Green', 'Java'),
('2024BTAM333', 'Henry Harris', 'Java'),
('2024BTAM334', 'Isabella Irwin', 'Java'),
('2024BTAM335', 'Jack Jones', 'Java');