/**
 * Weekly Reflection View
 */
(function () {
  'use strict';

  var Store = window.PlaybookStore;
  var UI = window.PlaybookUI;
  var Router = window.PlaybookRouter;
  if (!Store || !UI || !Router) return;

  var resizeHandler = null;

  function unmount() {
    if (resizeHandler) window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }

  function render() {
    var toggleHtml =
      '<label class="pb-btn-secondary cursor-pointer">' +
        '<input id="wr-completed" type="checkbox" class="pb-checkbox">' +
        '<span>Mark reflection complete</span>' +
      '</label>';

    return (
      '<div class="pb-embed-actions">' + toggleHtml + '</div>' +

      '<section aria-label="Reflection summary" class="pb-widgets pb-widgets-3">' +
        '<article class="pb-widget"><span class="pb-widget-ico" data-hue="violet"><span class="material-symbols-outlined" aria-hidden="true">quiz</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Answered</span><span id="wr-w-answered" class="pb-widget-value">0 / 3</span><span class="pb-widget-sub">of the course questions</span></div></article>' +
'<article class="pb-widget"><span class="pb-widget-ico" data-hue="green"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Carry-forward</span><span id="wr-w-next" class="pb-widget-value">Empty</span><span class="pb-widget-sub">commitments after Dec 19</span></div></article>' +
'<article class="pb-widget"><span class="pb-widget-ico" data-hue="cyan"><span class="material-symbols-outlined" aria-hidden="true">task_alt</span></span>' +
          '<div class="pb-widget-body"><span class="pb-widget-label">Reflection</span><span id="wr-w-done" class="pb-widget-value">Pending</span><span class="pb-widget-sub">due Dec 18</span></div></article>' +

      '</section>' +

      '<div class="pb-highlight-panel flex items-center gap-gutter-sm min-w-0">' +
        '<span class="material-symbols-outlined text-[18px] pb-text-primary shrink-0" aria-hidden="true">info</span>' +
        '<span class="font-body text-body-sm pb-text">' +
          'Paste the exact wording of your 3 instructor reflection questions below. Do not invent or substitute questions. Answer each in 2–3 sentences.' +
        '</span>' +
      '</div>' +

      '<section id="wr-questions-list" class="pb-log-cols"></section>' +

      '<section class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
        UI.sectionHeader({
          icon: 'arrow_forward',
          title: 'Carry-Forward Commitments',
          subtitle: 'What you will keep after Dec 19.'
        }) +
        '<textarea id="wr-next" rows="3" placeholder="Which routines and habits will you continue beyond the 7-day assignment?" class="pb-textarea"></textarea>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var wr = state.weeklyReflection;
    var questionsContainer = root.querySelector('#wr-questions-list');
    var wAnswered = root.querySelector('#wr-w-answered');
    var wNext = root.querySelector('#wr-w-next');
    var wDone = root.querySelector('#wr-w-done');
    var nextEl = root.querySelector('#wr-next');
    var completedEl = root.querySelector('#wr-completed');

    function countSentences(text) {
      var trimmed = (text || '').trim();
      if (!trimmed) return 0;
      var matches = trimmed.match(/[^.!?]+[.!?]+/g);
      if (matches) return matches.length;
      return 1;
    }

    function updateProgressBadge() {
      var answered = wr.questions.filter(function (q) {
        return q.question.trim() && q.answer.trim();
      }).length;
      if (wAnswered) wAnswered.textContent = answered + ' / ' + wr.questions.length;
      if (wNext) wNext.textContent = (wr.nextWeekCommitments || '').trim() ? 'Written' : 'Empty';
      if (wDone) wDone.textContent = wr.completed ? 'Complete' : 'Pending';
    }

    // Question and evidence boxes wrap and grow with the text, so the whole sentence stays visible.
    function grow(el) {
      if (!el || !el.scrollHeight) return;
      el.style.height = 'auto';
      var max = 150;
      el.style.height = Math.min(el.scrollHeight + 2, max) + 'px';
      el.style.overflowY = el.scrollHeight + 2 > max ? 'auto' : 'hidden';
    }
    function growAll() {
      questionsContainer.querySelectorAll('.wr-grow').forEach(grow);
    }
    resizeHandler = growAll;
    window.addEventListener('resize', resizeHandler);

    function renderQuestions() {
      questionsContainer.innerHTML = wr.questions.map(function (item, idx) {
        var sentenceCount = countSentences(item.answer);
        var sentBadgeCls = (sentenceCount >= 2 && sentenceCount <= 3) ? 'pb-badge-success' : 'pb-badge-neutral';
        return (
          '<article class="pb-card pb-card-slim flex flex-col gap-gutter-sm">' +
            '<header class="pb-card-header">' +
              '<div class="flex items-center gap-gutter-sm">' +
                '<span class="pb-step-num" aria-hidden="true">' + (idx + 1) + '</span>' +
                '<h2 class="font-headline text-headline-md pb-text">Question ' + (idx + 1) + '</h2>' +
              '</div>' +
              '<span data-wr-sent="' + idx + '" class="pb-badge ' + sentBadgeCls + ' tabular-nums">' + sentenceCount + ' sentence(s)</span>' +
            '</header>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Question (paste exact wording)</span>' +
              '<textarea rows="2" data-wr-idx="' + idx + '" data-wr-field="question" placeholder="Paste reflection question ' + (idx + 1) + ' here..." class="wr-field-input wr-grow pb-textarea">' + UI.escapeHtml(item.question || '') + '</textarea>' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Your answer (2–3 sentences)</span>' +
              '<textarea rows="3" data-wr-idx="' + idx + '" data-wr-field="answer" placeholder="Write a concise 2–3 sentence answer grounded in your week..." class="wr-field-input pb-textarea">' + UI.escapeHtml(item.answer || '') + '</textarea>' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Evidence / day referenced</span>' +
              '<textarea rows="1" data-wr-idx="' + idx + '" data-wr-field="evidence" placeholder="e.g., Day 2 Habit Log, Day 4 Time-Block review" class="wr-field-input wr-grow pb-textarea pb-input-compact">' + UI.escapeHtml(item.evidence || '') + '</textarea>' +
            '</label>' +
          '</article>'
        );
      }).join('');
      updateProgressBadge();
      growAll();
    }

    questionsContainer.addEventListener('input', function (e) {
      if (!e.target.classList.contains('wr-field-input')) return;
      if (e.target.classList.contains('wr-grow')) grow(e.target);
      var idx = parseInt(e.target.getAttribute('data-wr-idx'), 10);
      var field = e.target.getAttribute('data-wr-field');
      if (wr.questions[idx] && field) {
        wr.questions[idx][field] = e.target.value;
        if (field === 'answer') {
          var sentLabel = questionsContainer.querySelector('[data-wr-sent="' + idx + '"]');
          if (sentLabel) {
            var count = countSentences(e.target.value);
            sentLabel.textContent = count + ' sentence(s)';
            sentLabel.className = 'pb-badge ' + ((count >= 2 && count <= 3) ? 'pb-badge-success' : 'pb-badge-neutral') + ' tabular-nums';
          }
        }
        updateProgressBadge();
        Store.saveState(state);
      }
    });

    nextEl.value = wr.nextWeekCommitments || '';
    nextEl.addEventListener('input', function () {
      wr.nextWeekCommitments = nextEl.value;
      Store.saveState(state);
      updateProgressBadge();
    });

    completedEl.checked = Boolean(wr.completed);
    completedEl.addEventListener('change', function () {
      wr.completed = completedEl.checked;
      updateProgressBadge();
      if (wr.completed) {
        Store.addActivity(state, 'Completed 3-question weekly reflection', 'reflection');
        UI.showToast('Weekly reflection marked complete.');
      }
      Store.saveState(state);
    });

    renderQuestions();
  }

  Router.register('weekly-reflection', {
    title: 'Weekly Reflection',
    render: render,
    mount: mount,
    unmount: unmount
  });
})();
