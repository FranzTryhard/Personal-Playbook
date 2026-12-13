/**
 * My Pillars Management View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  var keydownHandler = null;

  function render() {
    var actionsHtml =
      '<span id="pillars-active-badge" class="pb-badge pb-badge-accent">4 / 4 active</span>' +
      '<button id="reset-pillars-btn" type="button" class="pb-btn-secondary">Restore Defaults</button>' +
      '<button id="add-pillar-btn" type="button" class="pb-btn-primary">' +
        '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>' +
        '<span>Add Pillar</span>' +
      '</button>';

    return (
      UI.pageHeader({
        eyebrow: 'Management',
        title: 'Four Daily Pillars',
        subtitle: 'Define your daily commitments, targets, purpose, and long-term goals. Changes auto-save locally.',
        actionsHtml: actionsHtml
      }) +

      '<section class="pb-card flex flex-col gap-gutter-sm">' +
        '<label class="flex flex-col gap-gutter-xs max-w-md">' +
          '<span class="font-label text-label-md pb-text">Your name</span>' +
          '<span class="font-body text-body-sm pb-text-muted">Shown on the submission report and used in the PDF file names.</span>' +
          '<input id="student-name" type="text" autocomplete="name" class="pb-input">' +
        '</label>' +
      '</section>' +

      '<section aria-label="Configured daily pillars" id="pillars-grid" class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch"></section>' +

      '<div id="pillar-modal" class="hidden fixed inset-0 z-50 flex items-center justify-center p-gutter-md pb-modal-backdrop">' +
        '<div role="dialog" aria-modal="true" aria-labelledby="pillar-modal-title" class="w-full max-w-lg pb-card pb-modal-card flex flex-col gap-gutter-md">' +
          '<header class="pb-card-header">' +
            '<h2 id="pillar-modal-title" class="font-headline text-headline-md pb-text">Edit Pillar</h2>' +
            '<button id="pillar-modal-close" type="button" aria-label="Close dialog" class="pb-btn-secondary pb-btn-sm">' +
              '<span class="material-symbols-outlined text-[18px]">close</span>' +
            '</button>' +
          '</header>' +

          '<form id="pillar-form" class="flex flex-col gap-gutter-md" novalidate>' +
            '<input type="hidden" id="pillar-id">' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Pillar name</span>' +
              '<input id="pillar-name" type="text" required placeholder="e.g., Continuous Learning" class="pb-input">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Activity description</span>' +
              '<input id="pillar-description" type="text" required placeholder="e.g., Practice Python programming." class="pb-input">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Daily target</span>' +
              '<input id="pillar-target" type="text" required placeholder="e.g., 45 minutes daily" class="pb-input">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Reason or purpose</span>' +
              '<textarea id="pillar-purpose" rows="2" placeholder="Why does this pillar matter?" class="pb-textarea"></textarea>' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Long-term goal</span>' +
              '<textarea id="pillar-goal" rows="2" placeholder="Where does this lead beyond the 7 days?" class="pb-textarea"></textarea>' +
            '</label>' +
            '<label class="flex items-center gap-gutter-sm pt-gutter-xs cursor-pointer">' +
              '<input id="pillar-active" type="checkbox" class="pb-checkbox">' +
              '<span class="font-label text-label-md pb-text">Active pillar</span>' +
            '</label>' +
            '<p id="pillar-form-error" class="hidden font-body text-body-sm pb-text-error" role="alert"></p>' +
            '<footer class="pt-gutter-md pb-divider-top flex items-center justify-end gap-gutter-sm">' +
              '<button id="pillar-cancel-btn" type="button" class="pb-btn-secondary">Cancel</button>' +
              '<button type="submit" class="pb-btn-primary">Save Pillar</button>' +
            '</footer>' +
          '</form>' +
        '</div>' +
      '</div>'
    );
  }

  function mount(root, state) {
    var nameEl = root.querySelector('#student-name');
    if (nameEl) {
      var rdName = state.finalSubmission.reportDetails || (state.finalSubmission.reportDetails = {});
      nameEl.value = rdName.studentName || '';
      nameEl.addEventListener('input', function () {
        rdName.studentName = nameEl.value;
        Store.saveState(state);
      });
    }

    var grid = root.querySelector('#pillars-grid');
    var modal = root.querySelector('#pillar-modal');
    var form = root.querySelector('#pillar-form');
    var formError = root.querySelector('#pillar-form-error');
    var badgeEl = root.querySelector('#pillars-active-badge');

    function renderPillars() {
      var activeCount = state.pillars.filter(function (p) { return p.active; }).length;
      if (badgeEl) {
        badgeEl.textContent = activeCount + ' / ' + state.pillars.length + ' active';
      }

      if (state.pillars.length === 0) {
        grid.innerHTML =
          '<div class="md:col-span-2 pb-card text-center flex flex-col items-center gap-gutter-sm">' +
            '<span class="material-symbols-outlined text-[28px] pb-text-accent" aria-hidden="true">view_column</span>' +
            '<p class="font-body text-body-md pb-text-muted">No pillars configured yet. Add your first daily pillar or restore defaults.</p>' +
          '</div>';
        return;
      }

      grid.innerHTML = state.pillars.map(function (pillar) {
        var toggleText = pillar.active ? 'Pause pillar' : 'Activate pillar';
        return (
          '<article class="h-full pb-card flex flex-col justify-between gap-gutter-md">' +
            '<div class="flex flex-col gap-gutter-md">' +
              '<header class="pb-card-header">' +
                '<div class="flex flex-col gap-gutter-xs">' +
                  '<h2 class="font-headline text-headline-md pb-text">' + UI.escapeHtml(pillar.name) + '</h2>' +
                  '<span class="font-label text-label-lg pb-text-primary tabular-nums">' + UI.escapeHtml(pillar.target) + '</span>' +
                '</div>' +
                UI.badge(pillar.active ? 'Active' : 'Inactive', pillar.active ? 'success' : 'neutral') +
              '</header>' +
              '<div class="flex flex-col gap-gutter-sm">' +
                '<div class="flex flex-col gap-gutter-xs">' +
                  '<span class="font-label text-label-md pb-text-muted">Activity</span>' +
                  '<p class="font-body text-body-md pb-text">' + UI.escapeHtml(pillar.description) + '</p>' +
                '</div>' +
                '<div class="flex flex-col gap-gutter-xs">' +
                  '<span class="font-label text-label-md pb-text-muted">Reason / Purpose</span>' +
                  '<p class="font-body text-body-sm pb-text-muted">' + UI.escapeHtml(pillar.purpose || '—') + '</p>' +
                '</div>' +
                '<div class="flex flex-col gap-gutter-xs">' +
                  '<span class="font-label text-label-md pb-text-muted">Long-Term Goal</span>' +
                  '<p class="font-body text-body-sm pb-text-muted">' + UI.escapeHtml(pillar.longTermGoal || '—') + '</p>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<footer class="pt-gutter-sm pb-divider-top flex items-center justify-between gap-gutter-sm flex-wrap">' +
              '<div class="flex items-center gap-gutter-md">' +
                '<button type="button" data-toggle-id="' + UI.escapeHtml(pillar.id) + '" class="toggle-status-btn pb-link">' + toggleText + '</button>' +
                '<button type="button" data-delete-id="' + UI.escapeHtml(pillar.id) + '" class="delete-pillar-btn font-label text-body-sm pb-text-error hover:underline">Delete</button>' +
              '</div>' +
              '<button type="button" data-edit-id="' + UI.escapeHtml(pillar.id) + '" class="edit-pillar-btn pb-btn-secondary pb-btn-sm">Edit Pillar</button>' +
            '</footer>' +
          '</article>'
        );
      }).join('');
    }

    function openModal(pillar) {
      formError.classList.add('hidden');
      root.querySelector('#pillar-modal-title').textContent = pillar ? 'Edit Pillar' : 'Add Pillar';
      root.querySelector('#pillar-id').value = pillar ? pillar.id : '';
      root.querySelector('#pillar-name').value = pillar ? pillar.name : '';
      root.querySelector('#pillar-description').value = pillar ? pillar.description : '';
      root.querySelector('#pillar-target').value = pillar ? pillar.target : '';
      root.querySelector('#pillar-purpose').value = pillar ? (pillar.purpose || '') : '';
      root.querySelector('#pillar-goal').value = pillar ? (pillar.longTermGoal || '') : '';
      root.querySelector('#pillar-active').checked = pillar ? Boolean(pillar.active) : true;
      modal.classList.remove('hidden');
      root.querySelector('#pillar-name').focus();
    }

    function closeModal() {
      modal.classList.add('hidden');
    }

    grid.addEventListener('click', function (e) {
      var editBtn = e.target.closest('.edit-pillar-btn');
      if (editBtn) {
        var editId = editBtn.getAttribute('data-edit-id');
        var foundEdit = state.pillars.find(function (p) { return p.id === editId; });
        if (foundEdit) openModal(foundEdit);
        return;
      }

      var toggleBtn = e.target.closest('.toggle-status-btn');
      if (toggleBtn) {
        var toggleId = toggleBtn.getAttribute('data-toggle-id');
        var foundToggle = state.pillars.find(function (p) { return p.id === toggleId; });
        if (foundToggle) {
          foundToggle.active = !foundToggle.active;
          Store.addActivity(state, (foundToggle.active ? 'Activated' : 'Paused') + ' pillar: ' + foundToggle.name, 'pillar');
          Store.saveState(state);
          renderPillars();
        }
        return;
      }

      var deleteBtn = e.target.closest('.delete-pillar-btn');
      if (deleteBtn) {
        if (state.pillars.length <= 1) {
          UI.showToast('Keep at least one daily pillar configured.');
          return;
        }
        var deleteId = deleteBtn.getAttribute('data-delete-id');
        var target = state.pillars.find(function (p) { return p.id === deleteId; });
        if (target && window.confirm('Delete pillar "' + target.name + '"?')) {
          state.pillars = state.pillars.filter(function (p) { return p.id !== deleteId; });
          Store.addActivity(state, 'Removed pillar: ' + target.name, 'pillar');
          Store.saveState(state);
          renderPillars();
          UI.showToast('Pillar deleted.');
        }
      }
    });

    root.querySelector('#add-pillar-btn').addEventListener('click', function () { openModal(null); });
    root.querySelector('#pillar-modal-close').addEventListener('click', closeModal);
    root.querySelector('#pillar-cancel-btn').addEventListener('click', closeModal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    keydownHandler = function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeModal();
      }
    };
    document.addEventListener('keydown', keydownHandler);

    root.querySelector('#reset-pillars-btn').addEventListener('click', function () {
      if (window.confirm('Restore the default 4 daily pillars?')) {
        state.pillars = JSON.parse(JSON.stringify(Store.DEFAULT_PILLARS));
        Store.addActivity(state, 'Restored default 4 daily pillars', 'pillar');
        Store.saveState(state);
        renderPillars();
        UI.showToast('Default pillars restored.');
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = root.querySelector('#pillar-id').value.trim();
      var name = root.querySelector('#pillar-name').value.trim();
      var description = root.querySelector('#pillar-description').value.trim();
      var target = root.querySelector('#pillar-target').value.trim();
      var purpose = root.querySelector('#pillar-purpose').value.trim();
      var longTermGoal = root.querySelector('#pillar-goal').value.trim();
      var active = root.querySelector('#pillar-active').checked;

      if (!name || !description || !target) {
        formError.textContent = 'Pillar name, activity description, and daily target are required.';
        formError.classList.remove('hidden');
        return;
      }

      if (id) {
        var existing = state.pillars.find(function (p) { return p.id === id; });
        if (existing) {
          existing.name = name;
          existing.description = description;
          existing.target = target;
          existing.purpose = purpose;
          existing.longTermGoal = longTermGoal;
          existing.active = active;
          Store.addActivity(state, 'Updated pillar: ' + name, 'pillar');
        }
      } else {
        state.pillars.push({
          id: 'pillar-' + Date.now(),
          name: name,
          description: description,
          target: target,
          purpose: purpose,
          longTermGoal: longTermGoal,
          active: active
        });
        Store.addActivity(state, 'Added pillar: ' + name, 'pillar');
      }

      Store.saveState(state);
      renderPillars();
      closeModal();
      UI.showToast('Pillar saved.');
    });

    renderPillars();
  }

  function unmount() {
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler);
      keydownHandler = null;
    }
  }

  Router.register('my-pillars', {
    title: 'My Pillars',
    render: render,
    mount: mount,
    unmount: unmount
  });
})();
