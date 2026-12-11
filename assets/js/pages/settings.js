/**
 * Settings & Data Backup View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function render() {
    var currentTheme = UI.getTheme();

    return (
      UI.pageHeader({
        eyebrow: 'Preferences & Backup',
        title: 'Settings & Data Backup',
        subtitle: 'Customize appearance, export your local Personal Playbook data as JSON, restore from backup, or reset to baseline.'
      }) +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'palette',
          title: 'Appearance',
          subtitle: 'Switch between Light and Dark theme across every view.'
        }) +
        '<div class="flex flex-wrap items-center justify-between gap-gutter-md">' +
          '<div class="flex flex-col gap-gutter-xs">' +
            '<span class="font-title text-title-sm pb-text">Color theme</span>' +
            '<span class="font-body text-body-sm pb-text-muted">Saved locally in browser storage.</span>' +
          '</div>' +
          '<div class="flex items-center gap-gutter-sm">' +
            '<button type="button" data-theme-choice="light" class="theme-choice-btn ' + (currentTheme === 'light' ? 'pb-btn-primary' : 'pb-btn-secondary') + '">' +
              '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">light_mode</span>' +
              '<span>Light</span>' +
            '</button>' +
            '<button type="button" data-theme-choice="dark" class="theme-choice-btn ' + (currentTheme === 'dark' ? 'pb-btn-primary' : 'pb-btn-secondary') + '">' +
              '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">dark_mode</span>' +
              '<span>Dark</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">' +
        '<article class="h-full pb-card flex flex-col justify-between gap-gutter-md">' +
          '<div class="flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'download',
              title: 'Export JSON Backup'
            }) +
            '<p class="font-body text-body-sm pb-text-muted">' +
              'Download a complete snapshot of your pillars, daily check-ins, habit logs, time blocks, and reflections.' +
            '</p>' +
          '</div>' +
          '<button id="export-json-btn" type="button" class="pb-btn-primary w-full">' +
            '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>' +
            '<span>Download Backup (.json)</span>' +
          '</button>' +
        '</article>' +

        '<article class="h-full pb-card flex flex-col justify-between gap-gutter-md">' +
          '<div class="flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'upload',
              title: 'Restore from Backup'
            }) +
            '<p class="font-body text-body-sm pb-text-muted">' +
              'Import a previously exported Personal Playbook JSON file to overwrite current browser data.' +
            '</p>' +
          '</div>' +
          '<label class="pb-btn-secondary w-full cursor-pointer">' +
            '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">upload</span>' +
            '<span>Choose Backup File</span>' +
            '<input id="import-json-input" type="file" accept=".json,application/json" class="sr-only">' +
          '</label>' +
        '</article>' +
      '</section>' +

      '<section class="pb-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">' +
        '<div class="flex flex-col gap-gutter-xs">' +
          '<div class="flex items-center gap-gutter-sm">' +
            '<span class="material-symbols-outlined text-[20px] pb-text-error" aria-hidden="true">warning</span>' +
            '<h2 class="font-headline text-headline-md pb-text-error">Reset All Playbook Data</h2>' +
          '</div>' +
          '<p class="font-body text-body-sm pb-text-muted">' +
            'Clear all logs and restore the default Day 0 baseline. This cannot be undone unless you exported a backup.' +
          '</p>' +
        '</div>' +
        '<button id="reset-all-btn" type="button" class="pb-btn-danger shrink-0">Reset to Baseline</button>' +
      '</section>'
    );
  }

  function mount(root) {
    var exportBtn = root.querySelector('#export-json-btn');
    var importInput = root.querySelector('#import-json-input');
    var resetBtn = root.querySelector('#reset-all-btn');
    var themeBtns = root.querySelectorAll('.theme-choice-btn');

    function syncThemeButtons() {
      var active = UI.getTheme();
      themeBtns.forEach(function (btn) {
        var choice = btn.getAttribute('data-theme-choice');
        btn.className = 'theme-choice-btn ' + (choice === active ? 'pb-btn-primary' : 'pb-btn-secondary');
      });
    }

    themeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var choice = btn.getAttribute('data-theme-choice');
        UI.applyTheme(choice);
        syncThemeButtons();
        UI.showToast('Theme switched to ' + choice + ' mode.');
      });
    });

    exportBtn.addEventListener('click', function () {
      var current = Store.loadState();
      var json = Store.exportJson(current);
      var blob = new Blob([json], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      var dateTag = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = 'personal-playbook-backup-' + dateTag + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      UI.showToast('Backup exported.');
    });

    importInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          Store.importJson(String(reader.result || ''));
          UI.showToast('Playbook data restored successfully.');
        } catch (err) {
          UI.showToast(err && err.message ? err.message : 'Failed to import JSON backup.');
        }
        importInput.value = '';
      };
      reader.readAsText(file);
    });

    resetBtn.addEventListener('click', function () {
      if (window.confirm('Reset all Personal Playbook progress, logs, and notes back to Day 0 baseline?')) {
        Store.resetState();
        UI.showToast('All data reset to Day 0 baseline.');
      }
    });
  }

  Router.register('settings', {
    title: 'Settings & Data Backup',
    render: render,
    mount: mount
  });
})();
