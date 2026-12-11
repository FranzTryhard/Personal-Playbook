/**
 * Final Submission View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function render() {
    return (
      UI.pageHeader({
        eyebrow: 'Submission · Day 8',
        title: 'Final Submission Readiness',
        subtitle: 'Verify all 9 deliverables and prepare your 5–7 minute final reflection video for Day 8 (Dec 19).',
        actionsHtml: UI.badge('1 / 9 ready', 'accent', 'fs-readiness-badge')
      }) +

      '<section class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">' +
        '<article class="pb-card flex flex-col gap-gutter-md">' +
          UI.sectionHeader({
            icon: 'fact_check',
            title: '9-Point Assignment Checklist',
            subtitle: 'Items update automatically from your workspace progress.'
          }) +
          '<div class="pb-progress-track"><div id="fs-readiness-bar" class="pb-progress-fill" style="width: 11%;"></div></div>' +
          '<ul id="fs-checklist" class="flex flex-col gap-gutter-sm"></ul>' +
          '<div class="pt-gutter-md pb-divider-top flex flex-col gap-gutter-sm">' +
            '<span class="font-label text-label-md pb-text">External Deliverable Sign-offs</span>' +
            '<label class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
              '<input id="fs-check-photos" type="checkbox" class="pb-checkbox">' +
              '<span class="font-body text-body-sm pb-text">Before &amp; After photos saved in 05-Workspace-Photos</span>' +
            '</label>' +
            '<label class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
              '<input id="fs-check-video" type="checkbox" class="pb-checkbox">' +
              '<span class="font-body text-body-sm pb-text">5–7 minute final reflection video recorded in 06-Final-Video</span>' +
            '</label>' +
            '<label class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
              '<input id="fs-check-package" type="checkbox" class="pb-checkbox">' +
              '<span class="font-body text-body-sm pb-text">Final submission files verified in 07-Submission</span>' +
            '</label>' +
          '</div>' +
        '</article>' +

        '<article class="pb-card flex flex-col gap-gutter-md">' +
          UI.sectionHeader({
            icon: 'videocam',
            title: 'Final Reflection Video Planner',
            rightHtml: UI.badge('5–7 min target', 'accent')
          }) +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Video title</span>' +
            '<input id="fs-video-title" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Video file path or link</span>' +
            '<input id="fs-video-link" type="text" placeholder="e.g., 06-Final-Video/final-reflection.mp4" class="pb-input font-mono">' +
          '</label>' +
          '<div class="pb-subcard flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Suggested 6-Minute Outline</span>' +
            '<ul class="font-body text-body-sm pb-text-muted list-disc pl-5 space-y-1">' +
              '<li>0:00–1:00 — Introduce your 4 Daily Pillars &amp; baseline</li>' +
              '<li>1:00–2:30 — 7-day consistency, wins &amp; habit reduction</li>' +
              '<li>2:30–4:00 — Time-blocking comparison &amp; pressure plan practice</li>' +
              '<li>4:00–5:30 — Teammate insight (with permission) &amp; workspace reset</li>' +
              '<li>5:30–6:30 — Key takeaways &amp; ongoing commitments</li>' +
            '</ul>' +
          '</div>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Talking points &amp; script notes</span>' +
            '<textarea id="fs-outline-notes" rows="5" placeholder="Draft key talking points or metrics to mention on camera..." class="pb-textarea"></textarea>' +
          '</label>' +
        '</article>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var fs = state.finalSubmission;
    var badgeEl = root.querySelector('#fs-readiness-badge');
    var barEl = root.querySelector('#fs-readiness-bar');
    var listEl = root.querySelector('#fs-checklist');
    var photosCheck = root.querySelector('#fs-check-photos');
    var videoCheck = root.querySelector('#fs-check-video');
    var packageCheck = root.querySelector('#fs-check-package');
    var titleEl = root.querySelector('#fs-video-title');
    var linkEl = root.querySelector('#fs-video-link');
    var notesEl = root.querySelector('#fs-outline-notes');

    titleEl.value = fs.videoTitle || '';
    linkEl.value = fs.videoLinkOrFile || '';
    notesEl.value = fs.outlineNotes || '';
    photosCheck.checked = Boolean(fs.manualChecks.workspacePhotosSaved);
    videoCheck.checked = Boolean(fs.manualChecks.videoRecorded);
    packageCheck.checked = Boolean(fs.manualChecks.submissionPackaged);

    function renderChecklist() {
      var metrics = Store.getMetrics(state);
      var pct = Math.round((metrics.readinessDone / metrics.readinessTotal) * 100);
      badgeEl.textContent = metrics.readinessDone + ' / ' + metrics.readinessTotal + ' ready';
      badgeEl.className = metrics.readinessDone === metrics.readinessTotal
        ? 'pb-badge pb-badge-success tabular-nums'
        : 'pb-badge pb-badge-accent tabular-nums';
      if (barEl) barEl.style.width = pct + '%';

      listEl.innerHTML = metrics.submissionChecklist.map(function (item) {
        var icon = item.done ? 'check_box' : 'check_box_outline_blank';
        var iconColor = item.done ? 'pb-text-success' : 'pb-text-muted';
        var textColor = item.done ? 'pb-text' : 'pb-text-muted';

        return (
          '<li class="pb-row-card flex items-center justify-between gap-gutter-sm">' +
            '<div class="flex items-center gap-gutter-sm min-w-0">' +
              '<span class="material-symbols-outlined text-[18px] ' + iconColor + ' shrink-0" aria-hidden="true">' + icon + '</span>' +
              '<span class="font-body text-body-sm ' + textColor + '">' + UI.escapeHtml(item.label) + '</span>' +
            '</div>' +
            '<a href="' + UI.escapeHtml(item.href) + '" class="pb-link shrink-0">Open</a>' +
          '</li>'
        );
      }).join('');
    }

    [
      [photosCheck, 'workspacePhotosSaved'],
      [videoCheck, 'videoRecorded'],
      [packageCheck, 'submissionPackaged']
    ].forEach(function (pair) {
      pair[0].addEventListener('change', function () {
        fs.manualChecks[pair[1]] = pair[0].checked;
        if (pair[1] === 'videoRecorded' && pair[0].checked) {
          Store.addActivity(state, 'Marked final reflection video recorded', 'submission');
        }
        Store.saveState(state);
        renderChecklist();
      });
    });

    titleEl.addEventListener('input', function () {
      fs.videoTitle = titleEl.value;
      Store.saveState(state);
    });

    linkEl.addEventListener('input', function () {
      fs.videoLinkOrFile = linkEl.value;
      Store.saveState(state);
    });

    notesEl.addEventListener('input', function () {
      fs.outlineNotes = notesEl.value;
      Store.saveState(state);
    });

    renderChecklist();
  }

  Router.register('final-submission', {
    title: 'Final Submission',
    render: render,
    mount: mount
  });
})();
