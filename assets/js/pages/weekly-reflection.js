/**
 * Weekly Reflection View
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
        '<input id="wr-completed" type="checkbox" class="pb-checkbox">' +
        '<span>Mark reflection complete</span>' +
      '</label>';

    return (
      UI.pageHeader({
        eyebrow: 'Reflection · Day 7',
        title: 'End-of-Week Reflection',
        subtitle: 'Use the exact three reflection questions from your course material (Dec 18). Answer each in 2–3 sentences with specific day evidence.',
        actionsHtml: toggleHtml
      }) +

      '<div class="pb-highlight-panel flex flex-wrap items-center justify-between gap-gutter-md">' +
        '<div class="flex items-center gap-gutter-sm min-w-0">' +
          '<span class="material-symbols-outlined text-[18px] pb-text-primary shrink-0" aria-hidden="true">info</span>' +
          '<span class="font-body text-body-sm pb-text">' +
            'Paste the exact wording of your 3 instructor reflection questions below—do not invent or substitute questions.' +
          '</span>' +
        '</div>' +
        UI.badge('0 / 3 answered', 'accent', 'wr-progress-badge') +
      '</div>' +

      '<section id="wr-questions-list" class="flex flex-col gap-gutter-lg"></section>' +

      '<section class="pb-card flex flex-col gap-gutter-md">' +
        UI.sectionHeader({
          icon: 'arrow_forward',
          title: 'Carry-Forward Commitments',
          subtitle: 'Identify habits and routines you will keep after Dec 19.'
        }) +
        '<textarea id="wr-next" rows="3" placeholder="Which routines and habits will you continue beyond the 7-day assignment?" class="pb-textarea"></textarea>' +
      '</section>'
    );
  }

  function mount(root, state) {
    var wr = state.weeklyReflection;
    var questionsContainer = root.querySelector('#wr-questions-list');
    var progressBadge = root.querySelector('#wr-progress-badge');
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
      if (progressBadge) {
        progressBadge.textContent = answered + ' / ' + wr.questions.length + ' answered';
        progressBadge.className = answered === wr.questions.length
          ? 'pb-badge pb-badge-success tabular-nums shrink-0'
          : 'pb-badge pb-badge-accent tabular-nums shrink-0';
      }
    }

    function renderQuestions() {
      questionsContainer.innerHTML = wr.questions.map(function (item, idx) {
        var sentenceCount = countSentences(item.answer);
        var sentBadgeCls = (sentenceCount >= 2 && sentenceCount <= 3) ? 'pb-badge-success' : 'pb-badge-neutral';
        return (
          '<article class="pb-card flex flex-col gap-gutter-md">' +
            '<header class="pb-card-header">' +
              '<div class="flex items-center gap-gutter-sm">' +
                '<span class="pb-step-num" aria-hidden="true">' + (idx + 1) + '</span>' +
                '<h2 class="font-headline text-headline-md pb-text">Reflection Question ' + (idx + 1) + '</h2>' +
              '</div>' +
              '<span data-wr-sent="' + idx + '" class="pb-badge ' + sentBadgeCls + ' tabular-nums">' + sentenceCount + ' sentence(s) · target 2–3</span>' +
            '</header>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Question (paste exact wording)</span>' +
              '<input type="text" data-wr-idx="' + idx + '" data-wr-field="question" value="' + UI.escapeHtml(item.question || '') + '" placeholder="Paste reflection question ' + (idx + 1) + ' here..." class="wr-field-input pb-input">' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Your answer (2–3 sentences)</span>' +
              '<textarea rows="3" data-wr-idx="' + idx + '" data-wr-field="answer" placeholder="Write a concise 2–3 sentence answer grounded in your week..." class="wr-field-input pb-textarea">' + UI.escapeHtml(item.answer || '') + '</textarea>' +
            '</label>' +
            '<label class="flex flex-col gap-gutter-xs">' +
              '<span class="font-label text-label-md pb-text">Evidence / day referenced</span>' +
              '<input type="text" data-wr-idx="' + idx + '" data-wr-field="evidence" value="' + UI.escapeHtml(item.evidence || '') + '" placeholder="e.g., Day 2 Habit Log, Day 4 Time-Block review" class="wr-field-input pb-input pb-input-compact">' +
            '</label>' +
          '</article>'
        );
      }).join('');
      updateProgressBadge();
    }

    questionsContainer.addEventListener('input', function (e) {
      if (!e.target.classList.contains('wr-field-input')) return;
      var idx = parseInt(e.target.getAttribute('data-wr-idx'), 10);
      var field = e.target.getAttribute('data-wr-field');
      if (wr.questions[idx] && field) {
        wr.questions[idx][field] = e.target.value;
        if (field === 'answer') {
          var sentLabel = questionsContainer.querySelector('[data-wr-sent="' + idx + '"]');
          if (sentLabel) {
            var count = countSentences(e.target.value);
            sentLabel.textContent = count + ' sentence(s) · target 2–3';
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
    });

    completedEl.checked = Boolean(wr.completed);
    completedEl.addEventListener('change', function () {
      wr.completed = completedEl.checked;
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
    mount: mount
  });
})();
