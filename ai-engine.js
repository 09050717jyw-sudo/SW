// AI Coaching Engine for StudyMate

const AIEngine = {
  // 1. Exam Prep Analysis and Priority Recommendation
  analyzeExamPrep: function(schedules) {
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const upcomingTasks = schedules.filter(item => {
      if (item.type !== 'exam' && item.type !== 'assignment') return false;
      const targetDate = new Date(item.date);
      return targetDate >= today;
    });

    return upcomingTasks.map(task => {
      const targetDate = new Date(task.date);
      const diffTime = targetDate - today;
      const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
      
      // Calculate Urgency & Weight
      // Priority Score = (Weight / DaysRemaining)
      let weight = 3; // Default Medium
      if (task.importance === 'high') weight = 5;
      if (task.importance === 'low') weight = 1.5;
      
      let priorityScore = 0;
      if (daysRemaining === 0) {
        priorityScore = 100; // Today!
      } else {
        priorityScore = (weight / daysRemaining) * 10;
      }

      // Estimate required study volume (hours)
      let expectedHours = weight * 4; // e.g. 6 to 20 hours
      if (task.type === 'assignment') expectedHours = weight * 2;

      return {
        ...task,
        daysRemaining,
        priorityScore: parseFloat(priorityScore.toFixed(1)),
        expectedHours,
        priorityLevel: priorityScore > 15 ? 'High' : (priorityScore > 5 ? 'Medium' : 'Low')
      };
    }).sort((a, b) => b.priorityScore - a.priorityScore);
  },

  // 2. Weekly Auto-Scheduler
  generateAIPlan: function(schedules, weeklyTargetHours = 20) {
    const priorities = this.analyzeExamPrep(schedules);
    const today = new Date();
    
    // Create plan for the next 7 days
    const plan = [];
    const subjects = [...new Set(schedules.map(s => s.subject).filter(Boolean))];
    
    if (subjects.length === 0) {
      subjects.push('일반 학습', '전공 공부', '외국어');
    }

    // Distribute hours based on priority list
    const totalPriorityScore = priorities.reduce((sum, p) => sum + p.priorityScore, 0) || 1;
    
    for (let i = 0; i < 7; i++) {
      const currentDay = new Date(today);
      currentDay.setDate(today.getDate() + i);
      const dateString = currentDay.toISOString().split('T')[0];
      
      const dayOfWeek = currentDay.toLocaleDateString('ko-KR', { weekday: 'short' });
      const dailyTasks = [];
      
      // Allocate study sessions
      let allocatedHours = 0;
      const maxDailyHours = 6; // Cap at 6 hours/day for planning
      
      priorities.forEach(p => {
        if (allocatedHours >= maxDailyHours) return;
        
        // If exam/assignment is near and not passed yet
        if (p.daysRemaining >= i) {
          // Allocate proportion of weekly hours
          const proportion = p.priorityScore / totalPriorityScore;
          let studyTime = Math.min(2.5, Math.max(1, Math.round(weeklyTargetHours * proportion / 3 * 10) / 10));
          
          if (allocatedHours + studyTime <= maxDailyHours) {
            dailyTasks.push({
              subject: p.subject,
              hours: studyTime,
              reason: `${p.title} (${p.daysRemaining - i}일 전) 대비 추천`,
              completed: false
            });
            allocatedHours += studyTime;
          }
        }
      });

      // Fill in general subjects if under-allocated
      if (allocatedHours < 2) {
        const fallbackSubject = subjects[i % subjects.length];
        const fillTime = 2 - allocatedHours;
        dailyTasks.push({
          subject: fallbackSubject,
          hours: fillTime,
          reason: '학습 균형을 위한 일상 공부 시간',
          completed: false
        });
        allocatedHours += fillTime;
      }

      plan.push({
        date: dateString,
        dayOfWeek,
        tasks: dailyTasks,
        totalHours: parseFloat(allocatedHours.toFixed(1))
      });
    }

    return plan;
  },

  // 3. Detailed Study Logs Analyzer & Coach Feedback
  generateFeedback: function(logs, schedules, goals) {
    const today = new Date();
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(today.getDate() - 7);

    // Filter logs for past 7 days
    const recentLogs = logs.filter(log => new Date(log.startTime) >= oneWeekAgo);
    
    // 1. Total study time vs Target
    const totalRecentSeconds = recentLogs.reduce((sum, log) => sum + log.duration, 0);
    const totalRecentHours = parseFloat((totalRecentSeconds / 3600).toFixed(1));
    
    const weeklyTarget = goals.weeklyTargetHours || 20;
    const targetProgress = Math.min(100, Math.round((totalRecentHours / weeklyTarget) * 100));

    // 2. Subject Distribution Analysis
    const subjectTimes = {};
    recentLogs.forEach(log => {
      subjectTimes[log.subject] = (subjectTimes[log.subject] || 0) + log.duration;
    });

    const subjectData = Object.keys(subjectTimes).map(subject => ({
      subject,
      hours: parseFloat((subjectTimes[subject] / 3600).toFixed(1)),
      percentage: Math.round((subjectTimes[subject] / totalRecentSeconds) * 100)
    })).sort((a, b) => b.hours - a.hours);

    // Find neglected subjects from scheduled items
    const activeSubjects = new Set(recentLogs.map(l => l.subject));
    const scheduledSubjects = new Set(schedules.map(s => s.subject).filter(Boolean));
    const neglected = [];
    
    scheduledSubjects.forEach(sub => {
      if (!activeSubjects.has(sub)) {
        neglected.push(sub);
      }
    });

    // 3. Peak Concentration Time Analysis
    // Group logs by hour of day
    const hourCounts = Array(24).fill(0);
    recentLogs.forEach(log => {
      const hour = new Date(log.startTime).getHours();
      hourCounts[hour]++;
    });
    
    let peakHour = -1;
    let maxLogs = 0;
    hourCounts.forEach((count, hour) => {
      if (count > maxLogs) {
        maxLogs = count;
        peakHour = hour;
      }
    });

    let concentrationAdvice = '최근 공부 기록이 부족하여 집중 시간대를 분석할 수 없습니다. 타이머를 활성화하여 공부 시간을 기록해 보세요.';
    if (peakHour !== -1) {
      const startAmPm = peakHour >= 12 ? '오후' : '오전';
      const displayHour = peakHour % 12 || 12;
      concentrationAdvice = `주로 **${startAmPm} ${displayHour}시** 내외에 공부를 시작하는 경향이 있습니다. 이 시간대에 중요한 과목이나 고난도 개념 학습을 배치하면 효율을 극대화할 수 있습니다.`;
    }

    // 4. Generate Coach recommendations
    const adviceList = [];
    
    if (totalRecentHours === 0) {
      adviceList.push({
        type: 'warning',
        title: '신규 기록 필요',
        content: '이번 주 공부 기록이 아직 없습니다. 타이머를 켜고 학습을 시작해 스터디메이트 코칭을 활성화하세요!'
      });
    } else if (targetProgress < 50) {
      adviceList.push({
        type: 'warning',
        title: '학습량 분발 요망',
        content: `현재 주간 목표(${weeklyTarget}시간) 대비 ${targetProgress}% 달성 중입니다. 매일 조금씩이라도 학습 기록을 추가해 목표를 완수해 보세요.`
      });
    } else if (targetProgress >= 90) {
      adviceList.push({
        type: 'success',
        title: '탁월한 학습 페이스!',
        content: `주간 목표 대비 ${targetProgress}%를 채우며 훌륭한 속도로 전진하고 있습니다. 현재의 페이스를 유지하면서 충분한 휴식도 병행해 주세요.`
      });
    } else {
      adviceList.push({
        type: 'info',
        title: '순조로운 목표 도달',
        content: `주간 목표 시간의 ${targetProgress}%에 도달했습니다. 남은 기간 동안 균형 잡힌 시간 배분을 통해 공부량을 채워보세요.`
      });
    }

    // Neglected subject advice
    if (neglected.length > 0) {
      adviceList.push({
        type: 'alert',
        title: '불균형 학습 감지',
        content: `일정에 등록되어 있으나 최근 공부 기록이 없는 **${neglected.join(', ')}** 과목이 발견되었습니다. 이 과목에 대한 집중적인 학습 시간 배치가 시급합니다.`
      });
    } else if (subjectData.length > 1) {
      // Check if one subject dominates > 70%
      const topSubject = subjectData[0];
      if (topSubject.percentage > 70) {
        adviceList.push({
          type: 'info',
          title: '특정 과목 편중 주의',
          content: `전체 공부 시간의 ${topSubject.percentage}%를 **${topSubject.subject}** 한 과목에 쏟고 있습니다. 시험 대비를 위해 타 과목과의 밸런스를 검토해 보세요.`
        });
      }
    }

    // Grade and Target recommendations
    const gpaGoal = goals.targetGpa || 4.0;
    adviceList.push({
      type: 'coach',
      title: `학점 목표 ${gpaGoal} 달성 전략`,
      content: `목표 대학원(${goals.targetGradSchool || '미설정'}) 및 자격증(${goals.targetCert || '미설정'}) 준비를 위해 이번 학기에는 전공 평점 관리가 핵심입니다. 시험 2주 전에는 주간 공부 시간을 평소의 1.5배로 상향조정할 것을 강력 권장합니다.`
    });

    return {
      totalRecentHours,
      weeklyTarget,
      targetProgress,
      subjectData,
      neglected,
      peakHour,
      concentrationAdvice,
      adviceList
    };
  }
};

// Expose AIEngine globally so we can use it in app.js
window.AIEngine = AIEngine;
