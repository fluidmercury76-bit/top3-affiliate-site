(() => {
  'use strict';
  const form = document.getElementById('cost-form');
  if (!form) return;
  const fields = ['watts', 'hours', 'rate'].map(id => document.getElementById(id));
  const error = document.getElementById('cost-error');
  const results = document.getElementById('cost-results');
  const status = document.getElementById('cost-status');
  const fallback = document.getElementById('cost-share-link');
  const share = document.getElementById('cost-share');
  const params = new URLSearchParams(location.search);
  const money = n => new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'}).format(n);
  const number = n => new Intl.NumberFormat('en-GB', {maximumFractionDigits: 4}).format(n);
  fields.forEach(field => {
    const raw = params.get(field.id);
    if (raw !== null && raw.trim() !== '' && Number.isFinite(Number(raw))) {
      const value = Number(raw);
      if (value >= Number(field.min) && value <= Number(field.max)) field.value = String(value);
    }
  });
  let values;
  function calculate() {
    status.textContent = '';
    fallback.hidden = true;
    const invalid = fields.filter(field => field.value.trim() === '' || !field.validity.valid || !Number.isFinite(field.valueAsNumber));
    fields.forEach(field => field.setAttribute('aria-invalid', String(invalid.includes(field))));
    error.textContent = invalid.length ? 'Enter valid numbers: 0–20,000 watts, 0–24 hours and 0–1,000 pence per kWh.' : '';
    results.hidden = invalid.length > 0;
    share.disabled = invalid.length > 0;
    document.getElementById('cost-print').disabled = invalid.length > 0;
    if (invalid.length) { values = null; return false; }
    values = fields.map(field => field.valueAsNumber);
    const [watts, hours, rate] = values;
    const energy = watts / 1000 * hours;
    const daily = energy * rate / 100;
    document.getElementById('cost-day').textContent = money(daily);
    document.getElementById('cost-month').textContent = money(daily * 30);
    document.getElementById('cost-year').textContent = money(daily * 365);
    document.getElementById('cost-energy').textContent = number(energy) + ' kWh per day';
    document.getElementById('cost-assumptions').textContent = number(watts) + ' W × ' + number(hours) + ' hours a day at ' + number(rate) + 'p/kWh. Assumes this power draw throughout that time.';
    document.getElementById('cost-rounding').textContent = daily > 0 && daily < 0.005 ? 'Less than half a penny per day; pound amounts are rounded to the nearest penny.' : 'Pound amounts are rounded to the nearest penny.';
    return true;
  }
  form.addEventListener('submit', event => { event.preventDefault(); if (!calculate()) form.reportValidity(); });
  form.addEventListener('input', calculate);
  document.querySelectorAll('[data-cost-watts]').forEach(button => button.addEventListener('click', () => {
    fields[0].value = button.dataset.costWatts;
    fields[1].value = button.dataset.costHours;
    calculate();
  }));
  share.addEventListener('click', async () => {
    if (!calculate()) return;
    const link = new URL(location.pathname, location.origin);
    fields.forEach((field, i) => link.searchParams.set(field.id, String(values[i])));
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(link.href);
      status.textContent = 'Link copied. It includes the three numbers above.';
    } catch {
      fallback.value = link.href;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = 'Copy the selected link to share these numbers.';
    }
  });
  document.getElementById('cost-print').addEventListener('click', () => { if (calculate()) window.print(); });
  calculate();
})();
