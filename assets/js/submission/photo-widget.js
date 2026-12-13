/**
 * Before/After workspace photo cards, shared by Workspace Reset (attach, replace,
 * remove, download) and Submission (download only). One implementation, so the
 * two pages can never disagree about what is attached.
 */
(function (global) {
  'use strict';

  var NS = (global.PlaybookSubmission = global.PlaybookSubmission || {});

  function esc(v) { return global.PlaybookUI.escapeHtml(v); }

  function cardHtml(kind, mode) {
    var UI = global.PlaybookUI;
    var label = NS.photos.LABELS[kind];
    var p = NS.photos.get(kind);
    var preview;

    if (p) {
      preview =
        '<img src="' + esc(p.dataUrl) + '" alt="' + esc(label) + ' workspace photo" class="w-full rounded-sm" style="max-height:220px;object-fit:cover;border:1px solid var(--pb-outline-variant)">' +
        '<div class="flex flex-col"><span class="font-body text-body-sm pb-text break-all">' + esc(p.name) + '</span>' +
        '<span class="font-label text-label-sm pb-text-muted tabular-nums">' + p.width + ' x ' + p.height + ' px, ' + Math.max(1, Math.round(p.bytes / 1024)) + ' KB</span></div>';
    } else {
      preview =
        '<div class="flex flex-col items-center justify-center gap-gutter-xs text-center py-gutter-lg" style="border:1px dashed var(--pb-outline);border-radius:var(--pb-radius-sm)">' +
          '<span class="material-symbols-outlined text-[28px] pb-text-muted" aria-hidden="true">add_a_photo</span>' +
          '<span class="font-body text-body-sm pb-text-muted">No ' + esc(label.toLowerCase()) + ' photo attached</span>' +
          (mode === 'download' ? '<a href="#/workspace-reset" class="pb-link">Attach it in Workspace Reset</a>' : '') +
        '</div>';
    }

    var actions = '';
    if (mode === 'manage') {
      actions =
        '<label class="pb-btn-secondary pb-btn-sm cursor-pointer">' +
          '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">upload</span>' +
          '<span>' + (p ? 'Replace' : 'Choose photo') + '</span>' +
          '<input data-pw-input="' + kind + '" type="file" accept="image/*" class="sr-only">' +
        '</label>';
    }
    if (p) {
      actions +=
        '<button type="button" class="pb-btn-secondary pb-btn-sm" data-pw-dl="' + kind + '">' +
          '<span class="material-symbols-outlined text-[16px]" aria-hidden="true">download</span><span>Download</span></button>';
      if (mode === 'manage') {
        actions += '<button type="button" class="pb-btn-secondary pb-btn-sm" data-pw-rm="' + kind + '">Remove</button>';
      }
    }

    return (
      '<div class="flex items-center justify-between gap-gutter-sm">' +
        '<h3 class="font-title text-title-sm pb-text">' + esc(label) + ' reset</h3>' +
        UI.badge(p ? 'Attached' : 'Missing', p ? 'success' : 'error') +
      '</div>' +
      preview +
      (actions ? '<div class="flex flex-wrap items-center gap-gutter-sm">' + actions + '</div>' : '')
    );
  }

  /**
   * @param {HTMLElement} container
   * @param {{mode?: 'manage'|'download', onChange?: function}} opts
   */
  function mount(container, opts) {
    opts = opts || {};
    var mode = opts.mode === 'download' ? 'download' : 'manage';

    container.innerHTML =
      '<div data-pw-warn></div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">' +
        '<div data-pw-slot="before" class="pb-subcard flex flex-col gap-gutter-sm"></div>' +
        '<div data-pw-slot="after" class="pb-subcard flex flex-col gap-gutter-sm"></div>' +
      '</div>';

    function draw() {
      NS.photos.KINDS.forEach(function (k) {
        container.querySelector('[data-pw-slot="' + k + '"]').innerHTML = cardHtml(k, mode);
      });
      container.querySelector('[data-pw-warn]').innerHTML = NS.photos.isStorageWorking() ? '' :
        '<div class="pb-highlight-panel"><span class="font-body text-body-sm pb-text-warning">Browser storage is full or blocked, so photos last only until you close this tab. Download them and export your PDF before leaving.</span></div>';
    }

    function changed() {
      draw();
      if (typeof opts.onChange === 'function') opts.onChange();
    }

    container.addEventListener('click', function (e) {
      var dl = e.target.closest('[data-pw-dl]');
      if (dl) { NS.photos.download(dl.getAttribute('data-pw-dl')); return; }
      var rm = e.target.closest('[data-pw-rm]');
      if (rm) {
        NS.photos.remove(rm.getAttribute('data-pw-rm'));
        changed();
      }
    });

    container.addEventListener('change', function (e) {
      var input = e.target.closest('[data-pw-input]');
      if (!input) return;
      var kind = input.getAttribute('data-pw-input');
      var file = input.files && input.files[0];
      if (!file) return;
      NS.photos.set(kind, file).then(function () {
        global.PlaybookUI.showToast(NS.photos.LABELS[kind] + ' photo attached.');
      }, function (err) {
        global.PlaybookUI.showToast(err && err.message ? err.message : 'The photo could not be attached.');
      }).then(function () {
        input.value = '';
        changed();
      });
    });

    draw();
    return { refresh: draw };
  }

  NS.photoWidget = { mount: mount };
})(window);
