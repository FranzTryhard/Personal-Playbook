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
      '<div class="pb-embed-actions">' + timerBtnHtml + '</div>' +

      '<section aria-label="Step-back summary" class="pb-widgets pb-widgets-3">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="violet"><span class="material-symbols-outlined" aria-hidden="true">self_improvement</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Routine steps</span><span id="pp-w-steps" class="pb-widget-value">0 / 3</span><span class="pb-widget-sub">titled and described</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="amber"><span class="material-symbols-outlined" aria-hidden="true">warning</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Warning triggers</span><span id="pp-w-triggers" class="pb-widget-value">0</span><span class="pb-widget-sub">listed</span></div></article>' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="pink"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Day 5 practice</span><span id="pp-w-practice" class="pb-widget-value">Pending</span><span class="pb-widget-sub">Dec 16</span></div></article>' +
      '</section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'self_improvement',
          title: '3-step routine',
          rightHtml: UI.badge('Live sync', 'accent')
        }) +
        '<div id="pressure-steps-form" class="pb-steps-row"></div>' +
      '</section>' +

      '<section class="pb-log-cols pb-cols-2">' +
        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({ icon: 'warning', title: 'Early warning triggers' }) +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="pb-field-label">One trigger per line</span>' +
            '<textarea id="pressure-triggers" rows="3" class="pb-textarea"></textarea>' +
          '</label>' +
        '</article>' +

        '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
          UI.sectionHeader({
            icon: 'edit_note',
            title: 'Practice log (Day 5 · Dec 16)',
            rightHtml: UI.badge('Pending', 'neutral', 'pressure-practice-badge')
          }) +
          '<label class="flex flex-col gap-gutter-xs">' +
            '<span class="pb-field-label">When did you use it, and what changed?</span>' +
            '<textarea id="pressure-practice-log" rows="3" placeholder="A moment you felt overwhelmed and stepped back..." class="pb-textarea"></textarea>' +
          '</label>' +
        '</article>' +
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

    function updateWidgets() {
      var filled = (pp.steps || []).filter(function (st) { return (st.title || '').trim() && (st.detail || '').trim(); }).length;
      var wSteps = root.querySelector('#pp-w-steps');
      var wTrig = root.querySelector('#pp-w-triggers');
      var wPrac = root.querySelector('#pp-w-practice');
      if (wSteps) wSteps.textContent = filled + ' / ' + (pp.steps || []).length;
      if (wTrig) wTrig.textContent = String((pp.triggers || []).length);
      if (wPrac) wPrac.textContent = (pp.practiceLog || '').trim() ? 'Logged' : 'Pending';
    }

    function updatePracticeBadge() {
      updateWidgets();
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
              '<span class="pb-field-label">Title</span>' +
              '<input type="text" data-step-title="' + idx + '" value="' + UI.escapeHtml(step.title) + '" class="step-title-input pb-input pb-input-compact font-label">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="pb-field-label">Action detail</span>' +
              '<textarea rows="3" data-step-detail="' + idx + '" class="step-detail-input pb-textarea pb-input-compact">' + UI.escapeHtml(step.detail) + '</textarea>' +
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
          updateWidgets();
        }
      } else if (e.target.classList.contains('step-detail-input')) {
        var idxD = parseInt(e.target.getAttribute('data-step-detail'), 10);
        if (pp.steps[idxD]) {
          pp.steps[idxD].detail = e.target.value;
          Store.saveState(state);
          updateWidgets();
        }
      }
    });

    triggersEl.addEventListener('input', function () {
      pp.triggers = triggersEl.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      Store.saveState(state);
      updateWidgets();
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
