let dailyChartInstance = null;
let overallChartInstance = null;

const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const captcha = document.getElementById('loginCaptchaInput').value;
        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, captcha })
            });
            const data = await res.json();
            if (data.success) window.location.href = '/dashboard';
            else {
                document.getElementById('error-msg').innerText = data.message;
                if (data.message.includes("CAPTCHA")) loadCaptcha();
            }
        } catch (err) {
            document.getElementById('error-msg').innerText = "Server Error: Could not reach the Python backend.";
        }
    });
}

const showSignup = document.getElementById('showSignup');
const showLogin = document.getElementById('showLogin');
const loginContainer = document.getElementById('loginContainer');
const signupContainer = document.getElementById('signupContainer');

const showLoginPass = document.getElementById('showLoginPass');
const loginPasswordInput = document.getElementById('password');
if (showLoginPass && loginPasswordInput) {
    showLoginPass.addEventListener('change', function() {
        loginPasswordInput.type = this.checked ? 'text' : 'password';
    });
}

const showSignupPass = document.getElementById('showSignupPass');
const signupPasswordInput = document.getElementById('reg-password');
if (showSignupPass && signupPasswordInput) {
    showSignupPass.addEventListener('change', function() {
        signupPasswordInput.type = this.checked ? 'text' : 'password';
    });
}

if (showSignup && showLogin) {
    showSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginContainer.classList.add('hidden');
        signupContainer.classList.remove('hidden');
    });
    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupContainer.classList.add('hidden');
        loginContainer.classList.remove('hidden');
    });
}

const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        const captcha = document.getElementById('signupCaptchaInput').value;
        try {
            const res = await fetch('/api/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, captcha })
            });
            const data = await res.json();
            if (data.success) {
                alert('Sign up successful! Please log in.');
                showLogin.click();
            } else {
                document.getElementById('reg-error-msg').innerText = data.message;
                if (data.message.includes("CAPTCHA")) loadCaptcha();
            }
        } catch (err) {
            document.getElementById('reg-error-msg').innerText = "Server Error: Could not reach the Python backend.";
        }
    });
}

const studentForm = document.getElementById('studentForm');
if (studentForm) {
    document.getElementById('attendanceDate').valueAsDate = new Date();
    studentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const roll_number = document.getElementById('studentRoll').value;
        const name = document.getElementById('studentName').value;
        const subject = document.getElementById('studentSubject').value;
        const email = document.getElementById('studentEmail').value;
        await fetch('/api/students', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ roll_number, name, subject, email })
        });
        studentForm.reset();
        loadRecords();
    });
    document.getElementById('loadRecordsBtn').addEventListener('click', loadRecords);
    const subjectFilter = document.getElementById('subjectFilter');
    if (subjectFilter) subjectFilter.addEventListener('change', loadRecords);
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.addEventListener('input', loadRecords);
    loadRecords();

    const reportSubjectFilter = document.getElementById('reportSubjectFilter');
    if (reportSubjectFilter) reportSubjectFilter.addEventListener('change', loadOverallReport);
    if (document.getElementById('loadReportBtn')) document.getElementById('loadReportBtn').addEventListener('click', loadOverallReport);
    const reportSearchInput = document.getElementById('reportSearchInput');
    if (reportSearchInput) reportSearchInput.addEventListener('input', loadOverallReport);
    loadOverallReport();
}

