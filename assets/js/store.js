/**
 * Personal Playbook Shared Data Store
 * Manages localStorage persistence, default assignment schema, and computed metrics.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'personal_playbook_v1';

  var DAY_SCHEDULE = [
    { day: 0, date: 'Dec 11', shortLabel: 'Day 0 (Dec 11 — Setup)', caption: 'Setup & baseline day', milestone: 'Complete Day 0 playbook & confirm 4 pillars' },
    { day: 1, date: 'Dec 12', shortLabel: 'Day 1 (Dec 12)', caption: 'Dec 12 — Tracking Day 1', milestone: 'Start four pillars & daily tracking' },
    { day: 2, date: 'Dec 13', shortLabel: 'Day 2 (Dec 13)', caption: 'Dec 13 — Tracking Day 2', milestone: 'Continue pillars & track habit reduction' },
    { day: 3, date: 'Dec 14', shortLabel: 'Day 3 (Dec 14)', caption: 'Dec 14 — Tracking Day 3', milestone: 'Have a 15–20 min teammate conversation' },
    { day: 4, date: 'Dec 15', shortLabel: 'Day 4 (Dec 15)', caption: 'Dec 15 — Tracking Day 4', milestone: 'Full-day time-blocking vs actual schedule' },
    { day: 5, date: 'Dec 16', shortLabel: 'Day 5 (Dec 16)', caption: 'Dec 16 — Tracking Day 5', milestone: 'Practice step-back routine & workspace reset' },
    { day: 6, date: 'Dec 17', shortLabel: 'Day 6 (Dec 17)', caption: 'Dec 17 — Tracking Day 6', milestone: 'Continue routine & review progress' },
    { day: 7, date: 'Dec 18', shortLabel: 'Day 7 (Dec 18)', caption: 'Dec 18 — Tracking Day 7', milestone: 'Finish tracking & 3-question reflection' },
    { day: 8, date: 'Dec 19', shortLabel: 'Day 8 (Dec 19 — Submit)', caption: 'Dec 19 — Final Submission Day', milestone: 'Record 5–7 min final reflection video' }
  ];

  var DEFAULT_PILLARS = [
    {
      id: 'pillar-1',
      name: 'Continuous Learning',
      description: 'Complete focused technical practice (Python, backend, AI, or app dev).',
      target: '45 minutes daily',
      purpose: 'Consistent hands-on practice develops skills more reliably than occasional bursts of study.',
      longTermGoal: 'Become a capable IT professional who can build real-world applications.',
      active: true
    },
    {
      id: 'pillar-2',
      name: 'Reading',
      description: 'Read Atomic Habits by James Clear.',
      target: '10 pages daily',
      purpose: 'Reading introduces practical ideas that can improve how I approach habits and work.',
      longTermGoal: 'Improve discipline, decision-making, and personal development.',
      active: true
    },
    {
      id: 'pillar-3',
      name: 'Planning and Execution',
      description: "At night, write tomorrow's task list and identify the three most important tasks.",
      target: '10 minutes daily',
      purpose: 'Start every morning with clarity instead of reactive multitasking.',
      longTermGoal: 'Maintain a reliable evening shutdown and MIT planning habit.',
      active: true
    },
    {
      id: 'pillar-4',
      name: 'Physical Activity',
      description: 'Walking, stretching, or light exercise.',
      target: '20 minutes daily',
      purpose: 'Protect daily energy, posture, and mental focus between study blocks.',
      longTermGoal: 'Make daily movement non-negotiable regardless of workload.',
      active: true
    }
  ];

  var DEFAULT_TIME_BLOCKS = [
    { id: 'tb-1', day: 4, start: '07:00', end: '08:00', activity: 'Morning routine and breakfast', category: 'Break', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-2', day: 4, start: '08:00', end: '09:00', activity: 'Technical learning (Python / practice)', category: 'Pillar', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-3', day: 4, start: '09:00', end: '10:00', activity: 'School / MIT #1 priority task', category: 'Deep Work', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-4', day: 4, start: '10:00', end: '10:30', activity: 'Break & 20-min physical movement', category: 'Pillar', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-5', day: 4, start: '10:30', end: '12:00', activity: 'Project development / focused work (MIT #2)', category: 'Deep Work', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-6', day: 4, start: '12:00', end: '13:00', activity: 'Lunch & away-from-screen rest', category: 'Break', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-7', day: 4, start: '13:00', end: '15:00', activity: 'Execution block (MIT #3 & collaboration)', category: 'Execution', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-8', day: 4, start: '15:00', end: '17:00', activity: 'Review, admin & follow-ups', category: 'Admin', actualActivity: '', difference: '', learned: '', done: false },
    { id: 'tb-9', day: 4, start: '20:00', end: '20:30', activity: 'Reading (10 pages) & next-day MIT planning', category: 'Pillar', actualActivity: '', difference: '', learned: '', done: false }
  ];

  var DEFAULT_WORKSPACE_CHECKLIST = [
    { id: 'ws-1', label: 'Save clear "Before" workspace photo in 05-Workspace-Photos/Before', done: false },
    { id: 'ws-2', label: 'Clear and organize desk (papers, cables, and accessories)', done: false },
    { id: 'ws-3', label: 'Clean keyboard, mouse, monitor, and devices safely', done: false },
    { id: 'ws-4', label: 'Enable automatic screen lock after an idle period', done: false },
    { id: 'ws-5', label: 'Verify strong, unique password or PIN (never write it in this app)', done: false },
    { id: 'ws-6', label: 'Save clear "After" workspace photo in 05-Workspace-Photos/After', done: false }
  ];

  var DEFAULT_REFLECTION_QUESTIONS = [
    { id: 'rq-1', question: '', answer: '', evidence: '' },
    { id: 'rq-2', question: '', answer: '', evidence: '' },
    { id: 'rq-3', question: '', answer: '', evidence: '' }
  ];

  function createDefaultDailyLogs() {
    var logs = {};
    for (var d = 1; d <= 7; d++) {
      logs[d] = {
        completedPillars: [],
        mits: [
          { text: '', done: false },
          { text: '', done: false },
          { text: '', done: false }
        ],
        obstacles: '',
        notes: ''
      };
    }
    return logs;
  }

  function createDefaultHabitDays() {
    var days = {};
    for (var d = 1; d <= 7; d++) {
      days[d] = {
        status: 'pending', // 'pending' | 'avoided' | 'reduced' | 'slipped'
        incidents: 0,
        timeLostMinutes: 0,
        replacementUsed: 'pending', // 'pending' | 'yes' | 'no'
        triggerNote: ''
      };
    }
    return days;
  }

  function createDefaultState() {
    return {
      currentDay: 0,
      pillars: JSON.parse(JSON.stringify(DEFAULT_PILLARS)),
      dailyLogs: createDefaultDailyLogs(),
      habitTracker: {
        habitName: 'Unplanned social media scrolling',
        cue: 'Between study blocks or when stuck on a difficult task',
        replacement: 'Put phone away and use the planned break for reading, a short walk, or returning to one small task.',
        dailyLimit: '0 unplanned sessions (planned breaks only)',
        days: createDefaultHabitDays()
      },
      timeBlocking: {
        selectedDay: 4,
        blocks: JSON.parse(JSON.stringify(DEFAULT_TIME_BLOCKS))
      },
      pressurePlan: {
        steps: [
          { title: '1. Pause & Reset', detail: 'Step away from the screen for 3 minutes, take five slow breaths, and drop shoulders.' },
          { title: '2. Identify Next Priority', detail: "Pick one single next action from today's 3 MITs. Defer everything else." },
          { title: '3. Resume with a 15-min Timer', detail: 'Start a short focused block on that one task without checking messages.' }
        ],
        triggers: [
          'Competing deadlines or unclear task scope',
          'Context-switching between messages and deep work',
          'Afternoon fatigue leading to procrastination'
        ],
        practiceLog: ''
      },
      teamInsight: {
        teammateName: '',
        role: '',
        conversationDate: '2026-12-14',
        durationMinutes: '15–20 min',
        topic: '',
        keyTakeaways: '',
        observableChange: '',
        permissionAsked: false,
        completed: false
      },
      workspaceReset: {
        resetDate: '2026-12-16',
        checklist: JSON.parse(JSON.stringify(DEFAULT_WORKSPACE_CHECKLIST)),
        beforePhotoName: '',
        afterPhotoName: '',
        beforeNotes: '',
        afterNotes: ''
      },
      weeklyReflection: {
        questions: JSON.parse(JSON.stringify(DEFAULT_REFLECTION_QUESTIONS)),
        nextWeekCommitments: '',
        completed: false
      },
      finalSubmission: {
        videoTitle: 'Personal Playbook — 7-Day Reflection',
        videoDurationTarget: '5–7 minutes',
        videoLinkOrFile: '',
        outlineNotes: '',
        manualChecks: {
          workspacePhotosSaved: false,
          videoRecorded: false,
          submissionPackaged: false
        },
        // Extra details used only by the Submission Center / PDF export.
        // All blank by default so nothing is ever pre-filled on the user's behalf.
        reportDetails: {
          studentName: '',
          bookTitle: '',
          chaptersRead: '',
          resetDurationMinutes: '',
          weeklyReminder: '',
          includeTeammateIdentity: false,
          includeConversationTopic: false,
          videoFileName: '',
          markedReady: false,
          // The user's own confirmation that starter content is really theirs.
          confirmedStarter: {
            pillars: false,
            habit: false,
            routine: false,
            schedule: false
          }
        }
      },
      activityLog: [
        { id: 'act-init', text: 'Initial 4 daily pillars configured', date: 'Dec 11, 2026', type: 'setup' }
      ]
    };
  }

  function mergeObjects(defaults, incoming) {
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      return defaults;
    }
    var result = {};
    var key;
    for (key in defaults) {
      if (Object.prototype.hasOwnProperty.call(defaults, key)) {
        if (
          defaults[key] !== null &&
          typeof defaults[key] === 'object' &&
          !Array.isArray(defaults[key]) &&
          incoming[key] !== null &&
          typeof incoming[key] === 'object' &&
          !Array.isArray(incoming[key])
        ) {
          result[key] = mergeObjects(defaults[key], incoming[key]);
        } else if (incoming[key] !== undefined) {
          result[key] = incoming[key];
        } else {
          result[key] = defaults[key];
        }
      }
    }
    for (key in incoming) {
      if (Object.prototype.hasOwnProperty.call(incoming, key) && !Object.prototype.hasOwnProperty.call(result, key)) {
        result[key] = incoming[key];
      }
    }
    return result;
  }

  function migrateState(merged) {
    // Migrate older time-blocking blocks that only had actualNote
    if (merged.timeBlocking && Array.isArray(merged.timeBlocking.blocks)) {
      merged.timeBlocking.blocks = merged.timeBlocking.blocks.map(function (b) {
        return {
          id: b.id,
          day: typeof b.day === 'number' ? b.day : 4,
          start: b.start || '08:00',
          end: b.end || '09:00',
          activity: b.activity || '',
          category: b.category || 'Deep Work',
          actualActivity: b.actualActivity !== undefined ? b.actualActivity : (b.actualNote || ''),
          difference: b.difference || '',
          learned: b.learned || '',
          done: Boolean(b.done)
        };
      });
    }

    // Ensure reflection questions array always has 3 items
    if (!merged.weeklyReflection || !Array.isArray(merged.weeklyReflection.questions) || merged.weeklyReflection.questions.length < 3) {
      merged.weeklyReflection = merged.weeklyReflection || {};
      merged.weeklyReflection.questions = JSON.parse(JSON.stringify(DEFAULT_REFLECTION_QUESTIONS));
    }

    // Migrate old teamInsight.actionItems -> observableChange
    if (merged.teamInsight && !merged.teamInsight.observableChange && merged.teamInsight.actionItems) {
      merged.teamInsight.observableChange = merged.teamInsight.actionItems;
    }

    return merged;
  }

  var memoryFallback = createDefaultState();

  function loadState() {
    var defaults = createDefaultState();
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var merged = migrateState(mergeObjects(defaults, parsed));
        if (!Array.isArray(merged.pillars) || merged.pillars.length === 0) {
          merged.pillars = defaults.pillars;
        }
        if (typeof merged.currentDay !== 'number' || merged.currentDay < 0 || merged.currentDay > 8) {
          merged.currentDay = 0;
        }
        return merged;
      }
    } catch (e) {
      return memoryFallback;
    }
    return defaults;
  }

  var saveIndicatorTimer = null;

  function saveState(nextState) {
    memoryFallback = nextState;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (e) {
      // Ignore storage quota / privacy mode errors cleanly
    }
    if (global.PlaybookUI && global.PlaybookUI.notifySaved) global.PlaybookUI.notifySaved();
    var ind = global.document && global.document.getElementById('save-indicator');
    if (ind) {
      ind.textContent = 'Saved';
      if (saveIndicatorTimer) {
        global.clearTimeout(saveIndicatorTimer);
      }
      saveIndicatorTimer = global.setTimeout(function () {
        ind.textContent = 'Local Ready';
      }, 1200);
    }
    return nextState;
  }

  function addActivity(state, text, type) {
    var now = new Date();
    var dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    var log = Array.isArray(state.activityLog) ? state.activityLog.slice() : [];
    if (log.length > 0 && log[0].text === text) {
      log[0].date = dateStr;
    } else {
      log.unshift({
        id: 'act-' + Date.now(),
        text: text,
        date: dateStr,
        type: type || 'update'
      });
    }
    state.activityLog = log.slice(0, 12);
    return state;
  }

  function resetState() {
    var fresh = createDefaultState();
    saveState(fresh);
    return fresh;
  }

  function formatPillarSummary(pillars) {
    var active = pillars.filter(function (p) { return p.active; });
    var totalMinutes = 0;
    var totalPages = 0;
    var otherTargets = 0;

    active.forEach(function (p) {
      var target = String(p.target || '').toLowerCase();
      var minMatch = target.match(/(\d+)\s*(?:min|minute|minutes)\b/);
      var hrMatch = target.match(/(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)\b/);
      var pageMatch = target.match(/(\d+)\s*(?:page|pages)\b/);

      if (minMatch) {
        totalMinutes += parseInt(minMatch[1], 10);
      } else if (hrMatch) {
        totalMinutes += Math.round(parseFloat(hrMatch[1]) * 60);
      } else if (pageMatch) {
        totalPages += parseInt(pageMatch[1], 10);
      } else {
        otherTargets += 1;
      }
    });

    var parts = [];
    if (totalMinutes > 0) parts.push(totalMinutes + ' min/day');
    if (totalPages > 0) parts.push(totalPages + ' pages');
    if (otherTargets > 0) parts.push(otherTargets + ' custom');
    return parts.length ? parts.join(' + ') : 'No active targets';
  }

  function getSubmissionChecklist(state) {
    var activePillars = state.pillars.filter(function (p) { return p.active; });
    var activeIds = activePillars.map(function (p) { return p.id; });

    var loggedDaysCount = 0;
    for (var d = 1; d <= 7; d++) {
      var dayLog = state.dailyLogs[d];
      if (dayLog && Array.isArray(dayLog.completedPillars) && dayLog.completedPillars.length > 0) {
        loggedDaysCount += 1;
      }
    }

    var habitDaysLogged = 0;
    for (var hd = 1; hd <= 7; hd++) {
      var hDay = state.habitTracker.days[hd];
      if (hDay && hDay.status && hDay.status !== 'pending') {
        habitDaysLogged += 1;
      }
    }

    var timeBlockDoneCount = (state.timeBlocking.blocks || []).filter(function (b) {
      return b.done || (b.actualActivity && b.actualActivity.trim()) || (b.difference && b.difference.trim());
    }).length;

    var pressureReady = Boolean(state.pressurePlan && state.pressurePlan.steps && state.pressurePlan.steps.length >= 3 && state.pressurePlan.practiceLog.trim());
    var teamDone = Boolean(
      state.teamInsight &&
      (state.teamInsight.completed || (state.teamInsight.teammateName.trim() && state.teamInsight.keyTakeaways.trim() && state.teamInsight.permissionAsked))
    );
    var wsChecklist = (state.workspaceReset && state.workspaceReset.checklist) || [];
    var wsDone = wsChecklist.length > 0 && wsChecklist.every(function (item) { return item.done; });

    var questions = (state.weeklyReflection && state.weeklyReflection.questions) || [];
    var answeredQuestions = questions.filter(function (q) { return q.question.trim() && q.answer.trim(); }).length;
    var reflectionDone = Boolean(state.weeklyReflection && (state.weeklyReflection.completed || answeredQuestions >= 3));
    var manual = (state.finalSubmission && state.finalSubmission.manualChecks) || {};

    return [
      { id: 'sub-1', label: 'Four daily pillars configured', done: state.pillars.length >= 4 && activeIds.length > 0, href: '#/my-pillars' },
      { id: 'sub-2', label: '7-day daily pillar & MIT tracking (' + loggedDaysCount + '/7 days)', done: loggedDaysCount >= 7, href: '#/daily-tracker' },
      { id: 'sub-3', label: 'Habit cut tracker logged (' + habitDaysLogged + '/7 days)', done: habitDaysLogged >= 7, href: '#/habit-tracker' },
      { id: 'sub-4', label: 'Full-day time-blocking & actuals reviewed', done: timeBlockDoneCount >= 4, href: '#/time-blocking' },
      { id: 'sub-5', label: 'Pressure management plan practiced', done: pressureReady, href: '#/pressure-plan' },
      { id: 'sub-6', label: 'Teammate insight & permission documented', done: teamDone, href: '#/team-insight' },
      { id: 'sub-7', label: 'Workspace reset, security & photos done', done: wsDone || Boolean(manual.workspacePhotosSaved), href: '#/workspace-reset' },
      { id: 'sub-8', label: '3-question weekly reflection (' + answeredQuestions + '/3)', done: reflectionDone, href: '#/weekly-reflection' },
      { id: 'sub-9', label: '5–7 min final reflection video recorded', done: Boolean(manual.videoRecorded), href: '#/final-submission' }
    ];
  }

  function getMetrics(state) {
    var activePillars = state.pillars.filter(function (p) { return p.active; });
    var activeIdSet = {};
    activePillars.forEach(function (p) { activeIdSet[p.id] = true; });

    var totalExpected = activePillars.length * 7;
    var completedCheckIns = 0;
    var fullDays = [];
    var partialDaysCount = 0;
    var latestFullDay = 0;

    for (var d = 1; d <= 7; d++) {
      var log = state.dailyLogs[d] || { completedPillars: [] };
      var validDone = (log.completedPillars || []).filter(function (pid) { return Boolean(activeIdSet[pid]); });
      completedCheckIns += validDone.length;

      var isFull = activePillars.length > 0 && validDone.length === activePillars.length;
      var isPartial = validDone.length > 0 && validDone.length < activePillars.length;
      fullDays[d] = isFull;
      if (isFull) latestFullDay = d;
      if (isPartial) partialDaysCount += 1;
    }

    var completionPct = totalExpected > 0 ? Math.round((completedCheckIns / totalExpected) * 100) : 0;

    // Current consecutive full-pillar streak anchored to currentDay (or latestFullDay on Day 0 / Day 8)
    var currentStreak = 0;
    var anchorDay = 0;
    if (state.currentDay >= 1 && state.currentDay <= 7) {
      if (fullDays[state.currentDay]) {
        anchorDay = state.currentDay;
      } else if (state.currentDay > 1 && fullDays[state.currentDay - 1]) {
        anchorDay = state.currentDay - 1;
      }
    } else {
      anchorDay = latestFullDay;
    }

    for (var idx = anchorDay; idx >= 1; idx--) {
      if (fullDays[idx]) {
        currentStreak += 1;
      } else {
        break;
      }
    }

    var longestStreak = 0;
    var run = 0;
    for (var dayIdx = 1; dayIdx <= 7; dayIdx++) {
      if (fullDays[dayIdx]) {
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
    }

    var checklist = getSubmissionChecklist(state);
    var readinessDone = checklist.filter(function (item) { return item.done; }).length;

    return {
      activePillarsCount: activePillars.length,
      totalPillarsCount: state.pillars.length,
      targetSummary: formatPillarSummary(state.pillars),
      completedCheckIns: completedCheckIns,
      totalExpectedCheckIns: totalExpected,
      completionPct: completionPct,
      streak: currentStreak,
      longestStreak: longestStreak,
      partialDaysCount: partialDaysCount,
      submissionChecklist: checklist,
      readinessDone: readinessDone,
      readinessTotal: checklist.length
    };
  }

  function exportJson(state) {
    return JSON.stringify(state, null, 2);
  }

  function importJson(jsonText) {
    var parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pillars)) {
      throw new Error('Invalid Personal Playbook backup file.');
    }
    var merged = migrateState(mergeObjects(createDefaultState(), parsed));
    addActivity(merged, 'Restored playbook data from backup', 'setup');
    saveState(merged);
    return merged;
  }

  global.PlaybookStore = {
    STORAGE_KEY: STORAGE_KEY,
    DAY_SCHEDULE: DAY_SCHEDULE,
    DEFAULT_PILLARS: DEFAULT_PILLARS,
    DEFAULT_TIME_BLOCKS: DEFAULT_TIME_BLOCKS,
    DEFAULT_WORKSPACE_CHECKLIST: DEFAULT_WORKSPACE_CHECKLIST,
    createDefaultState: createDefaultState,
    loadState: loadState,
    saveState: saveState,
    addActivity: addActivity,
    resetState: resetState,
    getMetrics: getMetrics,
    getSubmissionChecklist: getSubmissionChecklist,
    exportJson: exportJson,
    importJson: importJson
  };
})(window);
