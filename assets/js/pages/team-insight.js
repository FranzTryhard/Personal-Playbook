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
      UI.pageHeader({
        eyebrow: 'Collaboration · Day 3',
        title: 'Teammate Conversation & Insight',
        subtitle: 'Have a 15–20 minute non-work conversation (Dec 14). Keep private details out and ask permission before mentioning it in your video.',
        actionsHtml: toggleHtml
      }) +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'forum',
          title: 'Conversation Notes',
          subtitle: 'Record private notes cleanly and commit to one observable workflow change.',
          rightHtml: UI.badge('Permission Needed', 'warning', 'team-permission-badge')
        }) +

        '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Teammate (name or initials)</span>' +
            '<input id="team-name" type="text" placeholder="e.g., A.R. (private notes)" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Role / context</span>' +
            '<input id="team-role" type="text" placeholder="e.g., Group teammate" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Conversation date</span>' +
            '<input id="team-date" type="date" class="pb-input">' +
          '</label>' +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="font-label text-label-md pb-text">Duration (aim 15–20 min)</span>' +
            '<input id="team-duration" type="text" placeholder="e.g., 18 minutes" class="pb-input">' +
          '</label>' +
        '</div>' +

        '<label class="flex flex-col gap-gutter-xs">' +
          '<span class="font-label text-label-md pb-text">Non-work conversation topic</span>' +
          '<input id="team-topic" type="text" placeholder="e.g., Career goals, study habits, and preferred feedback style" class="pb-input">' +
        '</label>' +

        '<label class="flex flex-col gap-gutter-xs">' +
          '<span class="font-label text-label-md pb-text">What did I learn about their work goals, motivation, or feedback preferences?</span>' +
          '<textarea id="team-takeaways" rows="4" placeholder="Use only information they are comfortable sharing..." class="pb-textarea"></textarea>' +
        '</label>' +

        '<label class="flex flex-col gap-gutter-xs">' +
          '<span class="font-label text-label-md pb-text">What specific observable change will I make in how I work with them?</span>' +
          '<textarea id="team-change" rows="3" placeholder="Make the change observable (e.g., send earlier progress updates)..." class="pb-textarea"></textarea>' +
        '</label>' +

        '<div class="pb-highlight-panel flex flex-col gap-gutter-xs">' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="team-permission" type="checkbox" class="pb-checkbox">' +
            '<span class="font-label text-label-md pb-text">Did I ask permission to mention this conversation in my final video?</span>' +
          '</label>' +
          '<p id="team-permission-note" class="font-body text-body-sm pb-text-warning">' +
            'Reminder: If you have not asked permission yet, do not mention this conversation in your video until permission is given.' +
          '</p>' +
        '</div>' +

        '<div class="pb-highlight-panel flex flex-col gap-gutter-sm">' +
          '<span class="font-label text-label-md pb-text">What goes into the submission report</span>' +
          '<p class="font-body text-body-sm pb-text-muted">The report leaves out your teammate\'s name, role and the topic unless you turn these on. Do this only if they agreed.</p>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="team-inc-identity" type="checkbox" class="pb-checkbox">' +
            '<span class="font-body text-body-sm pb-text">Include their name and role</span>' +
          '</label>' +
          '<label class="flex items-center gap-gutter-sm cursor-pointer">' +
            '<input id="team-inc-topic" type="checkbox" class="pb-checkbox">' +
            '<span class="font-body text-body-sm pb-text">Include the conversation topic</span>' +
          '</label>' +
        '</div>' +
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

    function updatePermissionState() {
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
    completedCheck.addEventListener('change', function () {
      ti.completed = completedCheck.checked;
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
