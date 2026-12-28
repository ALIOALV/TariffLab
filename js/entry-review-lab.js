(() => {
  'use strict';
  const form = document.getElementById('entry-lab-form');
  const feedback = document.getElementById('entry-lab-feedback');
  if (!form || !feedback) return;

  const checks = [
    ['use', 'docs', 'Product use', 'The listed HTS triggers a check. The module’s documentation confirms it is not a part of a covered vehicle.'],
    ['line', 'report', 'Reporting line', 'For this listed, non-vehicle article, CBP identifies 9903.94.06 at 0% additional duty.'],
    ['total', 'line', 'Duty impact', 'The 0% applies to this reporting line only. It does not remove base duty or determine other Chapter 99 measures.']
  ];

  function clearFeedback() {
    feedback.hidden = true;
    feedback.replaceChildren();
  }
  form.addEventListener('change', clearFeedback);
  form.addEventListener('reset', clearFeedback);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const answers = new FormData(form);
    const score = checks.filter(([key, answer]) => answers.get(key) === answer).length;
    const heading = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = score === checks.length ? 'All 3 review checks correct.' : `${score} of 3 review checks correct.`;
    heading.append(strong);
    const list = document.createElement('ol');
    for (const [key, answer, label, explanation] of checks) {
      const row = document.createElement('li');
      row.textContent = `${label}: ${answers.get(key) === answer ? 'Correct.' : 'Needs review.'} ${explanation}`;
      list.append(row);
    }
    feedback.replaceChildren(heading, list);
    feedback.hidden = false;
    feedback.focus();
  });
})();
