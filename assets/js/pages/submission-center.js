/**
 * Submission Center View
 * Reviews the 21 submission criteria, collects the few extra details the
 * report needs, manages workspace photos, previews the report, and downloads
 * the PDFs / photos / ZIP package. It never edits or completes any logged data.
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  var Sub = window.PlaybookSubmission;
  if (!Store || !UI || !Router || !Sub || !Sub.evaluate || !Sub.report || !Sub.photos || !Sub.pdf) return;

  var timers = [];

  var STATUS_BADGE = {
    complete: { text: 'Complete', variant: 'success' },
    partial: { text: 'Incomplete', variant: 'warning' },
    missing: { text: 'Missing', variant: 'error' }
  };

  // Criteria that are fixed on this page rather than on another page.
  var LOCAL_TARGET = { c01: 'sc-details', c02: 'sc-details', c08: 'sc-details', c09: 'sc-details', c11: 'sc-details', c13: 'sc-details' };

  function esc(v) { return UI.escapeHtml(v); }

  // The page is split into tabs so each view stays short. All panels are rendered at once
  // (only hidden), so the existing element lookups and saving logic work unchanged.
  var TABS = [
    { id: 'check', label: 'Checklist' },
    { id: 'details', label: 'Report details' },
    { id: 'video', label: 'Video' },
    { id: 'export', label: 'Export' }
  ];
  var targetTab = { 'sc-details': 'details', 'sc-photos': 'details', 'sc-video': 'video' };
  var lastTab = 'check';

  function render() {
    var sectionButtons = Sub.report.SECTION_KEYS.map(function (s) {
      return (
        '<button type="button" class="pb-btn-secondary w-full justify-between" data-dl="' + esc(s.key) + '">' +
          '<span class="flex items-center gap-gutter-sm">' +
            '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">picture_as_pdf</span>' +
            '<span>' + esc(s.title) + '</span>' +
          '</span>' +
          '<span class="font-label text-label-sm pb-text-muted">PDF</span>' +
        '</button>'
      );
    }).join('');

    var previewOptions =
      '<option value="full">Complete report</option>' +
      Sub.report.SECTION_KEYS.map(function (s) {
        return '<option value="' + esc(s.key) + '">' + esc(s.title) + '</option>';
      }).join('') +
      '<option value="completeness">Completeness check</option>';

    return (
      UI.pageHeader({
        title: 'Submission',
        subtitle: 'Check the 21 criteria, fill in what is missing, then download your files.'
      }) +

      '<section aria-label="Submission summary" class="pb-widgets">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">task_alt</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Complete</span><span id="sc-w-done" class="pb-widget-value">0 / 21</span><span class="pb-widget-sub">criteria done</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="amber"><span class="material-symbols-outlined" aria-hidden="true">pending</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Incomplete</span><span id="sc-w-partial" class="pb-widget-value">0</span><span class="pb-widget-sub">started, not finished</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="pink"><span class="material-symbols-outlined" aria-hidden="true">error</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Missing</span><span id="sc-w-missing" class="pb-widget-value">0</span><span class="pb-widget-sub">nothing entered yet</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="cyan"><span class="material-symbols-outlined" aria-hidden="true">inventory_2</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Package</span><span id="sc-w-state" class="pb-widget-value">Draft</span><span class="pb-widget-sub">Day 8 · Dec 18</span></div></article>' +
      '</section>' +

      '<div class="pb-sticky-progress" aria-label="Submission progress">' +
        '<div class="flex items-center justify-between gap-gutter-md">' +
          '<p id="sc-summary" class="font-label text-label-md pb-text tabular-nums"></p>' +
          '<a id="sc-next" class="pb-link hidden" href="#/submission-center"></a>' +
        '</div>' +
        '<div class="pb-progress-track" hidden><div id="sc-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
        '<div id="sc-seg" class="pb-seg" aria-hidden="true"></div>' +
        '<div id="sc-seg-legend" class="pb-seg-legend"></div>' +
      '</div>' +

      '<div class="pb-tabs" role="tablist" aria-label="Submission sections">' +
        TABS.map(function (t, i) {
          return '<button type="button" role="tab" class="pb-tab" data-sc-tab="' + t.id + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + esc(t.label) + '</button>';
        }).join('') +
      '</div>' +

      '<div data-sc-panel="check" class="flex flex-col gap-gutter-lg">' +
      '<section class="pb-card flex flex-col gap-gutter-md" aria-labelledby="sc-check-title">' +
        UI.sectionHeader({
          icon: 'fact_check',
          title: 'Completeness check',
          subtitle: 'Unfinished items come first.'
        }) +
        '<div id="sc-banner"></div>' +
        '<div id="sc-criteria" class="flex flex-col gap-gutter-sm"></div>' +
      '</section>' +
      '</div>' +

      '<div data-sc-panel="details" class="flex flex-col gap-gutter-lg" hidden>' +

      '<section id="sc-details" class="pb-card flex flex-col gap-gutter-md scroll-mt-6">' +
        UI.sectionHeader({
          icon: 'edit_note',
          title: 'Confirm starter text',
          subtitle: 'Starting text counts as incomplete until you edit it or confirm it here.'
        }) +
        '<div class="pb-highlight-panel flex flex-col gap-gutter-sm">' +
          '<span class="font-label text-label-md pb-text">Starter text that is mine</span>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer"><input id="sc-conf-pillars" type="checkbox" class="pb-checkbox"><span class="font-body text-body-sm pb-text">My four pillars, goals and reasons are my own</span></label>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer"><input id="sc-conf-habit" type="checkbox" class="pb-checkbox"><span class="font-body text-body-sm pb-text">My habit to eliminate and replacement habit are my own</span></label>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer"><input id="sc-conf-routine" type="checkbox" class="pb-checkbox"><span class="font-body text-body-sm pb-text">My step-back routine is my own</span></label>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer"><input id="sc-conf-schedule" type="checkbox" class="pb-checkbox"><span class="font-body text-body-sm pb-text">My planned time-block schedule is my own</span></label>' +
        '</div>' +
      '</section>' +

      '<section id="sc-photos" class="pb-card flex flex-col gap-gutter-md scroll-mt-6">' +
        UI.sectionHeader({
          icon: 'photo_camera',
          title: 'Workspace photos',
          subtitle: 'Attach them in Workspace Reset.'
        }) +
        '<div id="sc-photo-widget" class="flex flex-col gap-gutter-md"></div>' +
      '</section>' +
      '</div>' +

      '<div data-sc-panel="video" class="flex flex-col gap-gutter-lg" hidden>' +

      '<section id="sc-video" class="pb-card flex flex-col gap-gutter-md scroll-mt-6">' +
        UI.sectionHeader({
          icon: 'videocam',
          title: 'Final reflection video',
          subtitle: 'Plan the video, then name the file.',
          rightHtml: UI.badge('5-7 min target', 'accent')
        }) +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-start">' +
          '<div class="flex flex-col gap-gutter-sm">' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Video title</span>' +
              '<input id="sc-video-title" type="text" class="pb-input">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">My video file name</span>' +
              '<input id="sc-video-name" type="text" placeholder="e.g., Name_Personal-Playbook_Reflection-Video.mp4" class="pb-input font-mono">' +
            '</label>' +
            '<div class="flex items-center gap-gutter-sm">' +
              '<button type="button" id="sc-video-copy" class="pb-btn-secondary pb-btn-sm">' +
                '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">content_copy</span><span>Copy name</span>' +
              '</button>' +
            '</div>' +
            '<p id="sc-video-warn" class="font-body text-body-sm pb-text-warning"></p>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Talking points and script notes</span>' +
              '<textarea id="sc-video-notes" rows="5" placeholder="Key points to mention..." class="pb-textarea"></textarea>' +
            '</label>' +
            '<label class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
              '<input id="sc-video-recorded" type="checkbox" class="pb-checkbox">' +
              '<span class="font-body text-body-sm pb-text">I recorded the 5 to 7 minute video</span>' +
            '</label>' +
          '</div>' +
          '<div class="flex flex-col gap-gutter-sm">' +
            '<div class="pb-subcard flex flex-col gap-gutter-sm">' +
              '<span class="font-label text-label-md pb-text">Naming instructions</span>' +
              '<ul class="font-body text-body-sm pb-text-muted list-disc pl-5 space-y-1">' +
                '<li>Letters, numbers, hyphens, underscores. No spaces.</li>' +
                '<li>Include your name.</li>' +
                '<li>Follow the course format if it differs.</li>' +
              '</ul>' +
              '<span class="font-label text-label-sm pb-text-muted">Suggested pattern</span>' +
              '<code id="sc-video-suggest" class="font-mono text-mono-md pb-text break-all"></code>' +
              '<button type="button" id="sc-video-use" class="pb-btn-secondary pb-btn-sm self-start">Use this name</button>' +
            '</div>' +
            '<div class="pb-subcard flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Suggested 6-minute outline</span>' +
              '<ul class="font-body text-body-sm pb-text-muted list-disc pl-5 space-y-1">' +
                '<li>0:00 to 1:00: your 4 daily pillars and baseline</li>' +
                '<li>1:00 to 2:30: 7-day consistency, wins and habit reduction</li>' +
                '<li>2:30 to 4:00: time-blocking comparison and pressure plan practice</li>' +
                '<li>4:00 to 5:30: teammate insight (with permission) and workspace reset</li>' +
                '<li>5:30 to 6:30: key takeaways and ongoing commitments</li>' +
              '</ul>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '</div>' +

      '<div data-sc-panel="export" class="flex flex-col gap-gutter-lg" hidden>' +
      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'download',
          title: 'Download files',
          subtitle: 'The first download needs an internet connection.'
        }) +
        '<div id="sc-draft-note"></div>' +
        '<div class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">' +
          '<div class="flex flex-col gap-gutter-sm">' +
            '<span class="font-label text-label-md pb-text">Complete written report</span>' +
            '<button type="button" id="sc-dl-full" class="pb-btn-primary w-full" data-dl="full">' +
              '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">picture_as_pdf</span>' +
              '<span>Download complete report (PDF)</span>' +
            '</button>' +
            '<button type="button" id="sc-dl-zip" class="pb-btn-secondary w-full">' +
              '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">folder_zip</span>' +
              '<span>Download everything as one ZIP</span>' +
            '</button>' +
            '<p class="font-body text-body-sm pb-text-muted">ZIP: report, section PDFs and photos.</p>' +
          '</div>' +
          '<div class="flex flex-col gap-gutter-sm">' +
            '<span class="font-label text-label-md pb-text">Individual sections</span>' +
            sectionButtons +
          '</div>' +
        '</div>' +
        '<p id="sc-dl-status" class="font-body text-body-sm pb-text-muted" role="status" aria-live="polite"></p>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'visibility',
          title: 'Preview',
          subtitle: 'The text that goes into the PDF.',
          rightHtml: '<select id="sc-preview-select" aria-label="Preview section" class="pb-select pb-input-compact w-auto">' + previewOptions + '</select>'
        }) +
        '<div id="sc-preview" class="pb-report"></div>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'verified',
          title: 'Ready to submit',
          subtitle: 'Available when all 21 criteria are complete.'
        }) +
        '<label id="sc-ready-row" class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
          '<input id="sc-ready" type="checkbox" class="pb-checkbox">' +
          '<span class="font-body text-body-sm pb-text">I reviewed the report. My files are ready.</span>' +
        '</label>' +
        '<p id="sc-ready-note" class="font-body text-body-sm pb-text-muted"></p>' +
      '</section>' +
      '</div>'
    );
  }

  function mount(root, state) {
    var fs = state.finalSubmission;
    if (!fs.reportDetails) fs.reportDetails = {};
    var rd = fs.reportDetails;
    if (!rd.confirmedStarter) rd.confirmedStarter = { pillars: false, habit: false, routine: false, schedule: false };

    var els = {
      badge: root.querySelector('#sc-badge'),
      bar: root.querySelector('#sc-bar'),
      summary: root.querySelector('#sc-summary'),
      banner: root.querySelector('#sc-banner'),
      criteria: root.querySelector('#sc-criteria'),
      draftNote: root.querySelector('#sc-draft-note'),
      dlStatus: root.querySelector('#sc-dl-status'),
      zipBtn: root.querySelector('#sc-dl-zip'),
      previewSelect: root.querySelector('#sc-preview-select'),
      preview: root.querySelector('#sc-preview'),
      videoSuggest: root.querySelector('#sc-video-suggest'),
      videoUse: root.querySelector('#sc-video-use'),
      videoTitle: root.querySelector('#sc-video-title'),
      videoNotes: root.querySelector('#sc-video-notes'),
      videoRecorded: root.querySelector('#sc-video-recorded'),
      videoName: root.querySelector('#sc-video-name'),
      videoCopy: root.querySelector('#sc-video-copy'),
      videoWarn: root.querySelector('#sc-video-warn'),
      ready: root.querySelector('#sc-ready'),
      readyNote: root.querySelector('#sc-ready-note')
    };

    var busy = false;
    var lastResult = null;

    // ---- fill the form from saved details ----
    els.videoName.value = rd.videoFileName || fs.videoLinkOrFile || '';
    els.videoTitle.value = fs.videoTitle || '';
    els.videoNotes.value = fs.outlineNotes || '';
    if (!fs.manualChecks) fs.manualChecks = {};
    els.videoRecorded.checked = Boolean(fs.manualChecks.videoRecorded);
    var confirmEls = {
      pillars: root.querySelector('#sc-conf-pillars'),
      habit: root.querySelector('#sc-conf-habit'),
      routine: root.querySelector('#sc-conf-routine'),
      schedule: root.querySelector('#sc-conf-schedule')
    };
    Object.keys(confirmEls).forEach(function (k) {
      confirmEls[k].checked = Boolean(rd.confirmedStarter[k]);
      confirmEls[k].addEventListener('change', function () {
        rd.confirmedStarter[k] = confirmEls[k].checked;
        save();
        refresh();
      });
    });

    function save() { Store.saveState(state); }

    // ---- completeness list ----
    var critOpen = {}; // open state per criterion
    var groupOpen = {}; // remembered open/closed state per group, so re-renders do not reset it
    function renderCriteria(result) {
      var html = Sub.SECTIONS.map(function (sec) {
        var info = result.bySection[sec.id];
        var rank = { missing: 0, partial: 1, complete: 2 };
        var items = result.items.filter(function (it) { return it.section === sec.id; })
          .sort(function (a, b) { return rank[a.status] - rank[b.status] || a.number - b.number; });
        if (!(sec.id in groupOpen)) groupOpen[sec.id] = info.complete < info.total;
        return (
          '<details class="pb-group" data-group="' + esc(sec.id) + '"' + (groupOpen[sec.id] ? ' open' : '') + '>' +
            '<summary class="pb-group-summary">' +
              '<span class="flex items-center gap-gutter-sm min-w-0">' +
                '<span class="material-symbols-outlined text-[18px] pb-text-primary" aria-hidden="true">' + esc(sec.icon) + '</span>' +
                '<h3 class="font-title text-title-sm pb-text">' + esc(sec.title) + '</h3>' +
              '</span>' +
              '<span class="flex items-center gap-gutter-sm">' +
                UI.badge(info.complete + ' / ' + info.total, info.complete === info.total ? 'success' : 'neutral') +
                '<span class="material-symbols-outlined text-[18px] pb-text-muted pb-group-chev" aria-hidden="true">expand_more</span>' +
              '</span>' +
            '</summary>' +
            '<ul class="flex flex-col gap-gutter-sm pb-group-body">' +
              items.map(function (it) {
                var b = STATUS_BADGE[it.status];
                var local = LOCAL_TARGET[it.id];
                var link = '';
                if (it.status !== 'complete') {
                  if (it.href !== '#/submission-center') link += '<a href="' + esc(it.href) + '" class="pb-link shrink-0">Open</a>';
                  if (local) link += '<button type="button" class="pb-link shrink-0" data-scroll="' + local + '">Fix here</button>';
                }
                var details = it.missing.map(function (m) {
                  return '<li class="font-body text-body-sm pb-text-muted">' + esc(m) + '</li>';
                }).join('') + it.notices.map(function (n) {
                  return '<li class="font-body text-body-sm pb-text-warning">Check: ' + esc(n) + '</li>';
                }).join('');
                var head =
                  '<div class="flex items-start justify-between gap-gutter-sm">' +
                    '<div class="flex items-start gap-gutter-sm min-w-0">' +
                      '<span class="font-label text-label-md pb-text-muted tabular-nums w-6 shrink-0 pt-px">' + it.number + '.</span>' +
                      '<span class="font-body text-body-md pb-text">' + esc(it.label) + '</span>' +
                    '</div>' +
                    '<div class="flex items-center gap-gutter-sm shrink-0">' + UI.badge(b.text, b.variant) + link +
                      (details ? '<span class="material-symbols-outlined text-[18px] pb-text-muted pb-group-chev" aria-hidden="true">expand_more</span>' : '') +
                    '</div>' +
                  '</div>';
                if (!details) return '<li class="pb-row-card">' + head + '</li>';
                // What is missing sits behind the row, so the list stays short. Open state is remembered.
                return (
                  '<li class="pb-row-card pb-crit-li">' +
                    '<details class="pb-crit" data-crit="' + esc(it.id) + '"' + (critOpen[it.id] ? ' open' : '') + '>' +
                      '<summary class="pb-crit-summary">' + head + '</summary>' +
                      '<ul class="pl-8 list-disc ml-4 flex flex-col gap-gutter-xs pb-crit-body">' + details + '</ul>' +
                    '</details>' +
                  '</li>'
                );
              }).join('') +
            '</ul>' +
          '</details>'
        );
      }).join('');
      els.criteria.innerHTML = html;
    }

    function renderBanner(result) {
      if (result.ready) {
        els.banner.innerHTML = '<div class="pb-highlight-panel pb-banner-done flex items-center gap-gutter-sm">' +
          '<span class="material-symbols-outlined text-[18px] pb-text-success" aria-hidden="true">celebration</span>' +
          '<span class="font-body text-body-sm pb-text">All 21 complete. Review, then download.</span></div>';
      } else {
        var open = result.total - result.complete;
        els.banner.innerHTML = '<div class="pb-highlight-panel flex items-center gap-gutter-sm">' +
          '<span class="material-symbols-outlined text-[18px] pb-text-warning" aria-hidden="true">warning</span>' +
          '<span class="font-body text-body-sm pb-text">' + open + ' still need information. Downloads are marked as drafts.</span></div>';
      }
    }

    // ---- photos (attached in Workspace Reset; download-only here) ----
    var photoUi = Sub.photoWidget.mount(root.querySelector('#sc-photo-widget'), { mode: 'download' });

    // ---- preview ----
    function photoSrc(kind) {
      var p = Sub.photos.get(kind);
      return p ? p.dataUrl : '';
    }

    function renderPreview(result) {
      var model = Sub.report.buildModel(state, Sub.photos.getMeta());
      var key = els.previewSelect.value || 'full';
      var blocks = Sub.report.sectionBlocks(model, key, result);
      els.preview.innerHTML = Sub.report.previewHtml(blocks, photoSrc);
    }

    // ---- video naming ----
    function suggestVideoName() {
      var stem = Sub.pdf.safeStem(rd.studentName) || 'YourName';
      return stem + '_Personal-Playbook_Reflection-Video.mp4';
    }

    function renderVideo() {
      els.videoSuggest.textContent = suggestVideoName();
      var v = (els.videoName.value || '').trim();
      var warn = '';
      if (v && /\s/.test(v)) warn = 'This name has spaces. Replace them with hyphens or underscores.';
      else if (v && !/\.(mp4|mov|webm|mkv)$/i.test(v)) warn = 'Add the file extension, for example .mp4.';
      els.videoWarn.textContent = warn;
    }

    // ---- ready checkbox ----
    function renderReady(result) {
      var effective = Boolean(rd.markedReady) && result.ready;
      els.ready.checked = effective;
      els.ready.disabled = !result.ready;
      els.readyNote.textContent = result.ready
        ? (effective ? 'Marked ready. If you change anything that makes a criterion incomplete, this will clear automatically.' : 'All criteria are complete. Tick the box when you have reviewed everything.')
        : (result.total - result.complete) + ' criteria are not complete yet, so this box is locked.';
      if (rd.markedReady && !result.ready) {
        rd.markedReady = false;
        fs.manualChecks.submissionPackaged = false;
        save();
      }
    }

    // ---- draft note above downloads ----
    function renderDraftNote(result) {
      els.draftNote.innerHTML = result.ready ? '' :
        '<div class="pb-highlight-panel"><span class="font-body text-body-sm pb-text-warning">Draft: ' + (result.total - result.complete) +
        ' criteria are incomplete. The PDF will say so on its cover and list what is missing. Blank items stay blank.</span></div>';
    }

    function refresh(skipPreview) {
      var photos = Sub.photos.getMeta();
      var result = Sub.evaluate(state, photos);
      lastResult = result;
      var setW = function (id, v) { var n = root.querySelector(id); if (n) n.textContent = v; };
      setW('#sc-w-done', result.complete + ' / ' + result.total);
      setW('#sc-w-partial', String(result.partial));
      setW('#sc-w-missing', String(result.missing));
      setW('#sc-w-state', result.ready ? 'Ready' : 'Draft');
      els.bar.style.width = result.pct + '%';
      var segEl = root.querySelector('#sc-seg');
      var legEl = root.querySelector('#sc-seg-legend');
      if (segEl && legEl) {
        segEl.innerHTML = Sub.SECTIONS.map(function (sec) {
          var inf = result.bySection[sec.id];
          var w = inf.total ? Math.round(inf.complete / inf.total * 100) : 0;
          return '<span class="pb-seg-part" style="flex:' + inf.total + ' 1 0" title="' + esc(sec.title) + ': ' + inf.complete + ' / ' + inf.total + '"><i style="width:' + w + '%"></i></span>';
        }).join('');
        legEl.innerHTML = Sub.SECTIONS.map(function (sec) {
          var inf = result.bySection[sec.id];
          return '<span>' + esc(sec.title) + ' <b>' + inf.complete + '/' + inf.total + '</b></span>';
        }).join('');
      }
      els.summary.textContent = result.pct + '% complete';
      var nextEl = root.querySelector('#sc-next');
      if (nextEl) {
        var firstOpen = result.items.filter(function (it) { return it.status !== 'complete'; })[0];
        if (firstOpen && firstOpen.href !== '#/submission-center') {
          nextEl.textContent = 'Next: ' + firstOpen.label;
          nextEl.setAttribute('href', LOCAL_TARGET[firstOpen.id] ? '#/submission-center' : firstOpen.href);
          if (LOCAL_TARGET[firstOpen.id]) nextEl.setAttribute('data-scroll', LOCAL_TARGET[firstOpen.id]);
          else nextEl.removeAttribute('data-scroll');
          nextEl.classList.remove('hidden');
        } else {
          nextEl.classList.add('hidden');
        }
      }
      renderBanner(result);
      renderCriteria(result);
      renderDraftNote(result);
      renderReady(result);
      if (!skipPreview) renderPreview(result);
      renderVideo();
    }

    var previewTimer = null;
    function refreshSoon() {
      // Update the checklist immediately and the heavy preview shortly after typing stops.
      refresh(true);
      if (previewTimer) clearTimeout(previewTimer);
      previewTimer = setTimeout(function () { if (lastResult) renderPreview(lastResult); }, 350);
      timers.push(previewTimer);
    }

    // ---- inputs ----
    els.videoName.addEventListener('input', function () {
      rd.videoFileName = els.videoName.value;
      save();
      refreshSoon();
    });

    els.ready.addEventListener('change', function () {
      if (!lastResult || !lastResult.ready) { els.ready.checked = false; return; }
      rd.markedReady = els.ready.checked;
      fs.manualChecks.submissionPackaged = els.ready.checked;
      if (rd.markedReady) Store.addActivity(state, 'Marked submission ready', 'submission');
      save();
      refresh(true);
    });

    els.videoTitle.addEventListener('input', function () { fs.videoTitle = els.videoTitle.value; save(); });
    els.videoNotes.addEventListener('input', function () { fs.outlineNotes = els.videoNotes.value; save(); });
    els.videoRecorded.addEventListener('change', function () {
      fs.manualChecks.videoRecorded = els.videoRecorded.checked;
      if (els.videoRecorded.checked) Store.addActivity(state, 'Marked final reflection video recorded', 'submission');
      save();
    });

    els.previewSelect.addEventListener('change', function () { if (lastResult) renderPreview(lastResult); });

    els.videoUse.addEventListener('click', function () {
      els.videoName.value = suggestVideoName();
      rd.videoFileName = els.videoName.value;
      save();
      renderVideo();
    });

    els.videoCopy.addEventListener('click', function () {
      var text = els.videoName.value.trim();
      if (!text) { UI.showToast('Enter a video file name first.'); return; }
      function fallback() {
        els.videoName.focus();
        els.videoName.select();
        UI.showToast('Press Ctrl+C (or Cmd+C) to copy the selected name.');
      }
      try {
        navigator.clipboard.writeText(text).then(function () { UI.showToast('File name copied.'); }, fallback);
      } catch (e) { fallback(); }
    });

    // ---- clicks (delegated) ----
    var TAB_HASH = { check: 'submission-checklist', details: 'submission-details', video: 'submission-video', export: 'submission-export' };
    function showTab(id) {
      lastTab = id;
      try {
        window.history.replaceState(null, '', '#/' + TAB_HASH[id]);
        window.dispatchEvent(new Event('playbook:tab'));
      } catch (e) { /* ignore */ }
      Array.prototype.forEach.call(root.querySelectorAll('[data-sc-panel]'), function (p) {
        p.hidden = p.getAttribute('data-sc-panel') !== id;
      });
      Array.prototype.forEach.call(root.querySelectorAll('[data-sc-tab]'), function (b) {
        b.setAttribute('aria-selected', String(b.getAttribute('data-sc-tab') === id));
      });
    }
    showTab(lastTab);
    root.__scShowTab = showTab;

    root.addEventListener('toggle', function (e) {
      var d = e.target;
      if (d && d.matches && d.matches('details[data-group]')) groupOpen[d.getAttribute('data-group')] = d.open;
      else if (d && d.matches && d.matches('details[data-crit]')) critOpen[d.getAttribute('data-crit')] = d.open;
    }, true);

    root.addEventListener('click', function (e) {
      var tabBtn = e.target.closest('[data-sc-tab]');
      if (tabBtn) { showTab(tabBtn.getAttribute('data-sc-tab')); return; }

      var scrollBtn = e.target.closest('[data-scroll]');
      if (scrollBtn) {
        var targetId = scrollBtn.getAttribute('data-scroll');
        if (targetTab[targetId]) showTab(targetTab[targetId]);
        var target = root.querySelector('#' + targetId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          var firstInput = target.querySelector('input, textarea');
          if (firstInput) setTimeout(function () { try { firstInput.focus({ preventScroll: true }); } catch (err) {} }, 350);
        }
        return;
      }

      var dl = e.target.closest('[data-dl]');
      if (dl) { runDownload(dl.getAttribute('data-dl')); return; }

      if (e.target.closest('#sc-dl-zip')) { runZip(); }
    });

    // ---- downloads ----
    function setBusy(on, message) {
      busy = on;
      root.querySelectorAll('[data-dl], #sc-dl-zip').forEach(function (b) { b.disabled = on; });
      els.dlStatus.textContent = message || '';
    }

    function runDownload(key) {
      if (busy) return;
      setBusy(true, 'Preparing PDF...');
      Sub.pdf.savePdf(Store.loadState(), key).then(function (r) {
        setBusy(false, 'Downloaded ' + r.filename + '.');
      }, function (err) {
        setBusy(false, '');
        UI.showToast(err && err.message ? err.message : 'The PDF could not be created.');
      });
    }

    function runZip() {
      if (busy) return;
      setBusy(true, 'Building ZIP package. This can take a few seconds...');
      Sub.pdf.savePackage(Store.loadState()).then(function (r) {
        setBusy(false, 'Downloaded ' + r.filename + '.');
      }, function (err) {
        setBusy(false, '');
        UI.showToast(err && err.message ? err.message : 'The ZIP could not be created.');
      });
    }

    refresh();
  }

  function unmount() {
    lastTab = 'check';
    timers.forEach(function (t) { clearTimeout(t); });
    timers = [];
  }

  var definition = {
    title: 'Submission',
    nav: 'submission-center',
    render: render,
    mount: mount,
    unmount: unmount
  };
  Router.register('submission-center', definition);

  // Sub-routes used by the sidebar. Each opens the matching tab. The old "Final Submission"
  // link opens the video tab.
  [['final-submission', 'video'], ['submission-checklist', 'check'], ['submission-details', 'details'],
   ['submission-video', 'video'], ['submission-export', 'export']].forEach(function (pair) {
    Router.register(pair[0], {
      title: definition.title,
      nav: definition.nav,
      render: render,
      mount: function (root, state) {
        lastTab = pair[1];
        mount(root, state);
      },
      unmount: unmount
    });
  });
})();
