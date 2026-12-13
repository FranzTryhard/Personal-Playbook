/**
 * Page structure: groups the existing page modules into five menu items.
 * Old routes (e.g. #/habit-tracker) still work and open the matching tab.
 */
(function (global) {
  'use strict';
  var C = global.PlaybookComposite;

  C.define({
    id: 'today',
    eyebrow: 'Today',
    title: 'Today',
    subtitle: 'Your progress at a glance, then log the day.',
    layout: 'stack',
    parts: [
      { route: 'dashboard', label: 'Overview' },
      { route: 'daily-tracker', label: 'Daily log' }
    ]
  });

  C.define({
    id: 'pressure-plan',
    eyebrow: 'Pressure Plan',
    title: 'Pressure Plan',
    subtitle: 'Cut a habit, protect your time, and plan how you step back under pressure.',
    layout: 'tabs',
    parts: [
      { route: 'habit-tracker', label: 'Habit cut' },
      { route: 'time-blocking', label: 'Time blocking' },
      { route: 'pressure-plan', hash: 'step-back', label: 'Step-back routine' }
    ]
  });

  C.define({
    id: 'week-tasks',
    eyebrow: 'This week',
    title: 'Week Tasks',
    subtitle: 'The three one-off tasks for the week.',
    layout: 'tabs',
    parts: [
      { route: 'team-insight', label: 'Team Insight' },
      { route: 'workspace-reset', label: 'Workspace Reset' },
      { route: 'weekly-reflection', label: 'Weekly Reflection' }
    ]
  });

  C.define({
    id: 'setup',
    eyebrow: 'Setup',
    title: 'Setup & Backup',
    subtitle: 'Your pillars, plus export, import and reset for your data.',
    layout: 'tabs',
    parts: [
      { route: 'my-pillars', label: 'My Pillars' },
      { route: 'settings', label: 'Backup & data' }
    ]
  });
})(window);
