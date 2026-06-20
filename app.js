// StudyMate Application Logic

(function () {
  // --- APPLICATION STATE ---
  let state = {
    currentUser: null,
    goals: {
      targetGpa: 4.3,
      targetGradSchool: '서울대학교 대학원',
      targetCert: 'HSK 6급',
      weeklyTargetHours: 25,
      startDate: '2026-03-02',
      endDate: '2026-06-30'
    },
    subjects: ['중국어학개론', '중국문학사', '실용중국어회화', '시사중국어', '교양 영어'],
    schedules: [
      { id: '1', title: '중국문학사 기말고사', type: 'exam', subject: '중국문학사', date: '2026-06-24', importance: 'high' },
      { id: '2', title: '중국어학개론 과제 3', type: 'assignment', subject: '중국어학개론', date: '2026-06-22', importance: 'medium' },
      { id: '3', title: '교양 영어 과제', type: 'assignment', subject: '교양 영어', date: '2026-06-25', importance: 'low' },
      { id: '4', title: '실용중국어회화 수업', type: 'class', subject: '실용중국어회화', date: '2026-06-23', importance: 'medium' },
      { id: '5', title: '시사중국어 수업', type: 'class', subject: '시사중국어', date: '2026-06-25', importance: 'medium' }
    ],
    logs: [
      // Prepopulate past week logs to show statistics
      { id: 'l1', subject: '중국문학사', duration: 10800, startTime: '2026-06-15T09:00:00Z', note: '소설사 흐름 요약 정리' },
      { id: 'l2', subject: '실용중국어회화', duration: 7200, startTime: '2026-06-16T14:30:00Z', note: '회화 패턴 연습 및 복습' },
      { id: 'l3', subject: '중국어학개론', duration: 14400, startTime: '2026-06-17T10:00:00Z', note: '음운론 개념 노트 요약' },
      { id: 'l4', subject: '교양 영어', duration: 5400, startTime: '2026-06-18T16:00:00Z', note: '에세이 초고 작성 및 단어 정리' },
      { id: 'l5', subject: '중국문학사', duration: 18000, startTime: '2026-06-19T13:00:00Z', note: '시가 문학 핵심 기출분석' }
    ],
    friends: [
      { name: '김철수', dept: '경영학과', email: 'chulsoo@univ.ac.kr', weeklyHours: 22.5 },
      { name: '이영희', dept: '국어국문학과', email: 'younghee@univ.ac.kr', weeklyHours: 18.2 },
      { name: '박민수', dept: '컴퓨터공학과', email: 'minsu@univ.ac.kr', weeklyHours: 28.6 }
    ],
    cheers: [
      { sender: '박민수', message: '이번 주 공부량 엄청나네! 같이 끝까지 달려보자구!' },
      { sender: '이영희', message: '시험 공부 힘내세요! 중국어학개론 화이팅!' }
    ],
    currentYearMonth: new Date(2026, 5) // June 2026
  };

  // --- TIMER VARIABLES ---
  let timerInterval = null;
  let timerSeconds = 0;
  let timerStatus = 'stopped'; // stopped, running, paused
  let timerStartTime = null;

  // --- HELPER FUNCTIONS ---
  function showToast(message, type = 'info') {
    const toast = document.getElementById('toast-message');
    const toastText = document.getElementById('toast-text');
    const toastIcon = document.getElementById('toast-icon');

    toastText.textContent = message;
    
    // Set icon based on alert type
    toastIcon.className = 'fa-solid toast-icon ';
    if (type === 'success') {
      toastIcon.className += 'fa-circle-check';
      toastIcon.style.color = 'var(--color-success)';
    } else if (type === 'warning') {
      toastIcon.className += 'fa-triangle-exclamation';
      toastIcon.style.color = 'var(--color-warning)';
    } else if (type === 'error') {
      toastIcon.className += 'fa-circle-exclamation';
      toastIcon.style.color = 'var(--color-danger)';
    } else {
      toastIcon.className += 'fa-bell';
      toastIcon.style.color = 'var(--color-primary)';
    }

    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  function saveState() {
    localStorage.setItem('studymate_state', JSON.stringify(state));
  }

  function loadState() {
    const saved = localStorage.getItem('studymate_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Date parsing helper
        parsed.currentYearMonth = new Date(parsed.currentYearMonth);
        state = parsed;
      } catch (e) {
        console.error('Failed to parse saved state, using defaults');
      }
    }
  }

  // Check login state on boot
  function checkLogin() {
    const loggedIn = localStorage.getItem('studymate_logged_in');
    const savedUser = localStorage.getItem('studymate_current_user');
    if (loggedIn === 'true' && savedUser) {
      state.currentUser = JSON.parse(savedUser);
      initializeDashboardUI();
      document.getElementById('auth-screen').style.display = 'none';
      document.getElementById('app-screen').style.display = 'flex';
      showToast(`${state.currentUser.name}님, 환영합니다! AI 코치가 활성화되었습니다.`, 'success');
      return true;
    }
    return false;
  }

  // --- ROUTING ---
  window.appRouter = function (viewName) {
    // Hide all views
    document.querySelectorAll('.view-section').forEach(view => {
      view.classList.remove('active');
    });

    // Remove active sidebar state
    document.querySelectorAll('.sidebar-menu-item').forEach(item => {
      item.classList.remove('active');
    });

    // Activate selected view & sidebar button
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
      targetView.classList.add('active');
    }
    const targetMenu = document.querySelector(`.sidebar-menu-item[data-view="${viewName}"]`);
    if (targetMenu) {
      targetMenu.classList.add('active');
    }

    // Refresh view specific contents
    if (viewName === 'dashboard') {
      initializeDashboardUI();
    } else if (viewName === 'planner') {
      renderCalendar();
      populatePlannerForms();
    } else if (viewName === 'timer') {
      renderTimerLogs();
    } else if (viewName === 'coach') {
      renderAICoachUI();
    } else if (viewName === 'stats') {
      renderStatsUI('day');
    } else if (viewName === 'friends') {
      renderFriendsUI();
    } else if (viewName === 'settings') {
      populateSettingsUI();
    }
  };

  // --- AUTHENTICATION FLOW ---
  document.getElementById('go-signup').addEventListener('click', () => {
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('signup-form').style.display = 'flex';
    document.getElementById('auth-title').textContent = '새로운 학업 파트너를 시작해 보세요';
  });

  document.getElementById('go-login').addEventListener('click', () => {
    document.getElementById('signup-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'flex';
    document.getElementById('auth-title').textContent = 'AI 기반 대학생 학습 코칭 시스템';
  });

  // Mock Authentication Login
  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const keepLogin = document.getElementById('login-auto').checked;

    // Simplistic default test credentials & validation
    if (email === 'test@test.com' && password === 'test') {
      state.currentUser = {
        email: email,
        name: '고예은',
        school: '한국대학교',
        dept: '중어중문학과'
      };
    } else {
      // General login creates a mock user based on email
      const name = email.split('@')[0];
      state.currentUser = {
        email: email,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        school: '한국대학교',
        dept: '학부생'
      };
    }

    if (keepLogin) {
      localStorage.setItem('studymate_logged_in', 'true');
    }
    localStorage.setItem('studymate_current_user', JSON.stringify(state.currentUser));
    
    initializeDashboardUI();
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'flex';
    showToast(`${state.currentUser.name}님, 어서오세요!`, 'success');
    window.appRouter('dashboard');
  });

  // Mock Signup Form
  document.getElementById('signup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;
    const name = document.getElementById('signup-name').value;
    const school = document.getElementById('signup-school').value;
    const dept = document.getElementById('signup-dept').value;

    state.currentUser = {
      email,
      name,
      school,
      dept
    };

    localStorage.setItem('studymate_logged_in', 'true');
    localStorage.setItem('studymate_current_user', JSON.stringify(state.currentUser));
    saveState();

    initializeDashboardUI();
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'flex';
    showToast('회원가입에 성공했습니다! 스터디메이트에 오신 것을 환영합니다.', 'success');
    window.appRouter('dashboard');
  });

  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('studymate_logged_in');
    localStorage.removeItem('studymate_current_user');
    state.currentUser = null;
    document.getElementById('app-screen').style.display = 'none';
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('login-form').reset();
    document.getElementById('signup-form').reset();
    showToast('로그아웃 되었습니다.');
  });

  // --- INITIALIZE UI STATE ---
  function initializeDashboardUI() {
    if (!state.currentUser) return;
    
    // Header names
    document.getElementById('user-display-name').textContent = state.currentUser.name;
    document.getElementById('user-display-dept').textContent = state.currentUser.dept;
    document.getElementById('user-avatar-char').textContent = state.currentUser.name.substring(0, 1);
    document.getElementById('user-display-gpa').textContent = `목표: ${state.goals.targetGpa} / 4.5`;

    // Badges in Goals panel
    document.getElementById('dash-gpa-target-badge').textContent = `목표 학점: ${state.goals.targetGpa}`;
    document.getElementById('dash-cert-target-badge').textContent = `자격증: ${state.goals.targetCert || '미등록'}`;

    // Subject dropdowns
    const quickTimerSubject = document.getElementById('quick-timer-subject');
    quickTimerSubject.innerHTML = '';
    state.subjects.forEach(subject => {
      const option = document.createElement('option');
      option.value = subject;
      option.textContent = subject;
      quickTimerSubject.appendChild(option);
    });

    const timerSubjectSelect = document.getElementById('timer-subject-select');
    timerSubjectSelect.innerHTML = '';
    state.subjects.forEach(subject => {
      const option = document.createElement('option');
      option.value = subject;
      option.textContent = subject;
      timerSubjectSelect.appendChild(option);
    });

    // Load AI Coach Tip on Dashboard
    if (window.AIEngine) {
      const feedback = window.AIEngine.generateFeedback(state.logs, state.schedules, state.goals);
      const randomAdvice = feedback.adviceList[Math.floor(Math.random() * feedback.adviceList.length)];
      if (randomAdvice) {
        document.getElementById('dashboard-ai-tip').innerHTML = `<strong>[${randomAdvice.title}]</strong> ${randomAdvice.content}`;
      } else {
        document.getElementById('dashboard-ai-tip').textContent = '금주 학습 목표를 수립하고 타이머로 기록을 축적해 맞춤 피드백을 활성화하세요.';
      }
      
      // Goals hours comparison
      document.getElementById('dash-goal-hours').textContent = `${(state.goals.weeklyTargetHours / 7).toFixed(1)} h`;
      
      // Calculate today's completed study hours
      const today = new Date();
      today.setHours(0,0,0,0);
      const todayLogs = state.logs.filter(log => {
        const logDate = new Date(log.startTime);
        logDate.setHours(0,0,0,0);
        return logDate.getTime() === today.getTime();
      });
      const todaySeconds = todayLogs.reduce((sum, l) => sum + l.duration, 0);
      document.getElementById('dash-done-hours').textContent = `${(todaySeconds / 3600).toFixed(1)} h`;
    }

    // Populate dashboard schedule list (upcoming 3 days)
    const schedList = document.getElementById('dashboard-schedule-list');
    schedList.innerHTML = '';
    const today = new Date();
    today.setHours(0,0,0,0);

    const upcomingSchedules = state.schedules.filter(s => {
      const sDate = new Date(s.date);
      return sDate >= today;
    }).sort((a,b) => new Date(a.date) - new Date(b.date)).slice(0, 4);

    if (upcomingSchedules.length === 0) {
      schedList.innerHTML = `
        <div class="empty-placeholder">
          <i class="fa-solid fa-calendar-xmark"></i>
          <p style="font-size: 0.8rem;">예정된 학업 일정이 없습니다.</p>
        </div>`;
    } else {
      upcomingSchedules.forEach(sched => {
        const item = document.createElement('div');
        item.className = 'list-item';
        
        let typeBadge = '';
        if (sched.type === 'exam') typeBadge = `<span class="badge badge-high">시험</span>`;
        if (sched.type === 'assignment') typeBadge = `<span class="badge badge-medium">과제</span>`;
        if (sched.type === 'class') typeBadge = `<span class="badge badge-info">수업</span>`;
        if (sched.type === 'aiplan') typeBadge = `<span class="badge badge-low" style="background: rgba(139, 92, 246, 0.15); color: #c084fc;">AI계획</span>`;

        item.innerHTML = `
          <div class="list-item-main">
            <div class="list-item-icon">
              <i class="fa-solid ${sched.type === 'exam' ? 'fa-file-signature' : (sched.type === 'assignment' ? 'fa-pencil' : 'fa-chalkboard-user')}"></i>
            </div>
            <div>
              <div class="list-item-title">${sched.title}</div>
              <div class="list-item-sub">${sched.subject} | ${sched.date}</div>
            </div>
          </div>
          <div class="list-item-meta">
            ${typeBadge}
          </div>
        `;
        schedList.appendChild(item);
      });
    }
  }

  // --- CALENDAR & SCHEDULER ---
  function renderCalendar() {
    const calendarContainer = document.getElementById('calendar-grid-container');
    
    // Clear previous dynamic days (keep labels which are the first 7 elements)
    const labels = calendarContainer.querySelectorAll('.calendar-day-label');
    calendarContainer.innerHTML = '';
    labels.forEach(label => calendarContainer.appendChild(label));

    const year = state.currentYearMonth.getFullYear();
    const month = state.currentYearMonth.getMonth();
    
    document.getElementById('calendar-month-year').textContent = `${year}년 ${month + 1}월`;

    // First day of the month
    const firstDay = new Date(year, month, 1).getDay();
    // Number of days in month
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Fill in empty prefix boxes
    for (let i = 0; i < firstDay; i++) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'calendar-day empty';
      calendarContainer.appendChild(emptyDiv);
    }

    // Fill in active calendar days
    for (let day = 1; day <= totalDays; day++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      const dayDiv = document.createElement('div');
      dayDiv.className = 'calendar-day';
      
      // Mark today
      const todayDate = new Date();
      if (todayDate.getFullYear() === year && todayDate.getMonth() === month && todayDate.getDate() === day) {
        dayDiv.classList.add('today');
      }

      // Add click handler to add schedule directly on this date
      dayDiv.addEventListener('click', () => {
        document.getElementById('sched-date').value = dateString;
        openModal('add-schedule-modal');
      });

      // Filter events on this day
      const dayEvents = state.schedules.filter(s => s.date === dateString);

      let eventsHtml = '';
      dayEvents.forEach(evt => {
        let typeClass = evt.type;
        if (evt.type === 'aiplan') typeClass = 'aiplan';
        eventsHtml += `<div class="calendar-event-dot ${typeClass}" title="${evt.title}">${evt.title}</div>`;
      });

      dayDiv.innerHTML = `
        <div class="calendar-day-num">${day}</div>
        <div class="calendar-events">
          ${eventsHtml}
        </div>
      `;

      calendarContainer.appendChild(dayDiv);
    }
  }

  // Previous and Next month controls
  document.getElementById('prev-month-btn').addEventListener('click', () => {
    state.currentYearMonth.setMonth(state.currentYearMonth.getMonth() - 1);
    renderCalendar();
  });

  document.getElementById('next-month-btn').addEventListener('click', () => {
    state.currentYearMonth.setMonth(state.currentYearMonth.getMonth() + 1);
    renderCalendar();
  });

  // Modal actions
  function openModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
  }
  function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
  }

  document.getElementById('add-schedule-btn').addEventListener('click', () => {
    // Default date is today
    document.getElementById('sched-date').value = new Date().toISOString().split('T')[0];
    openModal('add-schedule-modal');
  });

  document.getElementById('close-schedule-modal').addEventListener('click', () => closeModal('add-schedule-modal'));
  document.getElementById('cancel-schedule-modal').addEventListener('click', () => closeModal('add-schedule-modal'));

  // Submit Schedule Form
  document.getElementById('schedule-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('sched-title').value;
    const type = document.getElementById('sched-type').value;
    const subject = document.getElementById('sched-subject').value;
    const date = document.getElementById('sched-date').value;
    const importance = document.getElementById('sched-importance').value;

    const newSched = {
      id: Date.now().toString(),
      title,
      type,
      subject,
      date,
      importance
    };

    state.schedules.push(newSched);
    
    // Add subject if not in list
    if (subject && !state.subjects.includes(subject)) {
      state.subjects.push(subject);
    }

    saveState();
    closeModal('add-schedule-modal');
    document.getElementById('schedule-form').reset();
    renderCalendar();
    showToast('일정이 성공적으로 추가되었습니다!', 'success');
  });

  // Goals Settings Form Submit
  function populatePlannerForms() {
    document.getElementById('goal-gpa').value = state.goals.targetGpa;
    document.getElementById('goal-gradschool').value = state.goals.targetGradSchool;
    document.getElementById('goal-cert').value = state.goals.targetCert;
    document.getElementById('goal-weekly-hours').value = state.goals.weeklyTargetHours;
    document.getElementById('goal-start-date').value = state.goals.startDate;
    document.getElementById('goal-end-date').value = state.goals.endDate;
  }

  document.getElementById('goals-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.goals.targetGpa = parseFloat(document.getElementById('goal-gpa').value);
    state.goals.targetGradSchool = document.getElementById('goal-gradschool').value;
    state.goals.targetCert = document.getElementById('goal-cert').value;
    state.goals.weeklyTargetHours = parseInt(document.getElementById('goal-weekly-hours').value);
    state.goals.startDate = document.getElementById('goal-start-date').value;
    state.goals.endDate = document.getElementById('goal-end-date').value;

    saveState();
    initializeDashboardUI();
    showToast('학업 목표가 성공적으로 업데이트되었습니다!', 'success');
  });

  // AI Auto Planner Generation
  document.getElementById('ai-generate-plan-btn').addEventListener('click', () => {
    if (!window.AIEngine) {
      showToast('AI 엔진 로드에 실패했습니다. 다시 시도해 주세요.', 'error');
      return;
    }

    // Clean existing AI recommended plans to avoid duplicates
    state.schedules = state.schedules.filter(s => s.type !== 'aiplan');

    // Run AI plan distribution
    const weeklyTarget = state.goals.weeklyTargetHours;
    const aiPlan = window.AIEngine.generateAIPlan(state.schedules, weeklyTarget);

    // Save generated plans as schedules
    aiPlan.forEach(dayPlan => {
      dayPlan.tasks.forEach((task, idx) => {
        state.schedules.push({
          id: `ai-${dayPlan.date}-${idx}`,
          title: `[AI추천] ${task.subject} ${task.hours}시간`,
          type: 'aiplan',
          subject: task.subject,
          date: dayPlan.date,
          importance: 'low'
        });
      });
    });

    saveState();
    renderCalendar();
    showToast('AI가 학업량 분석을 바탕으로 최적화된 공부 계획을 자동 배정했습니다!', 'success');
  });

  // --- TIMER & STUDY RECORD ---
  window.startQuickTimer = function() {
    const selected = document.getElementById('quick-timer-subject').value;
    document.getElementById('timer-subject-select').value = selected;
    window.appRouter('timer');
  };

  const timerDigits = document.getElementById('timer-digits');
  const timerStatusLabel = document.getElementById('timer-status');
  const timerRing = document.getElementById('timer-progress-ring');
  const startBtn = document.getElementById('timer-start-btn');
  const pauseBtn = document.getElementById('timer-pause-btn');
  const stopBtn = document.getElementById('timer-stop-btn');

  function updateTimerDisplay() {
    const hrs = Math.floor(timerSeconds / 3600);
    const mins = Math.floor((timerSeconds % 3600) / 60);
    const secs = timerSeconds % 60;
    
    timerDigits.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    
    // Circular progress indicator (stroke-dasharray = 691, lets represent progress on a 60 min loop or custom)
    const progress = (timerSeconds % 3600) / 3600;
    const offset = 691 - (progress * 691);
    timerRing.style.strokeDashoffset = offset;
  }

  startBtn.addEventListener('click', () => {
    if (timerStatus === 'stopped' || timerStatus === 'paused') {
      timerStatus = 'running';
      timerStartTime = timerStartTime || new Date().toISOString();
      
      startBtn.style.display = 'none';
      pauseBtn.style.display = 'inline-flex';
      stopBtn.style.display = 'inline-flex';
      timerStatusLabel.textContent = '집중하는 중...';
      timerStatusLabel.style.color = 'var(--color-primary)';
      
      timerInterval = setInterval(() => {
        timerSeconds++;
        updateTimerDisplay();
      }, 1000);
    }
  });

  pauseBtn.addEventListener('click', () => {
    if (timerStatus === 'running') {
      timerStatus = 'paused';
      clearInterval(timerInterval);
      
      pauseBtn.style.display = 'none';
      startBtn.style.display = 'inline-flex';
      timerStatusLabel.textContent = '일시 정지됨';
      timerStatusLabel.style.color = 'var(--color-warning)';
    }
  });

  stopBtn.addEventListener('click', () => {
    if (timerStatus === 'running' || timerStatus === 'paused') {
      clearInterval(timerInterval);
      
      // Save record
      const subject = document.getElementById('timer-subject-select').value;
      const note = document.getElementById('timer-note').value.trim() || '학습 타이머 기록';
      
      if (timerSeconds > 5) { // Log only if studied for more than 5 seconds
        const newLog = {
          id: Date.now().toString(),
          subject,
          duration: timerSeconds,
          startTime: timerStartTime,
          note
        };
        state.logs.push(newLog);
        saveState();
        showToast(`수고하셨습니다! ${Math.round(timerSeconds/60)}분간의 학습 기록이 추가되었습니다.`, 'success');
      } else {
        showToast('측정 시간이 너무 짧아 기록이 저장되지 않았습니다.', 'warning');
      }
      
      // Reset Timer state
      timerSeconds = 0;
      timerStatus = 'stopped';
      timerStartTime = null;
      updateTimerDisplay();
      
      startBtn.style.display = 'inline-flex';
      pauseBtn.style.display = 'none';
      stopBtn.style.display = 'none';
      timerStatusLabel.textContent = '공부 대기 중';
      timerStatusLabel.style.color = 'var(--text-secondary)';
      document.getElementById('timer-note').value = '';
      
      renderTimerLogs();
      initializeDashboardUI();
    }
  });

  // Filter study logs in timer logs view
  const logPeriodFilter = document.getElementById('log-filter-period');
  logPeriodFilter.addEventListener('change', () => {
    renderTimerLogs();
  });

  function renderTimerLogs() {
    const list = document.getElementById('timer-logs-list');
    list.innerHTML = '';

    const filterVal = logPeriodFilter.value;
    const now = new Date();
    let cutoff = null;

    if (filterVal === 'day') {
      cutoff = new Date(); cutoff.setHours(0,0,0,0);
    } else if (filterVal === 'week') {
      cutoff = new Date(); cutoff.setDate(now.getDate() - 7);
    } else if (filterVal === 'month') {
      cutoff = new Date(); cutoff.setMonth(now.getMonth() - 1);
    }

    let filteredLogs = state.logs;
    if (cutoff) {
      filteredLogs = state.logs.filter(log => new Date(log.startTime) >= cutoff);
    }

    filteredLogs = filteredLogs.sort((a,b) => new Date(b.startTime) - new Date(a.startTime));

    if (filteredLogs.length === 0) {
      list.innerHTML = `
        <div class="empty-placeholder">
          <i class="fa-solid fa-clock"></i>
          <p>저장된 공부 기록이 없습니다.</p>
        </div>`;
    } else {
      filteredLogs.forEach(log => {
        const item = document.createElement('div');
        item.className = 'list-item';
        
        const logDate = new Date(log.startTime).toLocaleDateString('ko-KR', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });

        const hrs = Math.floor(log.duration / 3600);
        const mins = Math.round((log.duration % 3600) / 60);
        let timeStr = '';
        if (hrs > 0) timeStr += `${hrs}시간 `;
        timeStr += `${mins}분`;

        item.innerHTML = `
          <div class="list-item-main">
            <div class="list-item-icon">
              <i class="fa-solid fa-circle-check" style="color: var(--color-success);"></i>
            </div>
            <div>
              <div class="list-item-title">${log.subject}</div>
              <div class="list-item-sub" style="font-weight: 500;">노트: ${log.note}</div>
              <div class="list-item-sub">${logDate}</div>
            </div>
          </div>
          <div class="list-item-meta">
            <span class="ranking-time" style="font-size: 0.95rem;">${timeStr}</span>
            <button class="btn-secondary btn-sm" style="display: block; margin-top: 5px; color: var(--color-danger); border: none; background: transparent; padding: 0;" onclick="window.deleteStudyLog('${log.id}')"><i class="fa-solid fa-trash-can"></i></button>
          </div>
        `;
        list.appendChild(item);
      });
    }
  }

  window.deleteStudyLog = function(logId) {
    if (confirm('해당 공부 기록을 정말 삭제하시겠습니까?')) {
      state.logs = state.logs.filter(l => l.id !== logId);
      saveState();
      renderTimerLogs();
      initializeDashboardUI();
      showToast('학습 기록이 삭제되었습니다.', 'warning');
    }
  };

  // --- AI COACH VIEW RENDER ---
  function renderAICoachUI() {
    if (!window.AIEngine) return;

    const feedback = window.AIEngine.generateFeedback(state.logs, state.schedules, state.goals);

    // Render advice items
    const feedbackList = document.getElementById('coach-feedback-list');
    feedbackList.innerHTML = '';
    
    feedback.adviceList.forEach(advice => {
      const card = document.createElement('div');
      card.className = `feedback-card ${advice.type}`;
      
      let icon = 'fa-lightbulb';
      if (advice.type === 'warning') icon = 'fa-triangle-exclamation';
      if (advice.type === 'success') icon = 'fa-circle-check';
      if (advice.type === 'alert') icon = 'fa-bell';
      if (advice.type === 'coach') icon = 'fa-graduation-cap';

      card.innerHTML = `
        <h4><i class="fa-solid ${icon}"></i> ${advice.title}</h4>
        <p>${advice.content}</p>
      `;
      feedbackList.appendChild(card);
    });

    // Render Peak Concentration Hour
    document.getElementById('coach-peak-time-text').innerHTML = feedback.concentrationAdvice;

    // Render Exam Prep Priorities
    const priorityList = document.getElementById('coach-priority-list');
    priorityList.innerHTML = '';

    const priorityItems = window.AIEngine.analyzeExamPrep(state.schedules);
    if (priorityItems.length === 0) {
      priorityList.innerHTML = `
        <div class="empty-placeholder">
          <i class="fa-solid fa-clipboard-list"></i>
          <p>등록된 기한 한정 학습 일정(시험, 과제)이 없습니다.</p>
        </div>`;
    } else {
      priorityItems.forEach(item => {
        const div = document.createElement('div');
        div.className = 'list-item';

        let badgeClass = 'badge-medium';
        if (item.priorityLevel === 'High') badgeClass = 'badge-high';
        if (item.priorityLevel === 'Low') badgeClass = 'badge-low';

        div.innerHTML = `
          <div class="list-item-main">
            <div class="list-item-icon">
              <i class="fa-solid fa-list-check"></i>
            </div>
            <div>
              <div class="list-item-title">${item.title}</div>
              <div class="list-item-sub">과목: ${item.subject} | ${item.daysRemaining}일 남음 (${item.date})</div>
              <div class="list-item-sub" style="color: var(--text-secondary);">추천 학습량: 최소 ${item.expectedHours}시간</div>
            </div>
          </div>
          <div class="list-item-meta">
            <span class="badge ${badgeClass}">${item.priorityLevel} 우선순위</span>
          </div>
        `;
        priorityList.appendChild(div);
      });
    }
  }

  // Refresh analysis manual trigger
  document.getElementById('coach-refresh-btn').addEventListener('click', () => {
    renderAICoachUI();
    showToast('AI 코치 학습 분석 데이터가 동기화되었습니다.', 'success');
  });

  // --- STATISTICS VIEW RENDER ---
  const statsTabs = document.querySelectorAll('.stats-tab');
  statsTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      statsTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderStatsUI(tab.dataset.range);
    });
  });

  function renderStatsUI(range) {
    const container = document.getElementById('stats-chart-container');
    const chartTitle = document.getElementById('stats-chart-title');
    container.innerHTML = '';

    const now = new Date();
    let dataPoints = [];
    
    if (range === 'day') {
      chartTitle.innerHTML = `<i class="fa-solid fa-chart-column"></i> 최근 7일 일일 공부 시간`;
      // Fetch stats for the last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        const displayLabel = d.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
        
        const dayLogs = state.logs.filter(log => log.startTime && log.startTime.split('T')[0] === dStr);
        const totalHours = parseFloat((dayLogs.reduce((sum, l) => sum + l.duration, 0) / 3600).toFixed(1));
        
        dataPoints.push({ label: displayLabel, value: totalHours });
      }
    } else if (range === 'week') {
      chartTitle.innerHTML = `<i class="fa-solid fa-chart-column"></i> 최근 4주 주간 공부 시간`;
      // Weekly analysis mockup
      const weeks = ['3주 전', '2주 전', '지난 주', '이번 주'];
      const baseValues = [15.4, 18.2, 21.0, 0];
      
      // Calculate active week total
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(now.getDate() - 7);
      const activeWeekLogs = state.logs.filter(log => new Date(log.startTime) >= oneWeekAgo);
      const activeWeekHours = parseFloat((activeWeekLogs.reduce((sum, l) => sum + l.duration, 0) / 3600).toFixed(1));
      baseValues[3] = activeWeekHours;

      weeks.forEach((w, idx) => {
        dataPoints.push({ label: w, value: baseValues[idx] });
      });
    } else {
      chartTitle.innerHTML = `<i class="fa-solid fa-chart-column"></i> 연간 월별 공부 시간`;
      // Monthly analysis
      const months = ['1월', '2월', '3월', '4월', '5월', '6월'];
      const baseValues = [35.0, 42.0, 58.5, 62.1, 70.0, 0];
      
      const currentMonthLogs = state.logs.filter(log => {
        const d = new Date(log.startTime);
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      });
      const currentMonthHours = parseFloat((currentMonthLogs.reduce((sum, l) => sum + l.duration, 0) / 3600).toFixed(1));
      baseValues[5] = currentMonthHours;

      months.forEach((m, idx) => {
        dataPoints.push({ label: m, value: baseValues[idx] });
      });
    }

    // Determine max value for ratio calculations
    const maxVal = Math.max(...dataPoints.map(dp => dp.value), 4); // Min ceiling 4 hours

    // Render bars
    dataPoints.forEach(dp => {
      const wrap = document.createElement('div');
      wrap.className = 'chart-bar-wrapper';
      
      const heightPercent = Math.max(8, Math.round((dp.value / maxVal) * 80)); // scale max at 80% box height

      wrap.innerHTML = `
        <div class="chart-bar" style="height: ${heightPercent}%;">
          <div class="chart-bar-val">${dp.value}h</div>
        </div>
        <div class="chart-bar-label">${dp.label}</div>
      `;
      container.appendChild(wrap);
    });

    // Subject Ratio progress bars
    const ratiosWrap = document.getElementById('stats-subject-ratios');
    ratiosWrap.innerHTML = '';

    const subjectTimes = {};
    let totalSeconds = 0;
    state.logs.forEach(log => {
      subjectTimes[log.subject] = (subjectTimes[log.subject] || 0) + log.duration;
      totalSeconds += log.duration;
    });

    if (totalSeconds === 0) {
      ratiosWrap.innerHTML = `
        <div class="empty-placeholder">
          <i class="fa-solid fa-chart-pie"></i>
          <p>통계를 산출할 학습 이력이 부족합니다.</p>
        </div>`;
    } else {
      state.subjects.forEach(subject => {
        const seconds = subjectTimes[subject] || 0;
        const hours = parseFloat((seconds / 3600).toFixed(1));
        const percentage = Math.round((seconds / totalSeconds) * 100) || 0;

        const item = document.createElement('div');
        item.className = 'sub-ratio-bar-item';
        item.innerHTML = `
          <div class="sub-ratio-info">
            <span class="sub-ratio-name">${subject}</span>
            <span class="sub-ratio-percent">${hours}시간 (${percentage}%)</span>
          </div>
          <div class="sub-ratio-track">
            <div class="sub-ratio-fill" style="width: ${percentage}%;"></div>
          </div>
        `;
        ratiosWrap.appendChild(item);
      });
    }
  }

  // --- FRIENDS & RANKING VIEW RENDER ---
  let selectedCheerFriend = null;

  function renderFriendsUI() {
    // Shared Goal Box in Friend View
    const sharedGoalText = document.getElementById('friends-my-shared-goals');
    sharedGoalText.innerHTML = `
      • 목표 평점: <strong>${state.goals.targetGpa}</strong> / 4.5<br>
      • 준비 자격증: <strong>${state.goals.targetCert || '미등록'}</strong><br>
      • 목표 대학원: <strong>${state.goals.targetGradSchool || '미등록'}</strong>
    `;

    // Leaderboard creation
    const leaderboardList = document.getElementById('friends-ranking-list');
    leaderboardList.innerHTML = '';

    // Calculate current user weekly study hours
    const now = new Date();
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(now.getDate() - 7);
    const recentLogs = state.logs.filter(log => new Date(log.startTime) >= oneWeekAgo);
    const currentUserWeeklyHours = parseFloat((recentLogs.reduce((sum, l) => sum + l.duration, 0) / 3600).toFixed(1));

    // Combine current user with other mates
    const combinedLeaderboard = [
      { name: `${state.currentUser.name} (나)`, dept: state.currentUser.dept, weeklyHours: currentUserWeeklyHours, isMe: true },
      ...state.friends
    ].sort((a,b) => b.weeklyHours - a.weeklyHours);

    combinedLeaderboard.forEach((user, index) => {
      const item = document.createElement('div');
      item.className = 'ranking-item';
      
      let rankClass = '';
      if (index === 0) rankClass = 'gold';
      if (index === 1) rankClass = 'silver';
      if (index === 2) rankClass = 'bronze';
      
      if (index < 3) {
        item.classList.add('top-3');
      }

      let actionHtml = '';
      if (user.isMe) {
        actionHtml = `<span class="badge badge-info" style="font-size: 0.65rem;">ME</span>`;
      } else {
        actionHtml = `<button class="btn-primary btn-sm" onclick="window.openCheerModal('${user.name}')"><i class="fa-solid fa-heart"></i> 응원</button>`;
      }

      item.innerHTML = `
        <div class="ranking-item-left">
          <div class="ranking-position ${rankClass}">${index + 1}</div>
          <div class="ranking-avatar">${user.name.substring(0,1)}</div>
          <div>
            <div class="ranking-name">${user.name}</div>
            <div class="ranking-dept">${user.dept}</div>
          </div>
        </div>
        <div class="d-flex align-center gap-15">
          <div class="ranking-time">${user.weeklyHours}h</div>
          ${actionHtml}
        </div>
      `;
      leaderboardList.appendChild(item);
    });
  }

  // Open cheer dialog
  window.openCheerModal = function(friendName) {
    selectedCheerFriend = friendName;
    document.getElementById('cheer-modal-title').innerHTML = `<i class="fa-solid fa-heart" style="color: var(--color-primary);"></i> ${friendName} 응원하기`;
    document.getElementById('cheer-message-text').value = '';
    openModal('cheer-friend-modal');
  };

  document.getElementById('close-cheer-modal').addEventListener('click', () => closeModal('cheer-friend-modal'));
  document.getElementById('cancel-cheer-modal').addEventListener('click', () => closeModal('cheer-friend-modal'));

  document.getElementById('send-cheer-submit-btn').addEventListener('click', () => {
    const msg = document.getElementById('cheer-message-text').value.trim();
    if (!msg) {
      showToast('메시지를 입력하세요.', 'warning');
      return;
    }
    
    closeModal('cheer-friend-modal');
    showToast(`${selectedCheerFriend} 메이트에게 응원 편지가 전송되었습니다!`, 'success');
  });

  // Friend Search Form Submit
  document.getElementById('friend-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('friend-search-email').value;

    if (email === state.currentUser.email) {
      showToast('자기 자신은 친구로 추가할 수 없습니다.', 'warning');
      return;
    }

    // Mock search check
    const matched = state.friends.find(f => f.email === email);
    if (matched) {
      showToast('이미 등록된 학습 메이트입니다.', 'warning');
    } else {
      // Simulate adding a friend
      const newFriendName = email.split('@')[0];
      const newFriend = {
        name: newFriendName.charAt(0).toUpperCase() + newFriendName.slice(1),
        dept: '일반학과',
        email: email,
        weeklyHours: 12.0
      };
      
      state.friends.push(newFriend);
      saveState();
      renderFriendsUI();
      document.getElementById('friend-search-form').reset();
      showToast(`${newFriend.name} 메이트를 추가했습니다! 랭킹을 확인해 보세요.`, 'success');
    }
  });

  // --- SETTINGS VIEW ---
  function populateSettingsUI() {
    document.getElementById('settings-name').value = state.currentUser.name;
    document.getElementById('settings-school').value = state.currentUser.school;
    document.getElementById('settings-dept').value = state.currentUser.dept;
  }

  document.getElementById('settings-profile-form').addEventListener('submit', (e) => {
    e.preventDefault();
    state.currentUser.name = document.getElementById('settings-name').value;
    state.currentUser.school = document.getElementById('settings-school').value;
    state.currentUser.dept = document.getElementById('settings-dept').value;

    localStorage.setItem('studymate_current_user', JSON.stringify(state.currentUser));
    saveState();
    initializeDashboardUI();
    showToast('프로필 정보가 수정되었습니다.', 'success');
  });

  document.getElementById('settings-password-form').addEventListener('submit', (e) => {
    e.preventDefault();
    document.getElementById('settings-password-form').reset();
    showToast('비밀번호가 변경되었습니다.', 'success');
  });

  document.getElementById('settings-delete-account-btn').addEventListener('click', () => {
    if (confirm('스터디메이트 서비스를 정말 탈퇴하시겠습니까? 모든 학습 통계와 목표 정보가 영구 삭제됩니다.')) {
      localStorage.clear();
      state = null;
      window.location.reload();
    }
  });

  // --- BOOT STRAPPING ---
  document.addEventListener('DOMContentLoaded', () => {
    loadState();
    
    // Bind navigation buttons
    document.querySelectorAll('.sidebar-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        window.appRouter(item.dataset.view);
      });
    });

    const isUserLoggedIn = checkLogin();
    if (isUserLoggedIn) {
      window.appRouter('dashboard');
    }
  });

})();
