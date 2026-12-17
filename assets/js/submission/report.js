/**
 * Report model + document blocks (no DOM access except the HTML preview helper).
 *
 * buildModel() copies only what the user actually recorded. Empty fields stay
 * empty and are printed as "Not recorded" so nothing is invented or implied.
 * sectionBlocks() turns the model into a neutral list of blocks that both the
 * on-screen preview and the PDF renderer draw from, so they always agree.
 */
(function (global) {
  'use strict';

  var NS = (global.PlaybookSubmission = global.PlaybookSubmission || {});
  var Store = global.PlaybookStore;
  var R = NS; // rubric helpers live on the same namespace

  var NOT_RECORDED = 'Not recorded';
  var NO_ENTRIES = 'No entries recorded';

  var SECTION_KEYS = [
    { key: 'daily', title: 'Daily Log', file: 'Daily-Log' },
    { key: 'pressure', title: 'Pressure Plan', file: 'Pressure-Plan' },
    { key: 'team', title: 'Team Insight', file: 'Team-Insight' },
    { key: 'workspace', title: 'Workspace Reset', file: 'Workspace-Reset' }
  ];

  var HABIT_STATUS = {
    pending: 'Not logged',
    avoided: 'Avoided (no slip)',
    reduced: 'Reduced, within limit',
    slipped: 'Slipped'
  };
  var REPLACEMENT = { pending: 'Not logged', yes: 'Yes', no: 'No' };

  function str(v) { return String(v == null ? '' : v).trim(); }
  // Saved times are "HH:MM"; print them in the browser's own time format, like the time picker.
  function fmtTime(v) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || ''));
    if (!m) return String(v || '');
    var d = new Date(2000, 0, 1, parseInt(m[1], 10), parseInt(m[2], 10));
    try { return d.toLocaleTimeString([], { hour: new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hour12 ? 'numeric' : '2-digit', minute: '2-digit' }); } catch (e) { return String(v); }
  }
  function or(v, fallback) { return str(v) || fallback || NOT_RECORDED; }

  function formatIsoDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str(iso));
    if (!m) return str(iso);
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }

  function buildModel(state, photos) {
    var details = R.getDetails(state);
    var active = (state.pillars || []).filter(function (p) { return p.active; });
    var days = R.allDaySummaries(state);
    var ht = state.habitTracker || {};
    var tb = state.timeBlocking || {};
    var blockDay = R.primaryTimeBlockDay(state);
    var ti = state.teamInsight || {};
    var ws = state.workspaceReset || {};
    var wr = state.weeklyReflection || {};
    var pp = state.pressurePlan || {};

    var checkIns = days.reduce(function (n, d) { return n + d.score; }, 0);
    var expected = active.length * 7;

    return {
      generatedOn: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      studentName: details.studentName,
      details: details,
      pillars: active.map(function (p) {
        return {
          name: str(p.name), action: str(p.description), target: str(p.target),
          goal: str(p.longTermGoal), reason: str(p.purpose)
        };
      }),
      reading: { bookTitle: details.bookTitle, chapters: details.chaptersRead },
      days: days,
      activePillarCount: active.length,
      totalCheckIns: checkIns,
      expectedCheckIns: expected,
      overallPct: expected > 0 ? Math.round((checkIns / expected) * 100) : 0,
      habit: {
        name: str(ht.habitName),
        replacement: str(ht.replacement),
        cue: str(ht.cue),
        limit: str(ht.dailyLimit),
        days: [1, 2, 3, 4, 5, 6, 7].map(function (d) {
          var e = (ht.days && ht.days[d]) || {};
          var info = Store.DAY_SCHEDULE[d];
          return {
            day: d, date: info.date,
            status: e.status || 'pending',
            incidents: Number(e.incidents) || 0,
            timeLost: Number(e.timeLostMinutes) || 0,
            replacementUsed: e.replacementUsed || 'pending',
            trigger: str(e.triggerNote)
          };
        })
      },
      timeBlocks: {
        day: blockDay,
        date: blockDay !== null && Store.DAY_SCHEDULE[blockDay] ? Store.DAY_SCHEDULE[blockDay].date : '',
        blocks: blockDay === null ? [] : R.timeBlocksForDay(state, blockDay)
      },
      stepBack: {
        steps: (pp.steps || []).filter(function (s) { return str(s.title) || str(s.detail); }),
        triggers: (pp.triggers || []).filter(function (t) { return str(t); }),
        practiceLog: str(pp.practiceLog)
      },
      team: {
        completed: Boolean(ti.completed),
        date: str(ti.conversationDate),
        duration: str(ti.durationMinutes),
        learned: str(ti.keyTakeaways),
        change: str(ti.observableChange),
        permission: Boolean(ti.permissionAsked),
        // Only included when the user opts in on the Submission Center.
        name: details.includeTeammateIdentity ? str(ti.teammateName) : '',
        role: details.includeTeammateIdentity ? str(ti.role) : '',
        topic: details.includeConversationTopic ? str(ti.topic) : ''
      },
      workspace: {
        date: str(ws.resetDate),
        durationMinutes: details.resetDurationMinutes,
        checklist: (ws.checklist || []).map(function (i) { return { label: str(i.label), done: Boolean(i.done) }; }),
        reminder: details.weeklyReminder,
        beforeNotes: str(ws.beforeNotes),
        afterNotes: str(ws.afterNotes),
        photos: photos || { before: null, after: null }
      },
      reflection: {
        questions: (wr.questions || []).slice(0, 3).map(function (q) {
          return { question: str(q.question), answer: str(q.answer), evidence: str(q.evidence) };
        }),
        commitments: str(wr.nextWeekCommitments)
      }
    };
  }

  // ---- block helpers --------------------------------------------------------
  function H1(t) { return { t: 'h1', text: t }; }
  function H2(t) { return { t: 'h2', text: t }; }
  function H3(t) { return { t: 'h3', text: t }; }
  function P(t, o) { return { t: 'p', text: t, muted: Boolean(o && o.muted) }; }
  function KV(rows) { return { t: 'kv', rows: rows }; }
  function UL(items) { return { t: 'ul', items: items }; }
  function TABLE(head, rows, widths) { return { t: 'table', head: head, rows: rows, widths: widths }; }
  function NOTE(t, tone) { return { t: 'note', text: t, tone: tone || 'info' }; }
  function IMG(kind, caption) { return { t: 'img', kind: kind, caption: caption }; }
  function BREAK() { return { t: 'break' }; }

  function empty(text) { return P(text || NO_ENTRIES, { muted: true }); }

  // ---- sections -------------------------------------------------------------
  function dailyBlocks(m) {
    var b = [H1('Daily Log')];

    b.push(H2('My Personal Playbook: Four Pillars'));
    if (m.pillars.length === 0) {
      b.push(empty('No active pillars recorded'));
    } else {
      b.push(TABLE(
        ['Pillar', 'Daily action', 'Target', 'Long-term goal', 'Reason'],
        m.pillars.map(function (p) { return [or(p.name), or(p.action), or(p.target), or(p.goal), or(p.reason)]; }),
        [0.15, 0.25, 0.12, 0.24, 0.24]
      ));
      if (m.pillars.length !== 4) {
        b.push(NOTE('This playbook lists ' + m.pillars.length + ' active pillar(s). The assignment asks for four.', 'warn'));
      }
    }

    b.push(H2('Reading'));
    b.push(KV([
      ['Book title', or(m.reading.bookTitle)],
      ['Chapters read', or(m.reading.chapters)]
    ]));

    b.push(H2('Seven-Day Overview'));
    b.push(TABLE(
      ['Day', 'Date', 'Pillars completed', 'Score', 'Tasks completed'],
      m.days.map(function (d) {
        if (!d.logged) return ['Day ' + d.day, d.date, NO_ENTRIES, '-', '-'];
        return [
          'Day ' + d.day, d.date,
          d.donePillars.map(function (p) { return p.name; }).join(', ') || 'None',
          d.score + ' of ' + d.activeCount + ' (' + d.pct + '%)',
          d.planned.length ? d.completedTasks.length + ' of ' + d.planned.length : 'None planned'
        ];
      }),
      [0.09, 0.1, 0.43, 0.19, 0.19]
    ));
    b.push(P('Overall: ' + m.totalCheckIns + ' of ' + m.expectedCheckIns + ' pillar check-ins recorded (' + m.overallPct + '%).', { muted: true }));

    b.push(H2('Daily Logs'));
    m.days.forEach(function (d) {
      b.push(H3('Day ' + d.day + ' (' + d.date + ')'));
      if (!d.logged) { b.push(empty()); return; }
      b.push(KV([
        ['Pillar score', d.score + ' of ' + d.activeCount + ' (' + d.pct + '%)'],
        ['Pillars completed', d.donePillars.map(function (p) { return p.name; }).join(', ') || 'None'],
        ['Pillars not completed', d.missedPillars.map(function (p) { return p.name; }).join(', ') || 'None']
      ]));
      if (d.planned.length) {
        b.push(TABLE(
          ['Planned task', 'Status'],
          d.planned.map(function (t) { return [t.text.trim(), t.done ? 'Completed' : 'Not completed']; }),
          [0.78, 0.22]
        ));
      } else {
        b.push(P('Planned tasks: none recorded.', { muted: true }));
      }
      b.push(KV([
        ['Obstacles and how I handled them', or(d.obstacles)],
        ['Notes', or(d.notes)]
      ]));
    });

    b.push(H2('End-of-Week Reflection'));
    var answered = m.reflection.questions.filter(function (q) { return q.question || q.answer; });
    if (answered.length === 0) {
      b.push(empty());
    } else {
      m.reflection.questions.forEach(function (q, i) {
        b.push(H3('Question ' + (i + 1)));
        b.push(KV([
          ['Question', or(q.question)],
          ['Answer', or(q.answer)],
          ['Evidence', or(q.evidence)]
        ]));
      });
    }
    if (m.reflection.commitments) {
      b.push(KV([['Carry-forward commitments', m.reflection.commitments]]));
    }
    return b;
  }

  function pressureBlocks(m) {
    var b = [H1('Pressure Plan')];

    b.push(H2('Habit Being Eliminated'));
    b.push(KV([
      ['Habit', or(m.habit.name)],
      ['Common trigger', or(m.habit.cue)],
      ['Daily limit', or(m.habit.limit)]
    ]));

    b.push(H2('Replacement Habit'));
    b.push(P(or(m.habit.replacement)));

    b.push(H2('Seven-Day Slip Tracker'));
    b.push(TABLE(
      ['Day', 'Date', 'Result', 'Slips', 'Minutes lost', 'Replacement used', 'Trigger note'],
      m.habit.days.map(function (d) {
        var logged = d.status !== 'pending';
        return [
          'Day ' + d.day, d.date, HABIT_STATUS[d.status] || d.status,
          logged ? String(d.incidents) : '-', logged ? String(d.timeLost) : '-',
          REPLACEMENT[d.replacementUsed] || d.replacementUsed, d.trigger || '-'
        ];
      }),
      [0.08, 0.09, 0.2, 0.08, 0.11, 0.14, 0.3]
    ));
    var loggedDays = m.habit.days.filter(function (d) { return d.status !== 'pending'; });
    if (loggedDays.length) {
      var slipped = loggedDays.filter(function (d) { return d.status === 'slipped'; }).length;
      var lost = loggedDays.reduce(function (n, d) { return n + d.timeLost; }, 0);
      b.push(P(loggedDays.length + ' of 7 days logged. ' + slipped + ' slipped day(s). ' + lost + ' minute(s) lost in total.', { muted: true }));
    }

    b.push(H2('Full-Day Time-Blocked Schedule: Planned vs Actual'));
    if (m.timeBlocks.blocks.length === 0) {
      b.push(empty('No time blocks recorded'));
    } else {
      b.push(P('Schedule for Day ' + m.timeBlocks.day + (m.timeBlocks.date ? ' (' + m.timeBlocks.date + ')' : '') + '.', { muted: true }));
      b.push(TABLE(
        ['Time', 'Planned activity', 'Actual activity', 'Difference / what I learned'],
        m.timeBlocks.blocks.map(function (x) {
          var diff = [str(x.difference), str(x.learned)].filter(Boolean).join(' | ');
          return [fmtTime(x.start) + ' - ' + fmtTime(x.end), or(x.activity), or(x.actualActivity), diff || NOT_RECORDED];
        }),
        [0.15, 0.28, 0.28, 0.29]
      ));
    }

    b.push(H2('Step-Back Routine'));
    if (m.stepBack.steps.length === 0) {
      b.push(empty('No routine recorded'));
    } else {
      b.push(UL(m.stepBack.steps.map(function (s) {
        var title = str(s.title).replace(/^\d+\.\s*/, '');
        return (title ? title + ': ' : '') + str(s.detail);
      })));
      if (m.stepBack.steps.length < 3 || m.stepBack.steps.length > 5) {
        b.push(NOTE('The routine has ' + m.stepBack.steps.length + ' line(s). The assignment asks for three to five.', 'warn'));
      }
    }
    if (m.stepBack.triggers.length) {
      b.push(H3('Early warning triggers'));
      b.push(UL(m.stepBack.triggers));
    }
    if (m.stepBack.practiceLog) {
      b.push(H3('Practice log'));
      b.push(P(m.stepBack.practiceLog));
    }
    return b;
  }

  function teamBlocks(m) {
    var t = m.team;
    var b = [H1('Team Insight')];
    b.push(P('Prepared without private details. Identifying information is left out unless the author chose to include it.', { muted: true }));

    b.push(H2('Conversation'));
    var rows = [
      ['Non-work conversation held', t.completed ? 'Yes, confirmed' : 'Not confirmed'],
      ['Date', t.date ? formatIsoDate(t.date) : NOT_RECORDED],
      ['Length (target 15-20 minutes)', or(t.duration)]
    ];
    if (t.name) rows.push(['Teammate', t.name + (t.role ? ' (' + t.role + ')' : '')]);
    if (t.topic) rows.push(['Topic', t.topic]);
    b.push(KV(rows));

    b.push(H2('One Thing I Learned'));
    b.push(P(or(t.learned)));

    b.push(H2('How This Will Change My Working Relationship'));
    b.push(P(or(t.change)));

    b.push(H2('Permission'));
    b.push(KV([['Permission to mention this conversation in the video', t.permission ? 'Yes, confirmed' : 'Not confirmed']]));
    if (!t.permission) {
      b.push(NOTE('Permission is not confirmed. Do not mention this conversation in the video until it is.', 'warn'));
    }
    return b;
  }

  function workspaceBlocks(m) {
    var w = m.workspace;
    var b = [H1('Workspace Reset')];

    b.push(H2('Reset Details'));
    b.push(KV([
      ['Date', w.date ? formatIsoDate(w.date) : NOT_RECORDED],
      ['Time spent', w.durationMinutes ? w.durationMinutes + ' minutes' : NOT_RECORDED]
    ]));

    b.push(H2('Security Checklist'));
    if (w.checklist.length === 0) {
      b.push(empty());
    } else {
      b.push(TABLE(
        ['Item', 'Result'],
        w.checklist.map(function (i) { return [i.label, i.done ? 'Done' : 'Not done']; }),
        [0.82, 0.18]
      ));
      var done = w.checklist.filter(function (i) { return i.done; }).length;
      b.push(P(done + ' of ' + w.checklist.length + ' items done.', { muted: true }));
    }

    b.push(H2('Weekly Reminder'));
    b.push(P(or(w.reminder)));

    b.push(H2('Before and After'));
    b.push(KV([
      ['Before: what I noticed', or(w.beforeNotes)],
      ['After: what changed', or(w.afterNotes)]
    ]));
    ['before', 'after'].forEach(function (k) {
      var label = k === 'before' ? 'Before' : 'After';
      if (w.photos && w.photos[k]) {
        b.push(IMG(k, label + ' photo'));
      } else {
        b.push(NOTE(label + ' photo is not attached.', 'warn'));
      }
    });
    return b;
  }

  function coverBlocks(m, result) {
    var b = [
      { t: 'title', text: 'Personal Playbook', sub: '7-Day Challenge Submission Report' },
      KV([
        ['Prepared by', or(m.studentName, 'Name not entered')],
        ['Challenge period', 'Dec 12 to Dec 18, 2026 (tracking days 1 to 7)'],
        ['Report generated', m.generatedOn]
      ])
    ];
    if (result) {
      b.push(NOTE(
        result.ready
          ? 'All ' + result.total + ' submission criteria show complete information.'
          : result.complete + ' of ' + result.total + ' criteria are complete. Items marked incomplete are listed on the last page and are left blank in this report, not filled in.',
        result.ready ? 'ok' : 'warn'
      ));
    }
    b.push(H3('Contents'));
    b.push(UL(['Daily Log', 'Pressure Plan', 'Team Insight', 'Workspace Reset', 'Completeness Check']));
    return b;
  }

  function completenessBlocks(result) {
    var b = [H1('Completeness Check')];
    b.push(P(result.complete + ' of ' + result.total + ' criteria complete, ' + result.partial + ' partly complete, ' + result.missing + ' missing.', { muted: true }));
    var label = { complete: 'Complete', partial: 'Partly complete', missing: 'Missing' };
    b.push(TABLE(
      ['#', 'Criterion', 'Status'],
      result.items.map(function (it) { return [String(it.number), it.label, label[it.status]]; }),
      [0.07, 0.68, 0.25]
    ));
    var gaps = result.items.filter(function (it) { return it.status !== 'complete'; });
    if (gaps.length) {
      b.push(H3('What is still missing'));
      b.push(UL(gaps.reduce(function (acc, it) {
        it.missing.forEach(function (msg) { acc.push(it.number + '. ' + it.label + ': ' + msg); });
        return acc;
      }, [])));
    }
    return b;
  }

  /**
   * @param {string} key  'cover' | 'daily' | 'pressure' | 'team' | 'workspace' | 'completeness' | 'full'
   */
  function sectionBlocks(model, key, result) {
    switch (key) {
      case 'cover': return coverBlocks(model, result);
      case 'daily': return dailyBlocks(model);
      case 'pressure': return pressureBlocks(model);
      case 'team': return teamBlocks(model);
      case 'workspace': return workspaceBlocks(model);
      case 'completeness': return completenessBlocks(result);
      case 'full':
        return [].concat(
          coverBlocks(model, result), [BREAK()],
          dailyBlocks(model), [BREAK()],
          pressureBlocks(model), [BREAK()],
          teamBlocks(model), [BREAK()],
          workspaceBlocks(model), [BREAK()],
          completenessBlocks(result)
        );
      default: return [];
    }
  }

  // ---- HTML preview (uses the app's own pb-* classes) ------------------------
  function esc(v) { return global.PlaybookUI.escapeHtml(v); }

  function previewHtml(blocks, photoLookup) {
    return blocks.map(function (b) {
      switch (b.t) {
        case 'title':
          return '<div class="pb-report-title"><h1>' + esc(b.text) + '</h1><p>' + esc(b.sub) + '</p></div>';
        case 'h1': return '<h2 class="pb-report-h1">' + esc(b.text) + '</h2>';
        case 'h2': return '<h3 class="pb-report-h2">' + esc(b.text) + '</h3>';
        case 'h3': return '<h4 class="pb-report-h3">' + esc(b.text) + '</h4>';
        case 'p': return '<p class="pb-report-p' + (b.muted ? ' is-muted' : '') + '">' + esc(b.text) + '</p>';
        case 'kv':
          return '<dl class="pb-report-kv">' + b.rows.map(function (r) {
            var blank = r[1] === NOT_RECORDED;
            return '<dt>' + esc(r[0]) + '</dt><dd' + (blank ? ' class="is-blank"' : '') + '>' + esc(r[1]) + '</dd>';
          }).join('') + '</dl>';
        case 'ul':
          return '<ul class="pb-report-ul">' + b.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>';
        case 'table':
          return '<div class="pb-report-table-wrap"><table class="pb-report-table"><thead><tr>' +
            b.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            b.rows.map(function (r) {
              return '<tr>' + r.map(function (c) {
                var blank = c === NOT_RECORDED || c === NO_ENTRIES;
                return '<td' + (blank ? ' class="is-blank"' : '') + '>' + esc(c) + '</td>';
              }).join('') + '</tr>';
            }).join('') + '</tbody></table></div>';
        case 'note':
          return '<div class="pb-report-note is-' + esc(b.tone) + '">' + esc(b.text) + '</div>';
        case 'img': {
          var src = photoLookup && photoLookup(b.kind);
          return src
            ? '<figure class="pb-report-fig"><img src="' + esc(src) + '" alt="' + esc(b.caption) + '"><figcaption>' + esc(b.caption) + '</figcaption></figure>'
            : '';
        }
        case 'break': return '<hr class="pb-report-break">';
        default: return '';
      }
    }).join('');
  }

  NS.report = {
    NOT_RECORDED: NOT_RECORDED,
    NO_ENTRIES: NO_ENTRIES,
    SECTION_KEYS: SECTION_KEYS,
    buildModel: buildModel,
    sectionBlocks: sectionBlocks,
    previewHtml: previewHtml
  };
})(window);
