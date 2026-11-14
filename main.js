(function () {
  var PHONE = '+15706776103';

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Estimate form
  var form = document.getElementById('estimateForm');
  var errorEl = document.getElementById('formError');
  var done = document.getElementById('formDone');
  var doneMsg = document.getElementById('formDoneMsg');
  var submitBtn = form.querySelector('button[type="submit"]');

  function collect() {
    var fd = new FormData(form);
    return {
      name: (fd.get('name') || '').trim(),
      phone: (fd.get('phone') || '').trim(),
      address: (fd.get('address') || '').trim(),
      services: fd.getAll('services'),
      details: (fd.get('details') || '').trim()
    };
  }

  function validate(d) {
    var missing = [];
    [['f-name', d.name, 'your name'],
     ['f-phone', d.phone.replace(/\D/g, '').length >= 10 ? d.phone : '', 'a phone number with area code'],
     ['f-address', d.address, 'an address or town']].forEach(function (f) {
      var el = document.getElementById(f[0]);
      el.setAttribute('aria-invalid', f[1] ? 'false' : 'true');
      if (!f[1]) missing.push(f[2]);
    });
    return missing;
  }

  function smsBody(d) {
    return 'Estimate request from website\n' +
      'Name: ' + d.name + '\nPhone: ' + d.phone + '\nAddress: ' + d.address +
      (d.services.length ? '\nServices: ' + d.services.join(', ') : '') +
      (d.details ? '\nDetails: ' + d.details : '');
  }

  function showDone(msg) {
    if (msg) doneMsg.textContent = msg;
    done.hidden = false;
    done.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = collect();
    var missing = validate(d);
    if (missing.length) {
      errorEl.textContent = 'Add ' + missing.join(', ') + ' so we can get back to you.';
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;

    var endpoint = form.getAttribute('data-endpoint');
    if (!endpoint) {
      // No form backend configured: hand off to a pre-filled text message.
      window.location.href = 'sms:' + PHONE + '?&body=' + encodeURIComponent(smsBody(d));
      showDone('Your messages app should open with the request filled in. Hit send to reach us. If it didn’t open, call or text (570) 677-6103.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.assign({}, d, { services: d.services.join(', '), _subject: 'Estimate request: ' + d.name }))
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      form.reset();
      showDone();
    }).catch(function () {
      errorEl.textContent = 'The request didn’t go through. Call or text (570) 677-6103 and we’ll take it from there.';
      errorEl.hidden = false;
    }).then(function () {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send estimate request';
    });
  });
})();
