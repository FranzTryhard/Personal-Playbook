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
  var LOCAL_TARGET = { c01: 'sc-details', c02: 'sc-details', c03: 'sc-details', c08: 'sc-details', c09: 'sc-details', c11: 'sc-details', c13: 'sc-details', c18: 'sc-details', c20: 'sc-details', c21: 'sc-photos' };

  function esc(v) { return UI.escapeHtml(v); }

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
        eyebrow: 'Submission · Day 8',
        title: 'Submission',
        subtitle: 'Check all 21 criteria, fill in what is missing, preview the report, and download the files you will upload. Nothing here is filled in for you.',
        actionsHtml: UI.badge('0 / 21 complete', 'accent', 'sc-badge')
      }) +

      '<section class="pb-card flex flex-col gap-gutter-md" aria-labelledby="sc-check-title">' +
        UI.sectionHeader({
          icon: 'fact_check',
          title: 'Completeness check',
          subtitle: 'Updates as you log your week. Open an item to fix it.'
        }) +
        '<div class="flex flex-col gap-gutter-sm">' +
          '<div class="pb-progress-track"><div id="sc-bar" class="pb-progress-fill" style="width: 0%;"></div></div>' +
          '<p id="sc-summary" class="font-body text-body-sm pb-text-muted tabular-nums"></p>' +
        '</div>' +
        '<div id="sc-banner"></div>' +
        '<div id="sc-criteria" class="flex flex-col gap-gutter-lg"></div>' +
      '</section>' +

      '<section id="sc-details" class="pb-card flex flex-col gap-gutter-md scroll-mt-6">' +
        UI.sectionHeader({
          icon: 'edit_note',
          title: 'Report details',
          subtitle: 'The report needs these few details that are not logged elsewhere. Leave a field empty if you do not have it yet.'
        }) +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Your name (shown on the report)</span>' +
            '<input id="sc-name" type="text" autocomplete="name" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Reading: book title</span>' +
            '<input id="sc-book" type="text" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Reading: chapters read this week</span>' +
            '<input id="sc-chapters" type="text" inputmode="numeric" placeholder="e.g., 4" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Workspace reset: time spent (minutes)</span>' +
            '<input id="sc-duration" type="number" min="1" step="1" inputmode="numeric" placeholder="e.g., 25" class="pb-input">' +
          '</label>' +
        '</div>' +
        '<label class="flex flex-col gap-gutter-xs">' +
          '<span class="font-label text-label-md pb-text">Workspace reset: weekly reminder</span>' +
          '<textarea id="sc-reminder" rows="3" placeholder="What will you do each week to keep the workspace reset, and when?" class="pb-textarea"></textarea>' +
        '</label>' +
        '<div class="pb-highlight-panel flex flex-col gap-gutter-sm">' +
          '<span class="font-label text-label-md pb-text">Privacy for Team Insight</span>' +
          '<p class="font-body text-body-sm pb-text-muted">By default the report leaves out your teammate\'s name, role and the conversation topic. Turn these on only if they agreed to it.</p>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="sc-inc-identity" type="checkbox" class="pb-checkbox">' +
            '<span class="font-body text-body-sm pb-text">Include my teammate\'s name and role</span>' +
          '</label>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="sc-inc-topic" type="checkbox" class="pb-checkbox">' +
            '<span class="font-body text-body-sm pb-text">Include the conversation topic</span>' +
          '</label>' +
        '</div>' +
        '<div class="pb-highlight-panel flex flex-col gap-gutter-sm">' +
          '<span class="font-label text-label-md pb-text">Starter content I have reviewed</span>' +
          '<p class="font-body text-body-sm pb-text-muted">Some parts of the app came with starting text. Until you edit them, they count as incomplete. If the starting text really is yours, tick it here to confirm.</p>' +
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
          subtitle: 'Attach your Before and After photos so they appear in the PDF. They are stored only in this browser.'
        }) +
        '<div id="sc-photo-warning"></div>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">' +
          '<div id="sc-photo-before" class="pb-subcard flex flex-col gap-gutter-sm"></div>' +
          '<div id="sc-photo-after" class="pb-subcard flex flex-col gap-gutter-sm"></div>' +
        '</div>' +
      '</section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'download',
          title: 'Download files',
          subtitle: 'PDFs open in any viewer. The first download loads the PDF tools, so you need an internet connection.'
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
            '<p class="font-body text-body-sm pb-text-muted">The ZIP holds the complete report, the four section PDFs, and your workspace photos.</p>' +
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
          subtitle: 'This is the text that goes into the PDF.',
          rightHtml: '<select id="sc-preview-select" aria-label="Preview section" class="pb-select pb-input-compact w-auto">' + previewOptions + '</select>'
        }) +
        '<div id="sc-preview" class="pb-report"></div>' +
      '</section>' +

      '<section id="sc-video" class="pb-card flex flex-col gap-gutter-md scroll-mt-6">' +
        UI.sectionHeader({
          icon: 'videocam',
          title: 'Final reflection video',
          subtitle: 'Plan the 5 to 7 minute video, then name the file before you upload it.',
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
              '<textarea id="sc-video-notes" rows="5" placeholder="Draft key talking points or numbers to mention on camera..." class="pb-textarea"></textarea>' +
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
                '<li>Use letters, numbers, hyphens and underscores only. No spaces.</li>' +
                '<li>Include your name, so the file can be matched to you.</li>' +
                '<li>Use the format the course submission page asks for. The pattern here is only a suggestion.</li>' +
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

      '<section class="pb-card flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'verified',
          title: 'Ready to submit',
          subtitle: 'You can only mark the submission ready when all 21 criteria are complete.'
        }) +
        '<label id="sc-ready-row" class="pb-row-card flex items-center gap-gutter-sm cursor-pointer">' +
          '<input id="sc-ready" type="checkbox" class="pb-checkbox">' +
          '<span class="font-body text-body-sm pb-text">I have reviewed the report and my files are ready to upload.</span>' +
        '</label>' +
        '<p id="sc-ready-note" class="font-body text-body-sm pb-text-muted"></p>' +
      '</section>'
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
      name: root.querySelector('#sc-name'),
      book: root.querySelector('#sc-book'),
      chapters: root.querySelector('#sc-chapters'),
      duration: root.querySelector('#sc-duration'),
      reminder: root.querySelector('#sc-reminder'),
      incIdentity: root.querySelector('#sc-inc-identity'),
      incTopic: root.querySelector('#sc-inc-topic'),
      photoWarn: root.querySelector('#sc-photo-warning'),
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
    els.name.value = rd.studentName || '';
    els.book.value = rd.bookTitle || '';
    els.chapters.value = rd.chaptersRead || '';
    els.duration.value = rd.resetDurationMinutes || '';
    els.reminder.value = rd.weeklyReminder || '';
    els.incIdentity.checked = Boolean(rd.includeTeammateIdentity);
    els.incTopic.checked = Boolean(rd.includeConversationTopic);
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
    function renderCriteria(result) {
      var html = Sub.SECTIONS.map(function (sec) {
        var info = result.bySection[sec.id];
        var items = result.items.filter(function (it) { return it.section === sec.id; });
        return (
          '<div class="flex flex-col gap-gutter-sm">' +
            '<div class="flex items-center justify-between gap-gutter-sm">' +
              '<div class="flex items-center gap-gutter-sm min-w-0">' +
                '<span class="material-symbols-outlined text-[18px] pb-text-primary" aria-hidden="true">' + esc(sec.icon) + '</span>' +
                '<h3 class="font-title text-title-sm pb-text">' + esc(sec.title) + '</h3>' +
              '</div>' +
              '<span class="font-label text-label-md pb-text-muted tabular-nums">' + info.complete + ' / ' + info.total + '</span>' +
            '</div>' +
            '<ul class="flex flex-col gap-gutter-sm">' +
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
                return (
                  '<li class="pb-row-card flex flex-col gap-gutter-xs">' +
                    '<div class="flex items-start justify-between gap-gutter-sm">' +
                      '<div class="flex items-start gap-gutter-sm min-w-0">' +
                        '<span class="font-label text-label-md pb-text-muted tabular-nums w-6 shrink-0 pt-px">' + it.number + '.</span>' +
                        '<span class="font-body text-body-md pb-text">' + esc(it.label) + '</span>' +
                      '</div>' +
                      '<div class="flex items-center gap-gutter-sm shrink-0">' + UI.badge(b.text, b.variant) + link + '</div>' +
                    '</div>' +
                    (details ? '<ul class="pl-8 list-disc ml-4 flex flex-col gap-gutter-xs">' + details + '</ul>' : '') +
                  '</li>'
                );
              }).join('') +
            '</ul>' +
          '</div>'
        );
      }).join('');
      els.criteria.innerHTML = html;
    }

    function renderBanner(result) {
      if (result.ready) {
        els.banner.innerHTML = '<div class="pb-highlight-panel flex items-center gap-gutter-sm">' +
          '<span class="material-symbols-outlined text-[18px] pb-text-success" aria-hidden="true">check_circle</span>' +
          '<span class="font-body text-body-sm pb-text">All 21 criteria are complete. Review the preview, then download your files.</span></div>';
      } else {
        var open = result.total - result.complete;
        els.banner.innerHTML = '<div class="pb-highlight-panel flex items-center gap-gutter-sm">' +
          '<span class="material-symbols-outlined text-[18px] pb-text-warning" aria-hidden="true">warning</span>' +
          '<span class="font-body text-body-sm pb-text">' + open + ' criteria still need information. Downloads work now but are marked as drafts until everything is complete.</span></div>';
      }
    }

    // ---- photos ----
    function photoCard(kind) {
      var label = Sub.photos.LABELS[kind];
      var p = Sub.photos.get(kind);
      var inputId = 'sc-file-' + kind;
      var preview = p
        ? '<img src="' + esc(p.dataUrl) + '" alt="' + esc(label) + ' workspace photo" class="w-full rounded-sm" style="max-height:220px;object-fit:cover;border:1px solid var(--pb-outline-variant)">' +
          '<div class="flex flex-col"><span class="font-body text-body-sm pb-text break-all">' + esc(p.name) + '</span>' +
          '<span class="font-label text-label-sm pb-text-muted tabular-nums">' + p.width + ' x ' + p.height + ' px, ' + Math.max(1, Math.round(p.bytes / 1024)) + ' KB</span></div>'
        : '<div class="flex flex-col items-center justify-center gap-gutter-xs text-center py-gutter-lg" style="border:1px dashed var(--pb-outline);border-radius:var(--pb-radius-sm)">' +
          '<span class="material-symbols-outlined text-[28px] pb-text-muted" aria-hidden="true">add_a_photo</span>' +
          '<span class="font-body text-body-sm pb-text-muted">No ' + label.toLowerCase() + ' photo attached</span></div>';
      return (
        '<div class="flex items-center justify-between gap-gutter-sm">' +
          '<h3 class="font-title text-title-sm pb-text">' + label + ' reset</h3>' +
          UI.badge(p ? 'Attached' : 'Missing', p ? 'success' : 'error') +
        '</div>' +
        preview +
        '<div class="flex flex-wrap items-center gap-gutter-sm">' +
          '<label class="pb-btn-secondary pb-btn-sm cursor-pointer">' +
            '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">upload</span>' +
            '<span>' + (p ? 'Replace' : 'Choose photo') + '</span>' +
            '<input id="' + inputId + '" data-photo-input="' + kind + '" type="file" accept="image/*" class="sr-only">' +
          '</label>' +
          (p
            ? '<button type="button" class="pb-btn-secondary pb-btn-sm" data-photo-dl="' + kind + '">' +
                '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">download</span><span>Download</span></button>' +
              '<button type="button" class="pb-btn-secondary pb-btn-sm" data-photo-rm="' + kind + '">Remove</button>'
            : '') +
        '</div>'
      );
    }

    function renderPhotos() {
      root.querySelector('#sc-photo-before').innerHTML = photoCard('before');
      root.querySelector('#sc-photo-after').innerHTML = photoCard('after');
      els.photoWarn.innerHTML = Sub.photos.isStorageWorking() ? '' :
        '<div class="pb-highlight-panel"><span class="font-body text-body-sm pb-text-warning">Browser storage is full or blocked, so photos last only until you close this tab. Download them and export your PDF before leaving.</span></div>';
    }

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
      var stem = Sub.pdf.safeStem(els.name.value) || 'YourName';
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
      els.badge.textContent = result.complete + ' / ' + result.total + ' complete';
      els.badge.className = result.ready ? 'pb-badge pb-badge-success tabular-nums' : 'pb-badge pb-badge-accent tabular-nums';
      els.bar.style.width = result.pct + '%';
      els.summary.textContent = result.complete + ' complete, ' + result.partial + ' incomplete, ' + result.missing + ' missing.';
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
    [
      [els.name, 'studentName'],
      [els.book, 'bookTitle'],
      [els.chapters, 'chaptersRead'],
      [els.duration, 'resetDurationMinutes'],
      [els.reminder, 'weeklyReminder'],
      [els.videoName, 'videoFileName']
    ].forEach(function (pair) {
      pair[0].addEventListener('input', function () {
        rd[pair[1]] = pair[0].value;
        save();
        refreshSoon();
      });
    });

    [[els.incIdentity, 'includeTeammateIdentity'], [els.incTopic, 'includeConversationTopic']].forEach(function (pair) {
      pair[0].addEventListener('change', function () {
        rd[pair[1]] = pair[0].checked;
        save();
        refresh();
      });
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
    root.addEventListener('click', function (e) {
      var scrollBtn = e.target.closest('[data-scroll]');
      if (scrollBtn) {
        var target = root.querySelector('#' + scrollBtn.getAttribute('data-scroll'));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          var firstInput = target.querySelector('input, textarea');
          if (firstInput) setTimeout(function () { try { firstInput.focus({ preventScroll: true }); } catch (err) {} }, 350);
        }
        return;
      }

      var dlPhoto = e.target.closest('[data-photo-dl]');
      if (dlPhoto) { Sub.photos.download(dlPhoto.getAttribute('data-photo-dl')); return; }

      var rmPhoto = e.target.closest('[data-photo-rm]');
      if (rmPhoto) {
        Sub.photos.remove(rmPhoto.getAttribute('data-photo-rm'));
        renderPhotos();
        refresh();
        return;
      }

      var dl = e.target.closest('[data-dl]');
      if (dl) { runDownload(dl.getAttribute('data-dl')); return; }

      if (e.target.closest('#sc-dl-zip')) { runZip(); }
    });

    root.addEventListener('change', function (e) {
      var input = e.target.closest('[data-photo-input]');
      if (!input) return;
      var kind = input.getAttribute('data-photo-input');
      var file = input.files && input.files[0];
      if (!file) return;
      Sub.photos.set(kind, file).then(function () {
        UI.showToast(Sub.photos.LABELS[kind] + ' photo attached.');
      }, function (err) {
        UI.showToast(err && err.message ? err.message : 'The photo could not be attached.');
      }).then(function () {
        input.value = '';
        renderPhotos();
        refresh();
      });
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

    renderPhotos();
    refresh();
  }

  function unmount() {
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

  // Old "Final Submission" links land here and jump to the video card.
  Router.register('final-submission', {
    title: definition.title,
    nav: definition.nav,
    render: render,
    mount: function (root, state) {
      mount(root, state);
      var card = root.querySelector('#sc-video');
      if (card && card.scrollIntoView) setTimeout(function () { card.scrollIntoView({ block: 'start' }); }, 50);
    },
    unmount: unmount
  });
})();