async function loadRecords() {
    const date = document.getElementById('attendanceDate').value;
    if (!date) return alert('Please select a date');
    const res = await fetch(`/api/report?date=${date}`);
    if (res.status === 401) return window.location.href = '/login';
    const data = await res.json();

    if (data.error) {
        console.error("Server Error:", data.error);
        return alert("Failed to load records: " + data.error);
    }

    const subjectFilter = document.getElementById('subjectFilter');
    let currentFilter = 'All';
    if (subjectFilter) {
        currentFilter = subjectFilter.value;
        const uniqueSubjects = [...new Set(data.map(s => s.subject))].sort();
        subjectFilter.innerHTML = '<option value="All">All Subjects</option>';
        uniqueSubjects.forEach(sub => {
            const isSelected = sub === currentFilter ? 'selected' : '';
            subjectFilter.innerHTML += `<option value="${sub}" ${isSelected}>${sub}</option>`;
        });
        currentFilter = subjectFilter.value;
    }

    let filteredData = currentFilter === 'All' ? data : data.filter(s => s.subject === currentFilter);

    const searchInput = document.getElementById('searchInput');
    if (searchInput && searchInput.value) {
        const q = searchInput.value.toLowerCase();
        filteredData = filteredData.filter(s => 
            s.name.toLowerCase().includes(q) || 
            s.roll_number.toLowerCase().includes(q) || 
            (s.email && s.email.toLowerCase().includes(q))
        );
    }

    const tbody = document.querySelector('#attendanceTable tbody');
    tbody.innerHTML = '';
    
    let presentCount = 0;
    let absentCount = 0;

    filteredData.forEach(student => {
        if (student.status === 'Present') presentCount++;
        if (student.status === 'Absent') absentCount++;

        const statusClass = student.status === 'Present' ? 'status-present' : (student.status === 'Absent' ? 'status-absent' : '');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${student.roll_number}</td>
            <td>${student.name}</td>
            <td>${student.subject}</td>
            <td>${student.email}</td>
            <td class="${statusClass}">${student.status}</td>
            <td class="btn-group">
                <button class="present-btn" onclick="markAttendance(${student.id}, 'Present', '${date}')">Present</button>
                <button class="absent-btn" onclick="markAttendance(${student.id}, 'Absent', '${date}')">Absent</button>
                <button class="delete-btn" onclick="deleteStudent(${student.id})">Del</button>
            </td>
            <td>${student.percentage}%</td>
        `;
        tbody.appendChild(tr);
    });

    const totalStudentsEl = document.getElementById('totalStudents');
    if (totalStudentsEl) {
        totalStudentsEl.innerText = filteredData.length;
        document.getElementById('totalPresent').innerText = presentCount;
        document.getElementById('totalAbsent').innerText = absentCount;
    }

    const ctxDaily = document.getElementById('dailyChart');
    if (ctxDaily) {
        if (dailyChartInstance) dailyChartInstance.destroy();
        dailyChartInstance = new Chart(ctxDaily, {
            type: 'doughnut',
            data: {
                labels: ['Present', 'Absent'],
                datasets: [{
                    data: [presentCount, absentCount],
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderWidth: 0
                }]
            },
            options: { responsive: true, maintainAspectRatio: false }
        });
    }
}

async function markAttendance(student_id, status, date) {
    await fetch('/api/attendance', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ student_id, status, date }) });
    loadRecords();
    loadOverallReport();
}

async function deleteStudent(student_id) {
    if (!confirm("Are you sure you want to delete this student and all their attendance records?")) return;
    await fetch(`/api/students/${student_id}`, { method: 'DELETE' });
    loadRecords();
    loadOverallReport();
}

const exportCsvBtn = document.getElementById('exportCsvBtn');
if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
        const table = document.getElementById("attendanceTable");
        let csv = [];
        for (let i = 0; i < table.rows.length; i++) {
            let row = [];
            let cols = table.rows[i].querySelectorAll("td, th");
            for (let j = 0; j < cols.length; j++) {
                if (j === 5) continue; // Skip the "Action" column (now index 5)
                let data = cols[j].innerText.replace(/"/g, '""');
                row.push('"' + data + '"');
            }
            csv.push(row.join(","));
        }
        const date = document.getElementById('attendanceDate').value || 'report';
        const subject = document.getElementById('subjectFilter') ? document.getElementById('subjectFilter').value : 'All';
        const filename = `Attendance_${subject}_${date}.csv`;
        
        const csvFile = new Blob([csv.join("\n")], {type: "text/csv"});
        const downloadLink = document.createElement("a");
        downloadLink.download = filename;
        downloadLink.href = window.URL.createObjectURL(csvFile);
        downloadLink.click();
    });
}

async function loadCaptcha() {
    try {
        const res = await fetch('/api/captcha');
        const data = await res.json();
        const loginText = document.getElementById('loginCaptchaText');
        const signupText = document.getElementById('signupCaptchaText');
        if (loginText) loginText.innerText = data.question;
        if (signupText) signupText.innerText = data.question;
    } catch (err) {
        console.error("Failed to load CAPTCHA");
    }
}

const refreshLoginCaptcha = document.getElementById('refreshLoginCaptcha');
const refreshSignupCaptcha = document.getElementById('refreshSignupCaptcha');
if (refreshLoginCaptcha) refreshLoginCaptcha.addEventListener('click', loadCaptcha);
if (refreshSignupCaptcha) refreshSignupCaptcha.addEventListener('click', loadCaptcha);
if (document.getElementById('loginCaptchaText')) loadCaptcha();

const helpModal = document.getElementById('helpModal');
const openHelp = document.getElementById('openHelp');
const closeHelp = document.getElementById('closeHelp');
if (helpModal && openHelp && closeHelp) {
    openHelp.addEventListener('click', (e) => {
        e.preventDefault();
        helpModal.classList.remove('hidden');
    });
    closeHelp.addEventListener('click', () => helpModal.classList.add('hidden'));
    window.addEventListener('click', (e) => {
        if (e.target === helpModal) helpModal.classList.add('hidden');
    });
}

async function loadOverallReport() {
    const res = await fetch('/api/overall_report');
    if (res.status === 401) return window.location.href = '/login';
    const data = await res.json();

    if (data.error) {
        console.error("Server Error:", data.error);
        return alert("Failed to load overall report: " + data.error);
    }

    const filter = document.getElementById('reportSubjectFilter');
    let currentFilter = 'All';
    if (filter) {
        currentFilter = filter.value;
        const uniqueSubjects = [...new Set(data.map(s => s.subject))].sort();
        if (filter.options.length <= 1 || filter.dataset.loaded !== "true") {
            filter.innerHTML = '<option value="All">All Subjects</option>';
            uniqueSubjects.forEach(sub => {
                const isSelected = sub === currentFilter ? 'selected' : '';
                filter.innerHTML += `<option value="${sub}" ${isSelected}>${sub}</option>`;
            });
            filter.dataset.loaded = "true";
            currentFilter = filter.value;
        }
    }

    const filteredData = currentFilter === 'All' ? data : data.filter(s => s.subject === currentFilter);

    const tbody = document.querySelector('#overallReportTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    filteredData.forEach(student => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${student.roll_number}</td>
            <td>${student.name}</td>
            <td>${student.subject}</td>
            <td>${student.email}</td>
            <td>${student.total_classes}</td>
            <td>${student.total_present}</td>
            <td>${student.total_absent}</td>
            <td>${student.percentage}%</td>
        `;
        tbody.appendChild(tr);
    });

    const subjectStats = {};
    filteredData.forEach(s => {
        if (!subjectStats[s.subject]) subjectStats[s.subject] = { sum: 0, count: 0 };
        subjectStats[s.subject].sum += s.percentage;
        subjectStats[s.subject].count++;
    });
    const labels = Object.keys(subjectStats);
    const avgData = labels.map(sub => (subjectStats[sub].sum / subjectStats[sub].count).toFixed(2));

    const ctxOverall = document.getElementById('overallChart');
    if (ctxOverall) {
        if (overallChartInstance) overallChartInstance.destroy();
        overallChartInstance = new Chart(ctxOverall, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Average Attendance %',
                    data: avgData,
                    backgroundColor: '#3b82f6',
                    borderRadius: 4
                }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
        });
    }
}

const exportReportCsvBtn = document.getElementById('exportReportCsvBtn');
if (exportReportCsvBtn) {
    exportReportCsvBtn.addEventListener('click', () => {
        const table = document.getElementById("overallReportTable");
        let csv = [];
        for (let i = 0; i < table.rows.length; i++) {
            let row = [];
            let cols = table.rows[i].querySelectorAll("td, th");
            for (let j = 0; j < cols.length; j++) {
                let data = cols[j].innerText.replace(/"/g, '""');
                row.push('"' + data + '"');
            }
            csv.push(row.join(","));
        }
        const subject = document.getElementById('reportSubjectFilter') ? document.getElementById('reportSubjectFilter').value : 'All';
        const filename = `Overall_Report_${subject}.csv`;
        
        const csvFile = new Blob([csv.join("\n")], {type: "text/csv"});
        const downloadLink = document.createElement("a");
        downloadLink.download = filename;
        downloadLink.href = window.URL.createObjectURL(csvFile);
        downloadLink.click();
    });
}