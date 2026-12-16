/**
 * Team Insight View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  function render() {
    var toggleHtml =
      '<label class="pb-btn-secondary cursor-pointer">' +
        '<input id="team-completed" type="checkbox" class="pb-checkbox">' +
        '<span>Mark conversation complete</span>' +
      '</label>';

    return (
      '<div class="pb-embed-actions">' + toggleHtml + '</div>' +

      '<section aria-label="Conversation summary" class="pb-widgets pb-widgets-3">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">forum</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Conversation</span><span id="tw-status" class="pb-widget-value">Pending</span><span class="pb-widget-sub">Dec 14, 15–20 min</span></div></article>' +
'<article class="pb-widget"><span class="pb-widget-ico" data-hue="amber"><span class="material-symbols-outlined" aria-hidden="true">verified_user</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Permission</span><span id="tw-permission" class="pb-widget-value">Needed</span><span class="pb-widget-sub">to mention it in your video</span></div></article>' +
'<article class="pb-widget"><span class="pb-widget-ico" data-hue="cyan"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Notes filled</span><span id="tw-notes" class="pb-widget-value">0 / 4</span><span class="pb-widget-sub">date, length, learning, change</span></div></article>' +

      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'forum',
          title: 'Conversation',
          rightHtml: UI.badge('Permission Needed', 'warning', 'team-permission-badge')
        }) +
        '<div class="pb-fields-4">' +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Teammate (name or initials)</span>' +
            '<input id="team-name" type="text" placeholder="e.g., A.R. (private notes)" class="pb-input"></label>' +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Role / context</span>' +
            '<input id="team-role" type="text" placeholder="e.g., Group teammate" class="pb-input"></label>' +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Conversation date</span>' +
            '<input id="team-date" type="date" class="pb-input"></label>' +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Duration (aim 15–20 min)</span>' +
            '<input id="team-duration" type="text" placeholder="e.g., 18 minutes" class="pb-input"></label>' +
        '</div>' +
        '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Non-work conversation topic</span>' +
          '<input id="team-topic" type="text" placeholder="e.g., Career goals, study habits, and preferred feedback style" class="pb-input"></label>' +
      '</section>' +

      '<section class="pb-log-cols pb-cols-2">' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'lightbulb', title: 'What I learned' }) +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">Their work goals, motivation or feedback preferences</span>' +
            '<textarea id="team-takeaways" rows="4" placeholder="Use only information they are comfortable sharing..." class="pb-textarea"></textarea></label>' +
        '</article>' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'published_with_changes', title: 'What I will change' }) +
          '<label class="flex flex-col gap-gutter-xs"><span class="pb-field-label">One specific, observable change in how I work with them</span>' +
            '<textarea id="team-change" rows="4" placeholder="Make the change observable (e.g., send earlier progress updates)..." class="pb-textarea"></textarea></label>' +
        '</article>' +
      '</section>' +

      '<section class="pb-log-cols pb-cols-2">' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'verified_user', title: 'Permission' }) +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="team-permission" type="checkbox" class="pb-checkbox">' +
            '<span class="font-label text-label-md pb-text">I asked permission to mention this in my final video</span>' +
          '</label>' +
          '<p id="team-permission-note" class="font-body text-body-sm pb-text-warning">' +
            'Reminder: If you have not asked permission yet, do not mention this conversation in your video until permission is given.' +
          '</p>' +
        '</article>' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'visibility_off', title: 'In the submission report' }) +
          '<p class="font-body text-body-sm pb-text-muted">The report leaves out your teammate\'s name, role and the topic unless you turn these on. Do this only if they agreed.</p>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="team-inc-identity" type="checkbox" class="pb-checkbox">' +
            '<span class="font-body text-body-sm pb-text">Include their name and role</span>' +
          '</label>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="team-inc-topic" type="checkbox" class="pb-checkbox">' +
            '<span class="font-body text-body-sm pb-text">Include the conversation topic</span>' +
          '</label>' +
        '</article>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var ti = state.teamInsight;

    var fields = [
      [root.querySelector('#team-name'), 'teammateName'],
      [root.querySelector('#team-role'), 'role'],
      [root.querySelector('#team-date'), 'conversationDate'],
      [root.querySelector('#team-duration'), 'durationMinutes'],
      [root.querySelector('#team-topic'), 'topic'],
      [root.querySelector('#team-takeaways'), 'keyTakeaways'],
      [root.querySelector('#team-change'), 'observableChange']
    ];
    var permissionCheck = root.querySelector('#team-permission');
    var permissionNote = root.querySelector('#team-permission-note');
    var permissionBadge = root.querySelector('#team-permission-badge');
    var completedCheck = root.querySelector('#team-completed');

    // Report privacy toggles are stored with the other submission report details.
    var rd = state.finalSubmission.reportDetails || (state.finalSubmission.reportDetails = {});
    [['#team-inc-identity', 'includeTeammateIdentity'], ['#team-inc-topic', 'includeConversationTopic']].forEach(function (pair) {
      var box = root.querySelector(pair[0]);
      if (!box) return;
      box.checked = Boolean(rd[pair[1]]);
      box.addEventListener('change', function () {
        rd[pair[1]] = box.checked;
        Store.saveState(state);
      });
    });

    function updateWidgets() {
      var wS = root.querySelector('#tw-status');
      var wP = root.querySelector('#tw-permission');
      var wN = root.querySelector('#tw-notes');
      if (wS) wS.textContent = ti.completed ? 'Complete' : 'Pending';
      if (wP) wP.textContent = ti.permissionAsked ? 'Confirmed' : 'Needed';
      if (wN) {
        var n = ['conversationDate', 'durationMinutes', 'keyTakeaways', 'observableChange'].filter(function (k) { return String(ti[k] || '').trim(); }).length;
        wN.textContent = n + ' / 4';
      }
    }

    function updatePermissionState() {
      updateWidgets();
      if (permissionNote) {
        if (ti.permissionAsked) {
          permissionNote.textContent = 'Permission confirmed. Keep private or sensitive details out of your reflection video.';
          permissionNote.className = 'font-body text-body-sm pb-text-success';
        } else {
          permissionNote.textContent = 'Reminder: If you have not asked permission yet, do not mention this conversation in your video until permission is given.';
          permissionNote.className = 'font-body text-body-sm pb-text-warning';
        }
      }
      if (permissionBadge) {
        permissionBadge.textContent = ti.permissionAsked ? 'Permission Confirmed' : 'Permission Needed';
        permissionBadge.className = ti.permissionAsked ? 'pb-badge pb-badge-success' : 'pb-badge pb-badge-warning';
      }
    }

    fields.forEach(function (pair) {
      pair[0].value = ti[pair[1]] || '';
      pair[0].addEventListener('input', function () {
        ti[pair[1]] = pair[0].value;
        Store.saveState(state);
        updateWidgets();
      });
    });

    permissionCheck.checked = Boolean(ti.permissionAsked);
    updatePermissionState();

    permissionCheck.addEventListener('change', function () {
      ti.permissionAsked = permissionCheck.checked;
      updatePermissionState();
      Store.saveState(state);
    });

    completedCheck.checked = Boolean(ti.completed);
    updateWidgets();
    completedCheck.addEventListener('change', function () {
      ti.completed = completedCheck.checked;
      updateWidgets();
      if (ti.completed) {
        Store.addActivity(state, 'Completed teammate insight reflection', 'team');
        UI.showToast('Teammate conversation marked complete.');
      }
      Store.saveState(state);
    });
  }

  Router.register('team-insight', {
    title: 'Team Insight',
    render: render,
    mount: mount
  });
})();
