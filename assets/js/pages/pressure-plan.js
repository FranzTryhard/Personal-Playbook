/**
 * Pressure Plan View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  var timerId = null;

  function render() {
    var timerBtnHtml =
      '<button id="pressure-timer-btn" type="button" class="pb-btn-primary">' +
        '<span class="material-symbols-outlined text-[18px]" aria-hidden="true">timer</span>' +
        '<span id="pressure-timer-label" class="tabular-nums">Start 3-Min Pause</span>' +
      '</button>';

    return (
      UI.pageHeader({
        eyebrow: 'Pressure Plan',
        title: 'Pressure Management Plan',
        subtitle: 'Customize your 3-step Step-Back Routine (synced with the Dashboard) and log your Day 5 practice.',
        actionsHtml: timerBtnHtml
      }) +

      '<section class="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-start">' +
        '<article class="pb-card flex flex-col gap-gutter-md">' +
          UI.sectionHeader({
            icon: 'self_improvement',
            title: '3-Step Step-Back Routine',
            subtitle: 'Shown in Quick Access on the Dashboard.',
            rightHtml: UI.badge('Live Sync', 'accent')
          }) +
          '<div id="pressure-steps-form" class="flex flex-col gap-gutter-md"></div>' +
        '</article>' +

        '<div class="flex flex-col gap-gutter-lg">' +
          '<article class="pb-card flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'warning',
              title: 'Early Warning Triggers',
              subtitle: 'Recognize pressure cues before reactivity starts.'
            }) +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text-muted">One trigger per line</span>' +
              '<textarea id="pressure-triggers" rows="4" class="pb-textarea"></textarea>' +
            '</label>' +
          '</article>' +

          '<article class="pb-card flex flex-col gap-gutter-md">' +
            UI.sectionHeader({
              icon: 'edit_note',
              title: 'Practice Log (Day 5 · Dec 16)',
              rightHtml: UI.badge('Pending', 'neutral', 'pressure-practice-badge')
            }) +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text-muted">When did you apply the routine and what changed?</span>' +
              '<textarea id="pressure-practice-log" rows="4" placeholder="Describe a moment you felt overwhelmed and used your step-back routine..." class="pb-textarea"></textarea>' +
            '</label>' +
          '</article>' +
        '</div>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var pp = state.pressurePlan;
    var stepsContainer = root.querySelector('#pressure-steps-form');
    var triggersEl = root.querySelector('#pressure-triggers');
    var practiceEl = root.querySelector('#pressure-practice-log');
    var practiceBadge = root.querySelector('#pressure-practice-badge');
    var timerBtn = root.querySelector('#pressure-timer-btn');
    var timerLabel = root.querySelector('#pressure-timer-label');

    function updatePracticeBadge() {
      if (!practiceBadge) return;
      var logged = Boolean((pp.practiceLog || '').trim());
      practiceBadge.textContent = logged ? 'Logged' : 'Pending';
      practiceBadge.className = logged ? 'pb-badge pb-badge-success' : 'pb-badge pb-badge-neutral';
    }

    function renderSteps() {
      stepsContainer.innerHTML = (pp.steps || []).map(function (step, idx) {
        return (
          '<div class="pb-subcard flex flex-col gap-gutter-sm">' +
            '<div class="flex items-center gap-gutter-sm">' +
              '<span class="pb-step-num" aria-hidden="true">' + (idx + 1) + '</span>' +
              '<span class="font-label text-label-md pb-text">Step ' + (idx + 1) + '</span>' +
            '</div>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-sm pb-text-muted">Title</span>' +
              '<input type="text" data-step-title="' + idx + '" value="' + UI.escapeHtml(step.title) + '" class="step-title-input pb-input pb-input-compact font-label">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-sm pb-text-muted">Action detail</span>' +
              '<textarea rows="2" data-step-detail="' + idx + '" class="step-detail-input pb-textarea pb-input-compact">' + UI.escapeHtml(step.detail) + '</textarea>' +
            '</label>' +
          '</div>'
        );
      }).join('');
    }

    triggersEl.value = (pp.triggers || []).join('\n');
    practiceEl.value = pp.practiceLog || '';
    updatePracticeBadge();

    stepsContainer.addEventListener('input', function (e) {
      if (e.target.classList.contains('step-title-input')) {
        var idx = parseInt(e.target.getAttribute('data-step-title'), 10);
        if (pp.steps[idx]) {
          pp.steps[idx].title = e.target.value;
          Store.saveState(state);
        }
      } else if (e.target.classList.contains('step-detail-input')) {
        var idxD = parseInt(e.target.getAttribute('data-step-detail'), 10);
        if (pp.steps[idxD]) {
          pp.steps[idxD].detail = e.target.value;
          Store.saveState(state);
        }
      }
    });

    triggersEl.addEventListener('input', function () {
      pp.triggers = triggersEl.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      Store.saveState(state);
    });

    practiceEl.addEventListener('input', function () {
      var hadText = Boolean((pp.practiceLog || '').trim());
      pp.practiceLog = practiceEl.value;
      if (!hadText && practiceEl.value.trim()) {
        Store.addActivity(state, 'Logged pressure management practice', 'pressure');
      }
      updatePracticeBadge();
      Store.saveState(state);
    });

    var remainingSeconds = 180;
    function formatTime(sec) {
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }

    timerBtn.addEventListener('click', function () {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        remainingSeconds = 180;
        timerLabel.textContent = 'Start 3-Min Pause';
        return;
      }

      remainingSeconds = 180;
      timerLabel.textContent = 'Pause: ' + formatTime(remainingSeconds) + ' (Stop)';
      timerId = setInterval(function () {
        remainingSeconds -= 1;
        if (remainingSeconds <= 0) {
          clearInterval(timerId);
          timerId = null;
          timerLabel.textContent = 'Start 3-Min Pause';
          UI.showToast('3-minute step-back pause complete. Pick your single next MIT.');
        } else {
          timerLabel.textContent = 'Pause: ' + formatTime(remainingSeconds) + ' (Stop)';
        }
      }, 1000);
    });

    renderSteps();
  }

  function unmount() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  Router.register('pressure-plan', {
    title: 'Pressure Plan',
    render: render,
    mount: mount,
    unmount: unmount
  });
})();
