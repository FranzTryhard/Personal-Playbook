/**
 * Submission rubric evaluator (no DOM access).
 *
 * Reads the saved playbook state and reports, for each of the 21 submission
 * criteria, whether the information is complete, partly there, or missing.
 *
 * Rules:
 *  - Nothing is inferred or auto-completed. A criterion is "complete" only when
 *    the user has actually recorded the information.
 *  - A day with no pillar check-ins, tasks, obstacles or notes counts as "not logged".
 *  - Text that is still exactly the app's starting text produces a non-blocking
 *    notice so the user can confirm it is really what they planned.
 *
 * NOTE: The official course rubric text was not available in the repository, so
 * these 21 criteria are derived from the user's export requirements. Edit the
 * CRITERIA list below if the course rubric words things differently.
 */
(function (global) {
  'use strict';

  var NS = (global.PlaybookSubmission = global.PlaybookSubmission || {});
  var Store = global.PlaybookStore;

  var SECTIONS = [
    { id: 'daily', title: 'Daily Log', icon: 'check_circle' },
    { id: 'pressure', title: 'Pressure Plan', icon: 'self_improvement' },
    { id: 'team', title: 'Team Insight', icon: 'forum' },
    { id: 'workspace', title: 'Workspace Reset', icon: 'desk' }
  ];

  function str(v) {
    return String(v == null ? '' : v).trim();
  }

  function dayName(d) {
    var info = Store.DAY_SCHEDULE[d];
    return 'Day ' + d + (info ? ' (' + info.date + ')' : '');
  }

  function listDays(days) {
    return days.map(dayName).join(', ');
  }

  function countSentences(text) {
    var t = str(text);
    if (!t) return 0;
    var m = t.match(/[^.!?]+[.!?]+/g);
    return m ? m.length : 1;
  }

  function toMinutes(hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(str(hhmm));
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  }

  /** Normalised view of the extra Submission Center fields. */
  function getDetails(state) {
    var fs = (state && state.finalSubmission) || {};
    var rd = fs.reportDetails || {};
    return {
      studentName: str(rd.studentName),
      bookTitle: str(rd.bookTitle),
      chaptersRead: str(rd.chaptersRead),
      resetDurationMinutes: str(rd.resetDurationMinutes),
      weeklyReminder: str(rd.weeklyReminder),
      includeTeammateIdentity: Boolean(rd.includeTeammateIdentity),
      includeConversationTopic: Boolean(rd.includeConversationTopic),
      videoFileName: str(rd.videoFileName),
      markedReady: Boolean(rd.markedReady),
      confirmed: {
        pillars: Boolean(rd.confirmedStarter && rd.confirmedStarter.pillars),
        habit: Boolean(rd.confirmedStarter && rd.confirmedStarter.habit),
        routine: Boolean(rd.confirmedStarter && rd.confirmedStarter.routine),
        schedule: Boolean(rd.confirmedStarter && rd.confirmedStarter.schedule)
      }
    };
  }

  function activePillars(state) {
    return (state.pillars || []).filter(function (p) { return p.active; });
  }

  /** Everything the report needs to know about one tracking day (1-7). */
  function daySummary(state, d) {
    var active = activePillars(state);
    var log = (state.dailyLogs && state.dailyLogs[d]) || {};
    var doneIds = Array.isArray(log.completedPillars) ? log.completedPillars : [];
    var donePillars = active.filter(function (p) { return doneIds.indexOf(p.id) !== -1; });
    var missedPillars = active.filter(function (p) { return doneIds.indexOf(p.id) === -1; });
    var mits = Array.isArray(log.mits) ? log.mits : [];
    var planned = mits.filter(function (m) { return str(m.text); });
    var completed = planned.filter(function (m) { return m.done; });
    var anyMitActivity = mits.some(function (m) { return str(m.text) || m.done; });
    var info = Store.DAY_SCHEDULE[d] || { date: '', milestone: '' };

    return {
      day: d,
      date: info.date,
      milestone: info.milestone,
      activeCount: active.length,
      donePillars: donePillars,
      missedPillars: missedPillars,
      score: donePillars.length,
      pct: active.length > 0 ? Math.round((donePillars.length / active.length) * 100) : 0,
      planned: planned,
      completedTasks: completed,
      obstacles: str(log.obstacles),
      notes: str(log.notes),
      logged: donePillars.length > 0 || anyMitActivity || Boolean(str(log.obstacles)) || Boolean(str(log.notes))
    };
  }

  function allDaySummaries(state) {
    var out = [];
    for (var d = 1; d <= 7; d++) out.push(daySummary(state, d));
    return out;
  }

  /** The day that holds the full-day time-block schedule (most blocks; ties -> selectedDay, then Day 4). */
  function primaryTimeBlockDay(state) {
    var tb = state.timeBlocking || {};
    var blocks = Array.isArray(tb.blocks) ? tb.blocks : [];
    var counts = {};
    blocks.forEach(function (b) { counts[b.day] = (counts[b.day] || 0) + 1; });
    var best = 0;
    var bestDay = null;
    Object.keys(counts).forEach(function (k) {
      var n = counts[k];
      var day = parseInt(k, 10);
      if (n > best || (n === best && day === tb.selectedDay)) {
        best = n;
        bestDay = day;
      }
    });
    return bestDay;
  }

  function timeBlocksForDay(state, day) {
    var blocks = ((state.timeBlocking && state.timeBlocking.blocks) || []).filter(function (b) {
      return b.day === day;
    });
    return blocks.sort(function (a, b) {
      return (toMinutes(a.start) || 0) - (toMinutes(b.start) || 0);
    });
  }

  function sameText(a, b) {
    return str(a) === str(b);
  }

  var CONFIRM_HINT = ' Tick the confirmation under "Report details" if this is your own.';

  function pillarsUntouched(active) {
    var defaults = Store.DEFAULT_PILLARS;
    return active.length === defaults.length && active.every(function (p, i) {
      var d = defaults[i];
      return sameText(p.name, d.name) && sameText(p.description, d.description) &&
        sameText(p.purpose, d.purpose) && sameText(p.longTermGoal, d.longTermGoal);
    });
  }

  function scheduleUntouched(blocks) {
    var d = Store.DEFAULT_TIME_BLOCKS;
    return blocks.length === d.length && blocks.every(function (b, i) {
      return sameText(b.activity, d[i].activity) && sameText(b.start, d[i].start) && sameText(b.end, d[i].end);
    });
  }

  // ---- result helpers -------------------------------------------------------
  function complete(notices) { return { status: 'complete', missing: [], notices: notices || [] }; }
  function partial(missing, notices) { return { status: 'partial', missing: missing, notices: notices || [] }; }
  function missing(missingList, notices) { return { status: 'missing', missing: missingList, notices: notices || [] }; }

  function fromCount(have, total, missingList, notices) {
    if (have >= total) return complete(notices);
    if (have === 0) return missing(missingList, notices);
    return partial(missingList, notices);
  }

  // ---- the 21 criteria ------------------------------------------------------
  var CRITERIA = [
    // ===== Daily Log =====
    {
      id: 'c01', section: 'daily', href: '#/my-pillars',
      label: 'Personal playbook with four pillars',
      check: function (ctx) {
        var n = ctx.active.length;
        var unnamed = ctx.active.filter(function (p) { return !str(p.name); }).length;
        var gaps = [];
        if (n === 0) return missing(['No active pillars are set up.']);
        if (n !== 4) gaps.push(n + ' active pillars; the assignment asks for four.');
        if (unnamed) gaps.push(unnamed + ' pillar(s) have no name.');
        if (pillarsUntouched(ctx.active) && !ctx.details.confirmed.pillars) {
          gaps.push('Pillars are still the app\'s starting text.' + CONFIRM_HINT);
        }
        return gaps.length ? partial(gaps) : complete();
      }
    },
    {
      id: 'c02', section: 'daily', href: '#/my-pillars',
      label: 'Daily actions, long-term goals and reasons',
      check: function (ctx) {
        var gaps = [];
        var anyFilled = false;
        if (ctx.active.length === 0) return missing(['No active pillars to describe.']);
        ctx.active.forEach(function (p) {
          var miss = [];
          if (!str(p.description)) miss.push('daily action');
          if (!str(p.longTermGoal)) miss.push('long-term goal');
          if (!str(p.purpose)) miss.push('reason');
          if (miss.length < 3) anyFilled = true;
          if (miss.length) gaps.push((str(p.name) || 'Unnamed pillar') + ': missing ' + miss.join(', ') + '.');
        });
        if (!gaps.length && pillarsUntouched(ctx.active) && !ctx.details.confirmed.pillars) {
          return partial(['Goals and reasons are still the app\'s starting text.' + CONFIRM_HINT]);
        }
        if (!gaps.length) return complete();
        return anyFilled ? partial(gaps) : missing(gaps);
      }
    },
    {
      id: 'c03', section: 'daily', href: '#/submission-center',
      label: 'Reading book title and chapter count',
      check: function (ctx) {
        var gaps = [];
        var have = 0;
        if (ctx.details.bookTitle) have += 1; else gaps.push('Book title not entered.');
        if (/\d/.test(ctx.details.chaptersRead)) have += 1; else gaps.push('Chapter count not entered.');
        return fromCount(have, 2, gaps);
      }
    },
    {
      id: 'c04', section: 'daily', href: '#/daily-tracker',
      label: 'All seven daily logs with pillar completion scores',
      check: function (ctx) {
        var unlogged = ctx.days.filter(function (d) { return !d.logged; }).map(function (d) { return d.day; });
        var have = 7 - unlogged.length;
        return fromCount(have, 7, unlogged.length ? ['No entries yet for ' + listDays(unlogged) + '.'] : []);
      }
    },
    {
      id: 'c05', section: 'daily', href: '#/daily-tracker',
      label: 'Planned and completed tasks for each day',
      check: function (ctx) {
        var none = ctx.days.filter(function (d) { return d.planned.length === 0; }).map(function (d) { return d.day; });
        return fromCount(7 - none.length, 7, none.length ? ['No planned tasks written for ' + listDays(none) + '.'] : []);
      }
    },
    {
      id: 'c06', section: 'daily', href: '#/daily-tracker',
      label: 'Obstacles and how I handled them',
      check: function (ctx) {
        var none = ctx.days.filter(function (d) { return !d.obstacles; }).map(function (d) { return d.day; });
        var gaps = none.length
          ? ['No obstacle entry for ' + listDays(none) + '. If a day had none, write that so it is on record.']
          : [];
        return fromCount(7 - none.length, 7, gaps);
      }
    },
    {
      id: 'c07', section: 'daily', href: '#/weekly-reflection',
      label: 'Three end-of-week reflection questions and answers',
      check: function (ctx) {
        var qs = (ctx.state.weeklyReflection && ctx.state.weeklyReflection.questions) || [];
        var gaps = [];
        var notices = [];
        var done = 0;
        for (var i = 0; i < 3; i++) {
          var q = qs[i] || {};
          var hasQ = Boolean(str(q.question));
          var hasA = Boolean(str(q.answer));
          if (hasQ && hasA) {
            done += 1;
            var s = countSentences(q.answer);
            if (s < 2 || s > 3) notices.push('Answer ' + (i + 1) + ' has ' + s + ' sentence(s); the target is 2-3.');
          } else if (!hasQ && !hasA) {
            gaps.push('Question ' + (i + 1) + ' is empty.');
          } else if (!hasQ) {
            gaps.push('Question ' + (i + 1) + ' wording is missing.');
          } else {
            gaps.push('Question ' + (i + 1) + ' has no answer.');
          }
        }
        return fromCount(done, 3, gaps, notices);
      }
    },

    // ===== Pressure Plan =====
    {
      id: 'c08', section: 'pressure', href: '#/habit-tracker',
      label: 'Habit being eliminated',
      check: function (ctx) {
        var name = str(ctx.state.habitTracker && ctx.state.habitTracker.habitName);
        if (!name) return missing(['No habit named.']);
        var dflt = str(Store.createDefaultState().habitTracker.habitName);
        if (name === dflt && !ctx.details.confirmed.habit) return partial(['Still the app\'s starting habit.' + CONFIRM_HINT]);
        return complete();
      }
    },
    {
      id: 'c09', section: 'pressure', href: '#/habit-tracker',
      label: 'Replacement habit',
      check: function (ctx) {
        var rep = str(ctx.state.habitTracker && ctx.state.habitTracker.replacement);
        if (!rep) return missing(['No replacement habit written.']);
        var dflt = str(Store.createDefaultState().habitTracker.replacement);
        if (rep === dflt && !ctx.details.confirmed.habit) return partial(['Still the app\'s starting text.' + CONFIRM_HINT]);
        return complete();
      }
    },
    {
      id: 'c10', section: 'pressure', href: '#/habit-tracker',
      label: 'Seven-day slip tracker',
      check: function (ctx) {
        var days = (ctx.state.habitTracker && ctx.state.habitTracker.days) || {};
        var pending = [];
        for (var d = 1; d <= 7; d++) {
          var e = days[d];
          if (!e || !e.status || e.status === 'pending') pending.push(d);
        }
        return fromCount(7 - pending.length, 7, pending.length ? ['Not logged for ' + listDays(pending) + '.'] : []);
      }
    },
    {
      id: 'c11', section: 'pressure', href: '#/time-blocking',
      label: 'Full-day time-blocked schedule',
      check: function (ctx) {
        var blocks = ctx.blocks;
        if (blocks.length === 0) return missing(['No time blocks planned.']);
        var gaps = [];
        var withActivity = blocks.filter(function (b) { return str(b.activity); });
        if (withActivity.length < blocks.length) gaps.push((blocks.length - withActivity.length) + ' block(s) have no planned activity.');
        var starts = blocks.map(function (b) { return toMinutes(b.start); }).filter(function (n) { return n !== null; });
        var ends = blocks.map(function (b) { return toMinutes(b.end); }).filter(function (n) { return n !== null; });
        var span = starts.length && ends.length ? (Math.max.apply(null, ends) - Math.min.apply(null, starts)) / 60 : 0;
        if (blocks.length < 6) gaps.push('Only ' + blocks.length + ' block(s) on ' + dayName(ctx.blockDay) + '; a full day needs at least 6.');
        if (span < 8) gaps.push('The schedule covers ' + (Math.round(span * 10) / 10) + ' hour(s); a full day needs at least 8.');
        if (scheduleUntouched(blocks) && !ctx.details.confirmed.schedule) {
          gaps.push('The schedule is still the app\'s template.' + CONFIRM_HINT);
        }
        return gaps.length ? partial(gaps) : complete();
      }
    },
    {
      id: 'c12', section: 'pressure', href: '#/time-blocking',
      label: 'Planned versus actual activities',
      check: function (ctx) {
        var blocks = ctx.blocks;
        if (blocks.length === 0) return missing(['No time blocks to compare.']);
        var withActual = blocks.filter(function (b) { return str(b.actualActivity); });
        var gaps = [];
        if (withActual.length < blocks.length) {
          gaps.push('Actual activity missing for ' + (blocks.length - withActual.length) + ' of ' + blocks.length + ' blocks on ' + dayName(ctx.blockDay) + '. If it went to plan, write "As planned".');
        }
        return fromCount(withActual.length, blocks.length, gaps);
      }
    },
    {
      id: 'c13', section: 'pressure', href: '#/pressure-plan',
      label: 'Three-to-five-line step-back routine',
      check: function (ctx) {
        var steps = (ctx.state.pressurePlan && ctx.state.pressurePlan.steps) || [];
        var filled = steps.filter(function (s) { return str(s.detail); });
        if (steps.length === 0 || filled.length === 0) return missing(['No step-back routine written.']);
        var gaps = [];
        if (filled.length < 3) gaps.push('Only ' + filled.length + ' step(s) written; the routine needs 3 to 5.');
        if (filled.length > 5) gaps.push(filled.length + ' steps written; the routine should be 3 to 5 lines.');
        if (filled.length < steps.length) gaps.push((steps.length - filled.length) + ' step(s) have a title but no action.');
        var dflt = Store.createDefaultState().pressurePlan.steps;
        var untouched = steps.length === dflt.length && steps.every(function (s, i) {
          return sameText(s.title, dflt[i].title) && sameText(s.detail, dflt[i].detail);
        });
        if (untouched && !ctx.details.confirmed.routine) gaps.push('The routine is still the app\'s starting text.' + CONFIRM_HINT);
        return gaps.length ? partial(gaps) : complete();
      }
    },

    // ===== Team Insight =====
    {
      id: 'c14', section: 'team', href: '#/team-insight',
      label: 'Confirmation of the 15-20 minute non-work conversation',
      check: function (ctx) {
        var ti = ctx.state.teamInsight || {};
        var gaps = [];
        var notices = [];
        if (!ti.completed) gaps.push('Conversation is not marked complete.');
        if (!str(ti.conversationDate)) gaps.push('Conversation date is empty.');
        var dflt = Store.createDefaultState().teamInsight;
        if (!str(ti.durationMinutes)) gaps.push('Duration is empty.');
        else if (sameText(ti.durationMinutes, dflt.durationMinutes)) gaps.push('Duration still shows the placeholder "' + dflt.durationMinutes + '". Enter how long it actually lasted.');
        if (ti.completed && str(ti.conversationDate) && sameText(ti.conversationDate, dflt.conversationDate)) {
          notices.push('The date is still the scheduled default (Dec 14). Change it if the conversation happened on another day.');
        }
        if (!gaps.length) return complete(notices);
        var nothing = !ti.completed && !str(ti.topic) && !str(ti.keyTakeaways);
        return nothing ? missing(gaps, notices) : partial(gaps, notices);
      }
    },
    {
      id: 'c15', section: 'team', href: '#/team-insight',
      label: 'One thing learned from the conversation',
      check: function (ctx) {
        return str(ctx.state.teamInsight && ctx.state.teamInsight.keyTakeaways)
          ? complete() : missing(['Nothing recorded about what you learned.']);
      }
    },
    {
      id: 'c16', section: 'team', href: '#/team-insight',
      label: 'How it will change my working relationship',
      check: function (ctx) {
        return str(ctx.state.teamInsight && ctx.state.teamInsight.observableChange)
          ? complete() : missing(['No change to your working relationship written.']);
      }
    },
    {
      id: 'c17', section: 'team', href: '#/team-insight',
      label: 'Permission to mention it in the video',
      check: function (ctx) {
        return ctx.state.teamInsight && ctx.state.teamInsight.permissionAsked
          ? complete() : missing(['Permission to mention the conversation in the video is not confirmed.']);
      }
    },

    // ===== Workspace Reset =====
    {
      id: 'c18', section: 'workspace', href: '#/submission-center',
      label: 'Workspace reset duration',
      check: function (ctx) {
        var raw = ctx.details.resetDurationMinutes;
        var n = parseFloat(raw);
        if (!raw) return missing(['Reset duration not entered.']);
        if (!(n > 0)) return partial(['Enter the reset duration as a number of minutes greater than 0.']);
        return complete();
      }
    },
    {
      id: 'c19', section: 'workspace', href: '#/workspace-reset',
      label: 'Security checklist results',
      check: function (ctx) {
        var list = (ctx.state.workspaceReset && ctx.state.workspaceReset.checklist) || [];
        if (list.length === 0) return missing(['No checklist items found.']);
        var open = list.filter(function (i) { return !i.done; });
        var gaps = open.map(function (i) { return 'Not done: ' + str(i.label); });
        return fromCount(list.length - open.length, list.length, gaps);
      }
    },
    {
      id: 'c20', section: 'workspace', href: '#/submission-center',
      label: 'Weekly reminder information',
      check: function (ctx) {
        return ctx.details.weeklyReminder ? complete() : missing(['Weekly reminder details not entered.']);
      }
    },
    {
      id: 'c21', section: 'workspace', href: '#/submission-center',
      label: 'Before-and-after workspace photos',
      check: function (ctx) {
        var hasB = Boolean(ctx.photos && ctx.photos.before);
        var hasA = Boolean(ctx.photos && ctx.photos.after);
        if (hasB && hasA) return complete();
        var gaps = [];
        if (!hasB) gaps.push('Before photo not attached.');
        if (!hasA) gaps.push('After photo not attached.');
        var saved = Boolean(ctx.state.finalSubmission && ctx.state.finalSubmission.manualChecks && ctx.state.finalSubmission.manualChecks.workspacePhotosSaved);
        var notices = saved ? ['You ticked "photos saved" on Final Submission, but a photo has to be attached here to appear in the PDF.'] : [];
        return (hasB || hasA) ? partial(gaps, notices) : missing(gaps, notices);
      }
    }
  ];

  /**
   * Evaluate every criterion.
   * @param {object} state  playbook state
   * @param {object} photos {before: meta|null, after: meta|null}
   */
  function evaluate(state, photos) {
    var blockDay = primaryTimeBlockDay(state);
    var ctx = {
      state: state,
      photos: photos || {},
      details: getDetails(state),
      active: activePillars(state),
      days: allDaySummaries(state),
      blockDay: blockDay,
      blocks: blockDay === null ? [] : timeBlocksForDay(state, blockDay)
    };

    var items = CRITERIA.map(function (c, i) {
      var r = c.check(ctx);
      return {
        id: c.id,
        number: i + 1,
        section: c.section,
        label: c.label,
        href: c.href,
        status: r.status,
        missing: r.missing,
        notices: r.notices
      };
    });

    var counts = { complete: 0, partial: 0, missing: 0 };
    items.forEach(function (it) { counts[it.status] += 1; });

    var bySection = {};
    SECTIONS.forEach(function (s) {
      var inSec = items.filter(function (it) { return it.section === s.id; });
      bySection[s.id] = {
        id: s.id,
        title: s.title,
        total: inSec.length,
        complete: inSec.filter(function (it) { return it.status === 'complete'; }).length
      };
    });

    return {
      items: items,
      total: items.length,
      complete: counts.complete,
      partial: counts.partial,
      missing: counts.missing,
      pct: Math.round((counts.complete / items.length) * 100),
      ready: counts.complete === items.length,
      bySection: bySection,
      ctx: ctx
    };
  }

  NS.SECTIONS = SECTIONS;
  NS.CRITERIA = CRITERIA;
  NS.evaluate = evaluate;
  NS.getDetails = getDetails;
  NS.daySummary = daySummary;
  NS.allDaySummaries = allDaySummaries;
  NS.primaryTimeBlockDay = primaryTimeBlockDay;
  NS.timeBlocksForDay = timeBlocksForDay;
  NS.countSentences = countSentences;
})(window);
