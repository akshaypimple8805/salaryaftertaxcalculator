/*!
 * SalaryAfterTaxCalculator - UI Controller
 * Wires Theme Toggle (satc_theme), Mobile Nav, Start CTA, Language Switcher,
 * Mobile Sticky Summary Bar, Multi-Country Salary Calculator (US/UK/CA/AU),
 * Gross-to-Net & Net-to-Gross Reverse Solver, Hourly/Bonus/Overtime Split Tools,
 * Cross-Tool Profile Sync (satc_profile_v1), Export/Copy/Print, and Contact Form.
 */
(function () {
  'use strict';

  var THEME_KEY = 'satc_theme';
  var PROFILE_KEY = 'satc_profile_v1';
  var I18N = {};
  try {
    var i18nNode = document.getElementById('i18n-data');
    if (i18nNode) I18N = JSON.parse(i18nNode.textContent || '{}');
  } catch (e) {}
  function tx(k, fb) {
    return (I18N && I18N[k]) ? I18N[k] : fb;
  }
  var CURRENCY_PREFIX = {
    us: '$',
    uk: '£',
    ca: 'CA$',
    au: 'A$'
  };

  var FREQ_META = {
    annual: { key: 'annual', div: 1, label: 'Annual', shortLabel: '/yr' },
    '1': { key: 'annual', div: 1, label: 'Annual', shortLabel: '/yr' },
    monthly: { key: 'monthly', div: 12, label: 'Monthly', shortLabel: '/mo' },
    '12': { key: 'monthly', div: 12, label: 'Monthly', shortLabel: '/mo' },
    semimonthly: { key: 'semimonthly', div: 24, label: 'Semi-Monthly', shortLabel: '/semi-mo' },
    'semi-monthly': { key: 'semimonthly', div: 24, label: 'Semi-Monthly', shortLabel: '/semi-mo' },
    '24': { key: 'semimonthly', div: 24, label: 'Semi-Monthly', shortLabel: '/semi-mo' },
    biweekly: { key: 'biweekly', div: 26, label: 'Bi-Weekly', shortLabel: '/2 wks' },
    'bi-weekly': { key: 'biweekly', div: 26, label: 'Bi-Weekly', shortLabel: '/2 wks' },
    '26': { key: 'biweekly', div: 26, label: 'Bi-Weekly', shortLabel: '/2 wks' },
    weekly: { key: 'weekly', div: 52, label: 'Weekly', shortLabel: '/wk' },
    '52': { key: 'weekly', div: 52, label: 'Weekly', shortLabel: '/wk' },
    hourly: { key: 'hourly', div: 2080, label: 'Hourly', shortLabel: '/hr' },
    '2080': { key: 'hourly', div: 2080, label: 'Hourly', shortLabel: '/hr' }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function numVal(id, fallback) {
    var el = $(id);
    if (!el) return fallback || 0;
    var n = parseFloat(el.value);
    return isFinite(n) && !isNaN(n) ? Math.max(0, n) : (fallback || 0);
  }

  function strVal(id, fallback) {
    var el = $(id);
    return el && el.value ? el.value : (fallback || '');
  }

  function boolVal(id, fallback) {
    var el = $(id);
    if (!el) return Boolean(fallback);
    if (el.type === 'checkbox') return el.checked;
    var v = String(el.value || '').toLowerCase();
    return v === 'true' || v === '1' || v === 'yes' || v === 'on';
  }

  function setText(id, text) {
    var el = $(id);
    if (el) el.textContent = text;
  }

  function setHtml(id, html) {
    var el = $(id);
    if (el) el.innerHTML = html;
  }

  function getTableColCount(tbodyId, defaultCols) {
    var tbody = $(tbodyId);
    if (!tbody) return defaultCols;
    var table = tbody.closest('table');
    if (!table) return defaultCols;
    var ths = table.querySelectorAll('thead th');
    return ths && ths.length ? ths.length : defaultCols;
  }

  function updateStickyBar(valText, subText) {
    var valEl = $('mobile-tax-val') || $('mobile-sticky-val');
    var subEl = $('mobile-tax-sub') || $('mobile-sticky-sub');
    if (valEl) valEl.textContent = valText;
    if (subEl) subEl.textContent = subText;
    if (!valEl && !subEl) {
      var bar = $('mobile-sticky-bar');
      var sum = bar ? bar.querySelector('.mobile-sticky-summary') : null;
      if (sum) {
        sum.innerHTML = '<strong>' + escapeHtml(valText) + '</strong><span>' + escapeHtml(subText) + '</span>';
      }
    }
  }

  function saveSharedProfile(patch) {
    try {
      var cur = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      var keys = Object.keys(patch);
      for (var i = 0; i < keys.length; i++) {
        cur[keys[i]] = patch[keys[i]];
      }
      cur.ts = Date.now();
      localStorage.setItem(PROFILE_KEY, JSON.stringify(cur));
    } catch (e) {
      // Ignore storage failure
    }
  }

  function loadSharedProfile() {
    try {
      var raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts || Date.now() - parsed.ts > 86400000) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function fmtMoney(amount, country) {
    var sym = CURRENCY_PREFIX[country || 'us'] || '$';
    var n = Number(amount) || 0;
    var sign = n < 0 ? '-' : '';
    var absVal = Math.abs(Math.round(n));
    return sign + sym + absVal.toLocaleString('en-US');
  }

  function fmtMoneyExact(amount, country) {
    var sym = CURRENCY_PREFIX[country || 'us'] || '$';
    var n = Number(amount) || 0;
    var sign = n < 0 ? '-' : '';
    var absVal = Math.abs(n);
    return sign + sym + absVal.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function fmtPct(pct) {
    var n = Number(pct) || 0;
    return n.toFixed(1) + '%';
  }

  function copyToClipboard(text, onDone) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onDone, function () {
        fallbackCopy(text, onDone);
      });
    } else {
      fallbackCopy(text, onDone);
    }
  }

  function fallbackCopy(text, onDone) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      // Ignore copy failure
    }
    document.body.removeChild(ta);
    if (onDone) onDone();
  }

  // 1. Mobile Hamburger Menu
  function initMobileNav() {
    var btn = $('nav-toggle');
    var nav = $('primary-nav');
    if (!btn || !nav) return;

    btn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    var links = nav.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function () {
        nav.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
      });
    }
  }

  // 1b. Header Start Jump CTA (#calculator)
  function initStartButton() {
    var ctas = document.querySelectorAll('.start-cta, .mobile-sticky-btn');
    for (var i = 0; i < ctas.length; i++) {
      ctas[i].addEventListener('click', function (e) {
        var href = this.getAttribute('href') || '';
        if (href === '#calculator' || href === '#result-panel') {
          var target = $(href.slice(1));
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (href === '#calculator') {
              var firstInput = $('sal-amount') || $('h-wage') || $('b-salary') || $('o-wage');
              if (firstInput && firstInput.focus) {
                setTimeout(function () {
                  try {
                    firstInput.focus({ preventScroll: true });
                  } catch (err) {
                    // Ignore focus error
                  }
                }, 350);
              }
            }
          }
        }
      });
    }
  }

  // 2. Theme Toggle (Light default, Dark secondary)
  function initTheme() {
    var saved = 'day';
    try {
      var stored = localStorage.getItem(THEME_KEY);
      if (stored === 'dark' || stored === 'day') saved = stored;
    } catch (e) {
      saved = 'day';
    }

    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      var sun = $('icon-sun');
      var moon = $('icon-moon');
      if (sun) sun.toggleAttribute('hidden', theme !== 'dark');
      if (moon) moon.toggleAttribute('hidden', theme === 'dark');
      var btn = $('theme-toggle');
      if (btn) {
        btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
        btn.setAttribute('title', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
      }
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (e) {
        // Ignore storage error
      }
    }

    applyTheme(saved);

    var toggleBtn = $('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') || 'day';
        applyTheme(cur === 'dark' ? 'day' : 'dark');
      });
    }
  }

  // 3. Language Switcher
  function initLangSwitcher() {
    var sel = $('lang-switcher');
    if (!sel) return;

    var parts = (window.location.pathname || '/').split('/').filter(Boolean);
    if (parts.length > 0) {
      var maybeCode = parts[0];
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === maybeCode) {
          sel.value = maybeCode;
          break;
        }
      }
    }

    sel.addEventListener('change', function () {
      var code = sel.value || 'en';
      window.location.href = code === 'en' ? '/' : '/' + encodeURIComponent(code) + '/';
    });
  }

  // 4. Service Worker Registration
  function initServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('/sw.js').catch(function () {});
      });
    }
  }

  // 5. Homepage Multi-Country Salary Calculator (US / UK / CA / AU)
  function initHomeCalculator(engine) {
    var country = 'us';
    var activeTab = document.querySelector('.tab-btn[data-country].active') ||
      document.querySelector('[data-country].active');
    if (activeTab && activeTab.getAttribute('data-country')) {
      country = activeTab.getAttribute('data-country');
    }

    var stateSelect = $('sal-state');
    var statusSelect = $('sal-status');
    var localSelect = $('sal-local');
    var localCustomWrap = $('sal-local-custom-wrap');
    var hoursWrap = $('sal-hours-wrap');
    var ukLoanSelect = $('sal-uk-loan');
    var rothInput = $('sal-roth-401k');
    var hsaInput = $('sal-hsa');
    var healthInput = $('sal-health');
    var k401Input = $('sal-401k-pct');
    var k401TypeSelect = $('sal-401k-type');
    var extraWhInput = $('sal-extra-wh');
    var amountInput = $('sal-amount');

    var usStateHtml = stateSelect ? stateSelect.innerHTML : '';
    var lastUsState = stateSelect ? (stateSelect.value || 'CA') : 'CA';
    var lastCaProv = 'ON';

    var amountField = amountInput ? amountInput.closest('.field') : null;
    var stateField = stateSelect ? stateSelect.closest('.field') : null;
    var statusField = statusSelect ? statusSelect.closest('.field') : null;
    var localField = localSelect ? localSelect.closest('.field') : null;
    var ukLoanField = ukLoanSelect ? ukLoanSelect.closest('.field') : null;
    var rothField = rothInput ? rothInput.closest('.field') : null;
    var hsaField = hsaInput ? hsaInput.closest('.field') : null;
    var healthField = healthInput ? healthInput.closest('.field') : null;
    var k401Field = k401Input ? k401Input.closest('.field') : null;
    var extraWhField = extraWhInput ? extraWhInput.closest('.field') : null;

    var amountLabel = amountField ? amountField.querySelector('label') : null;
    var amountHint = amountField ? amountField.querySelector('small, .field-hint') : null;
    var stateLabel = stateField ? stateField.querySelector('label') : null;
    var k401Label = k401Field ? k401Field.querySelector('label') : null;
    var k401Hint = k401Field ? k401Field.querySelector('small, .field-hint') : null;
    var k401TypeField = k401TypeSelect ? k401TypeSelect.closest('.field') : null;
    var k401TypeLabel = k401TypeField ? k401TypeField.querySelector('label') : null;
    var k401AmtOpt = k401TypeSelect
      ? (k401TypeSelect.querySelector('option[value="usd"]') ||
        k401TypeSelect.querySelector('option[value="amt"]') ||
        (k401TypeSelect.options ? k401TypeSelect.options[1] : null))
      : null;
    var extraWhLabel = extraWhField ? extraWhField.querySelector('label') : null;
    var advBtnLabel = $('toggle-advanced') ? $('toggle-advanced').querySelector('span') : null;

    var presetBtns = document.querySelectorAll('.preset-btn');
    var origPresets = [];
    for (var pb = 0; pb < presetBtns.length; pb++) {
      origPresets.push(presetBtns[pb].textContent);
    }

    // Snapshot localized SSR US labels on load BEFORE applying COUNTRY_UI
    var origUs = {
      amountLabel: amountLabel ? amountLabel.textContent : 'Annual Gross Salary ($)',
      amountHint: amountHint ? amountHint.textContent : '',
      stateLabel: stateLabel ? stateLabel.textContent : 'State',
      k401Label: k401Label ? k401Label.textContent : '401(k) Contribution',
      k401Hint: k401Hint ? k401Hint.textContent : '',
      k401TypeLabel: k401TypeLabel ? k401TypeLabel.textContent : 'Contribution Type',
      k401AmtOpt: k401AmtOpt ? k401AmtOpt.textContent : '$ Annual',
      extraWhLabel: extraWhLabel ? extraWhLabel.textContent : 'Extra Federal Withholding ($/yr)',
      advToggle: advBtnLabel ? advBtnLabel.textContent : 'Pre-Tax Deductions & Extra Withholding',
      ficaTitle: $('kpi-fica-title') ? $('kpi-fica-title').textContent : 'FICA Payroll Tax',
      legNet: $('leg-net-text') ? $('leg-net-text').textContent : 'Take-Home Pay',
      legFed: $('leg-fed-text') ? $('leg-fed-text').textContent : 'Federal Tax',
      legFica: $('leg-fica-text') ? $('leg-fica-text').textContent : 'FICA (SS + Med)',
      legState: $('leg-state-text') ? $('leg-state-text').textContent : 'State & Local Tax'
    };

    var COUNTRY_UI = {
      uk: {
        amountLabelAnnualG2N: 'Annual Gross Salary (£)',
        amountLabelHourlyG2N: 'Hourly Wage (£)',
        amountLabelAnnualN2G: 'Target Net Annual Pay (£)',
        amountLabelHourlyN2G: 'Target Net Hourly Wage (£)',
        amountHint: 'HMRC 2026/27 PAYE Income Tax, Class 1 NIC & Student Loan',
        k401Label: 'Workplace Pension Contribution',
        k401Hint: 'Reduces Income Tax and £100k Personal Allowance taper',
        k401TypeLabel: 'Pension Entry Type',
        k401AmtOpt: '£ Annual',
        extraWhLabel: 'Extra Tax Withholding (£/yr)',
        advToggle: 'Pension, Student Loan & Extra Tax',
        ficaTitle: 'Class 1 National Insurance',
        legFed: 'UK Income Tax',
        legFica: 'Class 1 NIC'
      },
      ca: {
        amountLabelAnnualG2N: 'Annual Gross Salary (CA$)',
        amountLabelHourlyG2N: 'Hourly Wage (CA$)',
        amountLabelAnnualN2G: 'Target Net Annual Pay (CA$)',
        amountLabelHourlyN2G: 'Target Net Hourly Wage (CA$)',
        amountHint: 'CRA 2026 Federal (14% base), Provincial Tax, CPP/CPP2 & EI',
        stateLabel: 'Province / Territory',
        k401Label: 'RRSP Contribution',
        k401Hint: 'Pre-tax RRSP lowers Federal & Provincial taxable income',
        k401TypeLabel: 'RRSP Entry Type',
        k401AmtOpt: 'CA$ Annual',
        extraWhLabel: 'Extra Tax Withholding (CA$/yr)',
        advToggle: 'RRSP & Extra Tax Withholding',
        ficaTitle: 'CPP, CPP2 & EI Payroll',
        legFed: 'Federal Tax',
        legFica: 'CPP & EI',
        legState: 'Provincial Tax'
      },
      au: {
        amountLabelAnnualG2N: 'Annual Gross Salary (A$)',
        amountLabelHourlyG2N: 'Hourly Wage (A$)',
        amountLabelAnnualN2G: 'Target Net Annual Pay (A$)',
        amountLabelHourlyN2G: 'Target Net Hourly Wage (A$)',
        amountHint: 'ATO 2026-27 Stage 3 Brackets, LITO & 2% Medicare Levy',
        k401Label: 'Salary Sacrifice (Super)',
        k401Hint: 'Pre-tax concessional super reduces ATO taxable income',
        k401TypeLabel: 'Super Entry Type',
        k401AmtOpt: 'A$ Annual',
        extraWhLabel: 'Extra PAYG Withholding (A$/yr)',
        advToggle: 'Salary Sacrifice & Extra Withholding',
        ficaTitle: 'Medicare Levy (2%)',
        legFed: 'ATO Income Tax',
        legFica: 'Medicare Levy'
      }
    };

    var lastResult = null;
    var lastRows = [];

    function updateDynamicAmountLabel() {
      var inputMode = strVal('sal-input-mode', 'annual').toLowerCase();
      var dirMode = strVal('sal-dir-mode', 'g2n').toLowerCase();
      var sym = CURRENCY_PREFIX[country] || '$';
      var isHourly = inputMode === 'hourly';
      var isN2G = dirMode === 'n2g';

      if (hoursWrap) hoursWrap.toggleAttribute('hidden', !isHourly);

      if (!amountLabel) return;
      if (country === 'us') {
        if (!isHourly && !isN2G) {
          amountLabel.textContent = origUs.amountLabel;
        } else if (isHourly && !isN2G) {
          amountLabel.textContent = 'Hourly Gross Wage (' + sym + '/hr)';
        } else if (!isHourly && isN2G) {
          amountLabel.textContent = 'Target Net Annual Take-Home (' + sym + ')';
        } else {
          amountLabel.textContent = 'Target Net Hourly Take-Home (' + sym + '/hr)';
        }
      } else {
        var meta = COUNTRY_UI[country];
        if (!isHourly && !isN2G) amountLabel.textContent = meta.amountLabelAnnualG2N;
        else if (isHourly && !isN2G) amountLabel.textContent = meta.amountLabelHourlyG2N;
        else if (!isHourly && isN2G) amountLabel.textContent = meta.amountLabelAnnualN2G;
        else amountLabel.textContent = meta.amountLabelHourlyN2G;
      }
    }

    function syncPresetLabels(nextCountry) {
      var sym = CURRENCY_PREFIX[nextCountry] || '$';
      for (var i = 0; i < presetBtns.length; i++) {
        if (nextCountry === 'us') {
          presetBtns[i].textContent = origPresets[i];
        } else {
          var rawText = origPresets[i] || '';
          if (rawText.indexOf('$') !== -1) {
            presetBtns[i].textContent = rawText.replace(/\$/g, sym);
          } else {
            var valNum = parseFloat(
              presetBtns[i].getAttribute('data-amount') ||
              presetBtns[i].getAttribute('data-gross') ||
              '50000'
            );
            var shortNum = valNum >= 1000 ? Math.round(valNum / 1000) + 'k' : String(valNum);
            presetBtns[i].textContent = sym + shortNum;
          }
        }
      }
    }

    function syncCountryControls(nextCountry) {
      country = nextCountry;
      var tabs = document.querySelectorAll('[data-country]');
      for (var i = 0; i < tabs.length; i++) {
        var isMatch = tabs[i].getAttribute('data-country') === country;
        tabs[i].classList.toggle('active', isMatch);
        tabs[i].setAttribute('aria-selected', isMatch ? 'true' : 'false');
      }

      if (stateSelect) {
        if (country === 'us') {
          if (usStateHtml) stateSelect.innerHTML = usStateHtml;
          stateSelect.value = lastUsState;
          if (stateLabel) stateLabel.textContent = origUs.stateLabel;
          if (stateField) stateField.removeAttribute('hidden');
        } else if (country === 'ca') {
          var provs = engine.CA_PROVINCES_2026 || {};
          var opts = '';
          var keys = Object.keys(provs);
          for (var k = 0; k < keys.length; k++) {
            var code = keys[k];
            opts += '<option value="' + escapeHtml(code) + '">' + escapeHtml(code + ' - ' + provs[code].name) + '</option>';
          }
          stateSelect.innerHTML = opts;
          stateSelect.value = lastCaProv;
          if (stateLabel) stateLabel.textContent = COUNTRY_UI.ca.stateLabel;
          if (stateField) stateField.removeAttribute('hidden');
        } else {
          if (stateField) stateField.setAttribute('hidden', '');
        }
      }

      // Hide US-only controls on non-US tabs; show UK Student Loan ONLY on UK tab
      if (statusField) statusField.toggleAttribute('hidden', country !== 'us');
      if (localField) localField.toggleAttribute('hidden', country !== 'us');
      if (localCustomWrap) {
        var showCustomLocal = country === 'us' && strVal('sal-local', 'none').toLowerCase() === 'custom';
        localCustomWrap.toggleAttribute('hidden', !showCustomLocal);
      }
      if (rothField) rothField.toggleAttribute('hidden', country !== 'us');
      if (hsaField) hsaField.toggleAttribute('hidden', country !== 'us');
      if (healthField) healthField.toggleAttribute('hidden', country !== 'us');
      if (ukLoanField) ukLoanField.toggleAttribute('hidden', country !== 'uk');
      if ($('bar-state-legend')) $('bar-state-legend').toggleAttribute('hidden', country === 'uk' || country === 'au');

      var meta = COUNTRY_UI[country];
      if (!meta) {
        if (amountHint) amountHint.textContent = origUs.amountHint;
        if (k401Label) k401Label.textContent = origUs.k401Label;
        if (k401Hint) k401Hint.textContent = origUs.k401Hint;
        if (k401TypeLabel) k401TypeLabel.textContent = origUs.k401TypeLabel;
        if (k401AmtOpt) k401AmtOpt.textContent = origUs.k401AmtOpt;
        if (extraWhLabel) extraWhLabel.textContent = origUs.extraWhLabel;
        if (advBtnLabel) advBtnLabel.textContent = origUs.advToggle;
        if ($('kpi-fica-title')) $('kpi-fica-title').textContent = origUs.ficaTitle;
        if ($('leg-net-text')) $('leg-net-text').textContent = origUs.legNet;
        if ($('leg-fed-text')) $('leg-fed-text').textContent = origUs.legFed;
        if ($('leg-fica-text')) $('leg-fica-text').textContent = origUs.legFica;
        if ($('leg-state-text')) $('leg-state-text').textContent = origUs.legState;
      } else {
        if (amountHint) amountHint.textContent = meta.amountHint;
        if (k401Label) k401Label.textContent = meta.k401Label;
        if (k401Hint) k401Hint.textContent = meta.k401Hint;
        if (k401TypeLabel) k401TypeLabel.textContent = meta.k401TypeLabel;
        if (k401AmtOpt) k401AmtOpt.textContent = meta.k401AmtOpt;
        if (extraWhLabel) extraWhLabel.textContent = meta.extraWhLabel;
        if (advBtnLabel) advBtnLabel.textContent = meta.advToggle;
        if ($('kpi-fica-title')) $('kpi-fica-title').textContent = meta.ficaTitle;
        if ($('leg-fed-text')) $('leg-fed-text').textContent = meta.legFed;
        if ($('leg-fica-text')) $('leg-fica-text').textContent = meta.legFica;
        if (meta.legState && $('leg-state-text')) {
          $('leg-state-text').textContent = meta.legState;
        }
      }

      syncPresetLabels(country);
      updateDynamicAmountLabel();
    }

    function buildWorksheetRows(res, dirMode) {
      var c = res.country;
      var rows = [];
      if (dirMode === 'n2g') {
        rows.push(['Target Net Annual Pay', fmtMoneyExact(res.targetNetAnnual != null ? res.targetNetAnnual : res.netAnnual, c)]);
        rows.push(['Required Gross Annual Salary', fmtMoneyExact(res.grossAnnual, c)]);
      } else {
        rows.push([tx('ws_r1', 'Gross Annual Salary'), fmtMoneyExact(res.grossAnnual, c)]);
      }

      if (c === 'us') {
        if (res.k401 > 0) rows.push(['Pre-Tax 401(k) Contribution' + (res.k401Capped ? ' (Capped at $24,500)' : ''), '-' + fmtMoneyExact(res.k401, c)]);
        if (res.hsa > 0) rows.push(['Pre-Tax HSA (Sec. 125)' + (res.hsaCapped ? ' (IRS Capped)' : ''), '-' + fmtMoneyExact(res.hsa, c)]);
        if (res.health > 0) rows.push(['Health / Dental / Vision (Sec. 125)', '-' + fmtMoneyExact(res.health, c)]);
        rows.push([tx('ws_r2', 'Adjusted Gross Income (AGI)'), fmtMoneyExact(res.agi, c)]);
        rows.push([tx('ws_r3', '2026 Standard Deduction (' + res.filingStatus.toUpperCase() + ')').replace('(SINGLE)', '(' + res.filingStatus.toUpperCase() + ')'), '-' + fmtMoneyExact(res.stdDeduction, c)]);
        rows.push([tx('ws_r4', 'Federal Taxable Income'), fmtMoneyExact(res.fedTaxable, c)]);
        rows.push([tx('ws_r5', 'Federal Income Tax (10% - 37%)'), '-' + fmtMoneyExact(res.fedTax, c)]);
        rows.push([tx('ws_r6', 'Social Security (6.2% up to $184,500)'), '-' + fmtMoneyExact(res.ssTax, c)]);
        rows.push([tx('ws_r7', 'Medicare (1.45% + 0.9% Addl)'), '-' + fmtMoneyExact(res.medicareTax + res.addMedicareTax, c)]);
        rows.push([tx('ws_r8', 'State Income Tax (' + res.stateCode + ')').replace('(CA)', '(' + res.stateCode + ')'), '-' + fmtMoneyExact(res.stateTax, c)]);
        if (res.localTax > 0) rows.push(['Local City Tax (' + res.localPreset.toUpperCase() + ')', '-' + fmtMoneyExact(res.localTax, c)]);
        if (res.stateQuirkNote) rows.push(['State Pre-Tax Rule Note', res.stateQuirkNote]);
        if (res.roth401k > 0) rows.push(['Post-Tax Roth 401(k)', '-' + fmtMoneyExact(res.roth401k, c)]);
      } else if (c === 'uk') {
        if (res.pension > 0) rows.push(['Workplace Pension Contribution', '-' + fmtMoneyExact(res.pension, c)]);
        rows.push(['Personal Allowance (2026/27)', fmtMoneyExact(res.personalAllowance, c)]);
        rows.push(['Taxable Income', fmtMoneyExact(res.taxableIncome, c)]);
        rows.push(['UK Income Tax (20% / 40% / 45%)', '-' + fmtMoneyExact(res.incomeTax, c)]);
        rows.push(['Employee Class 1 NIC (8% / 2%)', '-' + fmtMoneyExact(res.nicTotal, c)]);
        if (res.studentLoan > 0) rows.push(['Student Loan (' + res.studentLoanPlan.toUpperCase() + ')', '-' + fmtMoneyExact(res.studentLoan, c)]);
      } else if (c === 'ca') {
        if (res.rrsp > 0) rows.push(['Pre-Tax RRSP Contribution', '-' + fmtMoneyExact(res.rrsp, c)]);
        rows.push(['Basic Personal Amount (2026)', fmtMoneyExact(res.bpa, c)]);
        rows.push(['Federal Income Tax (14% - 33%)', '-' + fmtMoneyExact(res.fedTax, c)]);
        rows.push(['Provincial Tax (' + res.province + ')', '-' + fmtMoneyExact(res.provTax, c)]);
        rows.push(['CPP (5.95%) + CPP2 (4.00%)', '-' + fmtMoneyExact(res.cppTotal, c)]);
        rows.push(['Employment Insurance (EI 1.63%)', '-' + fmtMoneyExact(res.ei, c)]);
      } else if (c === 'au') {
        if (res.salarySacrifice > 0) rows.push(['Salary Sacrifice (Super)', '-' + fmtMoneyExact(res.salarySacrifice, c)]);
        rows.push(['ATO Taxable Income (2026-27)', fmtMoneyExact(res.taxableIncome, c)]);
        if (res.lito > 0) rows.push(['Low Income Tax Offset (LITO)', '+' + fmtMoneyExact(res.lito, c)]);
        rows.push(['Australian Income Tax (0% - 45%)', '-' + fmtMoneyExact(res.incomeTax, c)]);
        rows.push(['Medicare Levy (2%)', '-' + fmtMoneyExact(res.medicareLevy, c)]);
      }

      if (res.extraWithholding > 0) {
        rows.push(['Extra Tax Withholding', '-' + fmtMoneyExact(res.extraWithholding, c)]);
      }
      rows.push([tx('ws_r9', 'Total Taxes & Statutory Payroll'), '-' + fmtMoneyExact(res.totalTax, c)]);
      rows.push([tx('ws_r10', 'Effective Tax Rate'), fmtPct(res.effectiveRate)]);
      rows.push([tx('ws_r11', 'Net Annual Take-Home Pay'), fmtMoneyExact(res.netAnnual, c)]);
      return rows;
    }

    function recalculateHome(persistUserEdit) {
      var inputMode = strVal('sal-input-mode', 'annual').toLowerCase();
      var dirMode = strVal('sal-dir-mode', 'g2n').toLowerCase();
      var rawAmount = numVal('sal-amount', 75000);
      var hoursPerWeek = Math.max(1, numVal('sal-hours-wk', 40));
      var freqRaw = strVal('sal-freq', 'biweekly').toLowerCase();
      var freqMeta = FREQ_META[freqRaw] || FREQ_META.biweekly;
      var freqDiv = freqMeta.key === 'hourly' && inputMode === 'hourly'
        ? (hoursPerWeek * 52)
        : freqMeta.div;

      var status = strVal('sal-status', 'single');
      var region = strVal('sal-state', country === 'ca' ? 'ON' : 'CA');
      var localPreset = strVal('sal-local', 'none').toLowerCase();
      var localCustomPct = numVal('sal-local-custom', 0);

      if (localCustomWrap) {
        localCustomWrap.toggleAttribute('hidden', !(country === 'us' && localPreset === 'custom'));
      }

      if (country === 'us' && region) lastUsState = region;
      if (country === 'ca' && region) lastCaProv = region;

      var k401Val = numVal('sal-401k-pct', 0);
      var k401TypeRaw = (strVal('sal-401k-type', 'pct') || 'pct').toLowerCase();
      var k401Type = (k401TypeRaw === 'usd' || k401TypeRaw === '$' || k401TypeRaw === 'amount') ? 'usd' : 'pct';
      var roth401k = numVal('sal-roth-401k', 0);
      var hsaAnnual = numVal('sal-hsa', 0);
      var healthAnnual = numVal('sal-health', 0);
      var ukLoan = strVal('sal-uk-loan', 'none');
      var extraRaw = numVal('sal-extra-wh', 0);
      var extraIsPerCheck = extraWhLabel && /paycheck|period|check/i.test(extraWhLabel.textContent || '');
      var extraWithholding = extraIsPerCheck ? (extraRaw * (freqMeta.key === 'hourly' ? 52 : freqMeta.div)) : extraRaw;

      var annualInputAmount = inputMode === 'hourly' ? (rawAmount * hoursPerWeek * 52) : rawAmount;

      var params = {
        inputMode: inputMode,
        grossAnnual: annualInputAmount,
        hourlyWage: inputMode === 'hourly' ? rawAmount : undefined,
        hoursPerWeek: hoursPerWeek,
        weeksPerYear: 52,
        filingStatus: status,
        stateCode: region,
        province: region,
        localTaxPreset: localPreset,
        localCustomPct: localCustomPct,
        k401Value: k401Val,
        k401Type: k401Type,
        roth401k: roth401k,
        hsaAnnual: hsaAnnual,
        healthAnnual: healthAnnual,
        studentLoanPlan: ukLoan,
        extraWithholding: extraWithholding
      };

      var res;
      if (dirMode === 'n2g') {
        if (country === 'uk') res = engine.solveUKNetToGross(annualInputAmount, params);
        else if (country === 'ca') res = engine.solveCANetToGross(annualInputAmount, params);
        else if (country === 'au') res = engine.solveAUNetToGross(annualInputAmount, params);
        else res = engine.solveUSNetToGross(annualInputAmount, params);
      } else {
        if (country === 'uk') res = engine.calcUKSalary(params);
        else if (country === 'ca') res = engine.calcCASalary(params);
        else if (country === 'au') res = engine.calcAUSalary(params);
        else res = engine.calcUSSalary(params);
      }

      lastResult = res;
      lastRows = buildWorksheetRows(res, dirMode);

      if (persistUserEdit && country === 'us') {
        saveSharedProfile({
          grossAnnual: Math.round(res.grossAnnual),
          hourlyWage: +(res.grossAnnual / 2080).toFixed(2),
          status: status,
          state: region,
          k401Pct: k401Type === 'pct' ? k401Val : 0
        });
      }

      var c = res.country;
      var netPeriod = res.netAnnual / freqDiv;
      var taxPeriod = res.totalTax / freqDiv;

      setText('res-net-period', fmtMoneyExact(netPeriod, c) + ' ' + freqMeta.shortLabel);
      setText(
        'res-net-annual',
        dirMode === 'n2g'
          ? (tx('lbl_req_gross', 'Req. Gross:') + ' ' + fmtMoney(res.grossAnnual, c) + '/yr | ' + fmtMoney(res.netAnnual, c))
          : (tx('lbl_annual_net', 'Annual Net:') + ' ' + fmtMoney(res.netAnnual, c))
      );
      setText('res-tax-period', fmtMoneyExact(taxPeriod, c) + ' ' + freqMeta.shortLabel);
      setText('res-eff-rate', fmtPct(res.effectiveRate) + ' ' + tx('lbl_effective', 'effective'));
      setText('res-fica-annual', fmtMoney(res.ficaTotal, c));
      setText('res-net-hourly', fmtMoneyExact(res.periods.hourly.net, c) + '/hr');

      var incomeSub = $('kpi-income-sub');
      if (incomeSub) {
        if (c === 'uk') {
          incomeSub.innerHTML = escapeHtml(tx('lbl_income_tax', 'Income Tax:')) + ' <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.incomeTax, c)) + '</strong>' +
            (res.studentLoan > 0 ? ' | Loan: <strong>' + escapeHtml(fmtMoney(res.studentLoan, c)) + '</strong>' : '');
        } else if (c === 'au') {
          incomeSub.innerHTML = escapeHtml(tx('lbl_income_tax', 'Income Tax:')) + ' <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.incomeTax, c)) + '</strong>';
        } else if (c === 'ca') {
          incomeSub.innerHTML = escapeHtml(tx('lbl_fed', 'Federal:')) + ' <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.fedTax, c)) + '</strong> | ' + escapeHtml(tx('lbl_prov', 'Prov:')) + ' <strong id="res-state-tax">' +
            escapeHtml(fmtMoney(res.provTax, c)) + '</strong>';
        } else {
          var stAndLocal = res.stateTax + res.localTax;
          incomeSub.innerHTML = escapeHtml(tx('lbl_fed', 'Federal:')) + ' <strong id="res-fed-tax">' +
            escapeHtml(fmtMoney(res.fedTax, c)) + '</strong> | ' + escapeHtml(tx('lbl_state_local', 'State/Local:')) + ' <strong id="res-state-tax">' +
            escapeHtml(fmtMoney(stAndLocal, c)) + '</strong>';
        }
      } else {
        setText('res-fed-tax', fmtMoney(res.fedTax, c));
        setText('res-state-tax', fmtMoney(res.stateTax + (res.localTax || 0), c));
      }

      updateStickyBar(
        (dirMode === 'n2g' ? tx('lbl_req_gross', 'Req. Gross:') + ' ' + fmtMoney(res.grossAnnual, c) : tx('mob_take_home', 'Take-Home:') + ' ' + fmtMoneyExact(netPeriod, c) + freqMeta.shortLabel),
        tx('lbl_annual_net', 'Annual Net:') + ' ' + fmtMoney(res.netAnnual, c) + ' | ' + tx('mob_eff_tax', 'Eff. Tax:') + ' ' + fmtPct(res.effectiveRate)
      );

      // Stacked distribution bar
      var denom = res.grossAnnual > 0 ? res.grossAnnual : 1;
      var netW = res.grossAnnual > 0 ? (res.netAnnual / denom) * 100 : 100;
      var fedW = res.grossAnnual > 0 ? (res.fedTax / denom) * 100 : 0;
      var ficaW = res.grossAnnual > 0 ? (res.ficaTotal / denom) * 100 : 0;
      var stTotal = (res.stateTax || 0) + (res.localTax || 0) + (res.studentLoan || 0);
      var stW = res.grossAnnual > 0 ? (stTotal / denom) * 100 : 0;

      if ($('bar-net')) $('bar-net').style.width = Math.max(0, netW).toFixed(2) + '%';
      if ($('bar-fed')) $('bar-fed').style.width = Math.max(0, fedW).toFixed(2) + '%';
      if ($('bar-fica')) $('bar-fica').style.width = Math.max(0, ficaW).toFixed(2) + '%';
      if ($('bar-state')) $('bar-state').style.width = Math.max(0, stW).toFixed(2) + '%';

      // Frequency Breakdown Table (#freq-table-body)
      var freqCols = getTableColCount('freq-table-body', 4);
      var freqKeys = [
        ['annual', tx('freq_r1', 'Annual')],
        ['monthly', tx('freq_r2', 'Monthly')],
        ['semimonthly', tx('freq_r3', 'Semi-Monthly')],
        ['biweekly', tx('freq_r4', 'Bi-Weekly')],
        ['weekly', tx('freq_r5', 'Weekly')],
        ['hourly', tx('freq_r6', 'Hourly')]
      ];
      var fHtml = '';
      for (var fk = 0; fk < freqKeys.length; fk++) {
        var fKey = freqKeys[fk][0];
        var fLabel = freqKeys[fk][1];
        var pSlice = res.periods[fKey];
        var isActiveRow = fKey === freqMeta.key;
        fHtml += '<tr' + (isActiveRow ? ' class="row-highlight"' : '') + '><td>' + escapeHtml(fLabel) + '</td>' +
          '<td class="num">' + escapeHtml(fmtMoneyExact(pSlice.gross, c)) + '</td>';
        if (freqCols >= 5) {
          fHtml += '<td class="num">' + escapeHtml(fmtMoneyExact(pSlice.preTax + pSlice.roth, c)) + '</td>';
        }
        if (freqCols >= 4) {
          fHtml += '<td class="num">' + escapeHtml(fmtMoneyExact(pSlice.tax, c)) + '</td>';
        }
        fHtml += '<td class="num">' + escapeHtml(fmtMoneyExact(pSlice.net, c)) + '</td></tr>';
      }
      setHtml('freq-table-body', fHtml);

      // Worksheet Breakdown (#worksheet-body)
      var wHtml = '';
      for (var r = 0; r < lastRows.length; r++) {
        var isHi = lastRows[r][0] === tx('ws_r11', 'Net Annual Take-Home Pay') || lastRows[r][0] === 'Required Gross Annual Salary';
        wHtml += '<tr' + (isHi ? ' class="row-highlight"' : '') + '><td>' +
          escapeHtml(lastRows[r][0]) + '</td><td class="num">' +
          escapeHtml(lastRows[r][1]) + '</td></tr>';
      }
      setHtml('worksheet-body', wHtml);
    }

    // Wire country tabs
    var countryTabs = document.querySelectorAll('[data-country]');
    for (var t = 0; t < countryTabs.length; t++) {
      countryTabs[t].addEventListener('click', function () {
        var nextC = this.getAttribute('data-country');
        if (nextC) {
          syncCountryControls(nextC);
          recalculateHome(false);
        }
      });
    }

    // Wire presets: NEVER reset user's current Country or State!
    for (var p = 0; p < presetBtns.length; p++) {
      presetBtns[p].addEventListener('click', function () {
        var ds = this.dataset || {};
        for (var j = 0; j < presetBtns.length; j++) {
          presetBtns[j].classList.remove('active');
        }
        this.classList.add('active');

        if ($('sal-input-mode') && $('sal-input-mode').value !== 'annual') {
          $('sal-input-mode').value = 'annual';
          updateDynamicAmountLabel();
        }
        var rawPreset = ds.amount != null ? ds.amount : (ds.gross != null ? ds.gross : ds.val);
        if (rawPreset == null) {
          var m = (this.textContent || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k)?/i);
          if (m) rawPreset = String(parseFloat(m[1]) * (m[2] ? 1000 : 1));
        }
        if (rawPreset != null && $('sal-amount')) {
          $('sal-amount').value = rawPreset;
        }
        recalculateHome(true);
      });
    }

    // Auto-convert Annual <-> Hourly input value on Pay Basis switch
    var prevInputMode = strVal('sal-input-mode', 'annual').toLowerCase();
    var modeEl = $('sal-input-mode');
    if (modeEl) {
      modeEl.addEventListener('change', function () {
        var nextMode = strVal('sal-input-mode', 'annual').toLowerCase();
        var hrsYr = Math.max(1, numVal('sal-hours-wk', 40)) * 52;
        if ($('sal-amount') && nextMode !== prevInputMode) {
          var curAmt = numVal('sal-amount', 0);
          if (nextMode === 'hourly' && curAmt > 500) {
            $('sal-amount').value = (curAmt / hrsYr).toFixed(2);
          } else if (nextMode === 'annual' && curAmt > 0 && curAmt < 500) {
            $('sal-amount').value = String(Math.round(curAmt * hrsYr));
          }
          for (var j = 0; j < presetBtns.length; j++) {
            presetBtns[j].classList.remove('active');
          }
        }
        prevInputMode = nextMode;
        updateDynamicAmountLabel();
        recalculateHome(true);
      });
    }

    // Wire all calculator inputs
    var inputIds = [
      'sal-dir-mode', 'sal-amount', 'sal-hours-wk', 'sal-freq',
      'sal-status', 'sal-state', 'sal-local', 'sal-local-custom',
      'sal-401k-pct', 'sal-401k-type', 'sal-roth-401k', 'sal-hsa',
      'sal-health', 'sal-uk-loan', 'sal-extra-wh'
    ];
    for (var idx = 0; idx < inputIds.length; idx++) {
      var el = $(inputIds[idx]);
      if (el) {
        el.addEventListener('input', function () {
          if (this.id === 'sal-amount') {
            for (var pb2 = 0; pb2 < presetBtns.length; pb2++) {
              presetBtns[pb2].classList.remove('active');
            }
          }
          updateDynamicAmountLabel();
          recalculateHome(true);
        });
        el.addEventListener('change', function () {
          updateDynamicAmountLabel();
          recalculateHome(true);
        });
      }
    }

    // Advanced drawer toggle
    var advBtn = $('toggle-advanced');
    var advPanel = $('advanced-panel');
    if (advBtn && advPanel) {
      advBtn.addEventListener('click', function () {
        var nowHidden = advPanel.hasAttribute('hidden');
        if (nowHidden) {
          advPanel.removeAttribute('hidden');
          advBtn.setAttribute('aria-expanded', 'true');
        } else {
          advPanel.setAttribute('hidden', '');
          advBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // Copy summary
    var copyBtn = $('btn-copy-summary');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!lastResult) return;
        var lines = ['SalaryAfterTaxCalculator 2026 Summary (' + lastResult.country.toUpperCase() + ')'];
        for (var r = 0; r < lastRows.length; r++) {
          lines.push(lastRows[r][0] + ': ' + lastRows[r][1]);
        }
        copyToClipboard(lines.join('\n'), function () {
          var toast = $('copy-toast');
          if (toast) {
            toast.removeAttribute('hidden');
            setTimeout(function () {
              toast.setAttribute('hidden', '');
            }, 2500);
          }
        });
      });
    }

    // Export CSV
    var csvBtn = $('btn-export-csv');
    if (csvBtn) {
      csvBtn.addEventListener('click', function () {
        if (!lastRows.length) return;
        var csvLines = ['Line Item,Amount'];
        for (var r = 0; r < lastRows.length; r++) {
          var label = '"' + String(lastRows[r][0]).replace(/"/g, '""') + '"';
          var val = '"' + String(lastRows[r][1]).replace(/"/g, '""') + '"';
          csvLines.push(label + ',' + val);
        }
        var blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'salary-after-tax-2026-summary.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    }

    // Print PDF
    var printBtn = $('btn-print-pdf');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    syncCountryControls(country);
    recalculateHome(false);
  }

  // 6. Split Page 1: Hourly to Salary Calculator
  function initHourlyCalculator(engine) {
    var prof = loadSharedProfile();
    if (prof) {
      if (prof.hourlyWage && $('h-wage')) $('h-wage').value = prof.hourlyWage;
      if (prof.status && $('h-status')) $('h-status').value = prof.status;
      if (prof.state && $('h-state')) $('h-state').value = prof.state;
      if (prof.k401Pct != null && $('h-401k')) $('h-401k').value = prof.k401Pct;
    }

    var ids = ['h-wage', 'h-hours', 'h-weeks', 'h-status', 'h-state', 'h-401k'];

    function recalc() {
      var res = engine.calcHourlyToSalary({
        hourlyWage: numVal('h-wage', 30),
        hoursPerWeek: numVal('h-hours', 40),
        weeksPerYear: numVal('h-weeks', 52),
        filingStatus: strVal('h-status', 'single'),
        stateCode: strVal('h-state', 'CA'),
        k401Pct: numVal('h-401k', 0)
      });

      setText('h-gross-annual', fmtMoney(res.grossAnnual, 'us'));
      setText('h-net-annual', fmtMoney(res.netAnnual, 'us'));
      setText('h-net-biweekly', fmtMoneyExact(res.netBiweekly, 'us'));
      setText('h-net-hourly', fmtMoneyExact(res.netHourly, 'us') + '/hr');

      updateStickyBar(
        'Net Annual: ' + fmtMoney(res.netAnnual, 'us'),
        'Bi-Weekly: ' + fmtMoneyExact(res.netBiweekly, 'us') + ' | Net/hr: ' + fmtMoneyExact(res.netHourly, 'us')
      );

      var cols = getTableColCount('h-breakdown-rows', 2);
      var rows2 = [
        ['Annual Gross Salary (' + res.totalHours.toLocaleString('en-US') + ' hrs)', fmtMoney(res.grossAnnual, 'us')],
        ['Monthly Gross / Net', fmtMoneyExact(res.grossMonthly, 'us') + ' / ' + fmtMoneyExact(res.netMonthly, 'us')],
        ['Bi-Weekly Gross / Net', fmtMoneyExact(res.grossBiweekly, 'us') + ' / ' + fmtMoneyExact(res.netBiweekly, 'us')],
        ['Weekly Gross / Net', fmtMoneyExact(res.grossWeekly, 'us') + ' / ' + fmtMoneyExact(res.netWeekly, 'us')],
        ['Pre-Tax 401(k)', '-' + fmtMoneyExact(res.k401, 'us')],
        ['Federal Income Tax', '-' + fmtMoneyExact(res.fedTax, 'us')],
        ['FICA Payroll Tax (SS + Medicare)', '-' + fmtMoneyExact(res.ficaTotal, 'us')],
        ['State Income Tax (' + res.stateCode + ')', '-' + fmtMoneyExact(res.stateTax, 'us')],
        ['Effective Tax Rate', fmtPct(res.effectiveRate)],
        ['Net Annual Take-Home', fmtMoneyExact(res.netAnnual, 'us')]
      ];

      var html = '';
      if (cols >= 3) {
        var rows3 = [
          ['Hourly', fmtMoneyExact(res.hourlyWage, 'us'), fmtMoneyExact(res.netHourly, 'us')],
          ['Weekly (' + res.hoursPerWeek + 'h)', fmtMoneyExact(res.grossWeekly, 'us'), fmtMoneyExact(res.netWeekly, 'us')],
          ['Bi-Weekly', fmtMoneyExact(res.grossBiweekly, 'us'), fmtMoneyExact(res.netBiweekly, 'us')],
          ['Monthly', fmtMoneyExact(res.grossMonthly, 'us'), fmtMoneyExact(res.netMonthly, 'us')],
          ['Annual (' + res.weeksPerYear + ' wks)', fmtMoneyExact(res.grossAnnual, 'us'), fmtMoneyExact(res.netAnnual, 'us')]
        ];
        for (var j = 0; j < rows3.length; j++) {
          html += '<tr' + (j === rows3.length - 1 ? ' class="row-highlight"' : '') + '><td>' +
            escapeHtml(rows3[j][0]) + '</td><td class="num">' + escapeHtml(rows3[j][1]) + '</td><td class="num">' +
            escapeHtml(rows3[j][2]) + '</td></tr>';
        }
      } else {
        for (var i = 0; i < rows2.length; i++) {
          html += '<tr' + (i === rows2.length - 1 ? ' class="row-highlight"' : '') + '><td>' +
            escapeHtml(rows2[i][0]) + '</td><td class="num">' + escapeHtml(rows2[i][1]) + '</td></tr>';
        }
      }
      setHtml('h-breakdown-rows', html);
    }

    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) {
        el.addEventListener('input', recalc);
        el.addEventListener('change', recalc);
      }
    }
    recalc();
  }

  // 7. Split Page 2: Bonus Tax Calculator
  function initBonusCalculator(engine) {
    var prof = loadSharedProfile();
    if (prof) {
      if (prof.grossAnnual && $('b-salary')) $('b-salary').value = prof.grossAnnual;
      if (prof.status && $('b-status')) $('b-status').value = prof.status;
      if (prof.state && $('b-state')) $('b-state').value = prof.state;
      if (prof.k401Pct != null && $('b-401k')) $('b-401k').value = prof.k401Pct;
    }

    var ids = ['b-salary', 'b-bonus', 'b-status', 'b-state', 'b-401k', 'b-method'];

    function recalc() {
      var res = engine.calcBonusTax({
        baseSalary: numVal('b-salary', 100000),
        bonusAmount: numVal('b-bonus', 20000),
        filingStatus: strVal('b-status', 'single'),
        stateCode: strVal('b-state', 'CA'),
        k401Pct: numVal('b-401k', 0),
        method: strVal('b-method', 'flat')
      });

      setText('b-flat-net', fmtMoneyExact(res.flatNetBonus, 'us'));
      setText('b-agg-net', fmtMoneyExact(res.aggNetBonus, 'us'));
      setText('b-true-tax', fmtMoneyExact(res.trueTotalTaxOnBonus, 'us'));

      var deltaPrefix = res.overWithheldDelta >= 0 ? '+' : '-';
      var deltaNote = res.overWithheldDelta >= 0 ? ' (Refund)' : ' (Owed)';
      setText('b-overwithheld', deltaPrefix + fmtMoneyExact(Math.abs(res.overWithheldDelta), 'us') + deltaNote);

      updateStickyBar(
        'Net Bonus (22% Flat): ' + fmtMoney(res.flatNetBonus, 'us'),
        'True Tax: ' + fmtMoney(res.trueTotalTaxOnBonus, 'us') + ' | Delta: ' + deltaPrefix + fmtMoney(Math.abs(res.overWithheldDelta), 'us')
      );

      var cols = getTableColCount('b-compare-rows', 4);
      var html = '';
      if (cols === 3) {
        var rows3 = [
          ['Gross Bonus', fmtMoneyExact(res.bonusAmount, 'us'), fmtMoneyExact(res.bonusAmount, 'us')],
          ['Bonus 401(k) Deferral', '-' + fmtMoneyExact(res.bonus401k, 'us'), '-' + fmtMoneyExact(res.bonus401k, 'us')],
          ['Federal Tax / Withholding', '-' + fmtMoneyExact(res.flatFedWithholding, 'us'), '-' + fmtMoneyExact(res.trueMarginalFedTax, 'us')],
          ['State Tax (' + res.stateCode + ')', '-' + fmtMoneyExact(res.flatStateWithholding, 'us'), '-' + fmtMoneyExact(res.trueMarginalStateTax, 'us')],
          ['FICA (SS + Medicare)', '-' + fmtMoneyExact(res.bonusFica, 'us'), '-' + fmtMoneyExact(res.bonusFica, 'us')],
          ['Net Bonus Keep', fmtMoneyExact(res.flatNetBonus, 'us'), fmtMoneyExact(res.trueNetBonus, 'us')]
        ];
        for (var j = 0; j < rows3.length; j++) {
          html += '<tr' + (j === rows3.length - 1 ? ' class="row-highlight"' : '') + '><td>' +
            escapeHtml(rows3[j][0]) + '</td><td class="num">' + escapeHtml(rows3[j][1]) + '</td><td class="num">' +
            escapeHtml(rows3[j][2]) + '</td></tr>';
        }
      } else {
        var rows4 = [
          ['Gross Bonus', fmtMoneyExact(res.bonusAmount, 'us'), fmtMoneyExact(res.bonusAmount, 'us'), fmtMoneyExact(res.bonusAmount, 'us')],
          ['Bonus 401(k) Deferral', '-' + fmtMoneyExact(res.bonus401k, 'us'), '-' + fmtMoneyExact(res.bonus401k, 'us'), '-' + fmtMoneyExact(res.bonus401k, 'us')],
          ['Federal Tax', '-' + fmtMoneyExact(res.flatFedWithholding, 'us'), '-' + fmtMoneyExact(res.aggFedWithholding, 'us'), '-' + fmtMoneyExact(res.trueMarginalFedTax, 'us')],
          ['State Tax (' + res.stateCode + ')', '-' + fmtMoneyExact(res.flatStateWithholding, 'us'), '-' + fmtMoneyExact(res.aggStateWithholding, 'us'), '-' + fmtMoneyExact(res.trueMarginalStateTax, 'us')],
          ['FICA (SS + Medicare)', '-' + fmtMoneyExact(res.bonusFica, 'us'), '-' + fmtMoneyExact(res.bonusFica, 'us'), '-' + fmtMoneyExact(res.bonusFica, 'us')],
          ['Net Bonus Take-Home', fmtMoneyExact(res.flatNetBonus, 'us'), fmtMoneyExact(res.aggNetBonus, 'us'), fmtMoneyExact(res.trueNetBonus, 'us')]
        ];
        for (var i = 0; i < rows4.length; i++) {
          html += '<tr' + (i === rows4.length - 1 ? ' class="row-highlight"' : '') + '><td>' +
            escapeHtml(rows4[i][0]) + '</td><td class="num">' + escapeHtml(rows4[i][1]) + '</td><td class="num">' +
            escapeHtml(rows4[i][2]) + '</td><td class="num">' + escapeHtml(rows4[i][3]) + '</td></tr>';
        }
      }
      setHtml('b-compare-rows', html);
    }

    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) {
        el.addEventListener('input', recalc);
        el.addEventListener('change', recalc);
      }
    }
    recalc();
  }

  // 8. Split Page 3: Overtime Paycheck Calculator
  function initOvertimeCalculator(engine) {
    var prof = loadSharedProfile();
    if (prof) {
      if (prof.hourlyWage && $('o-wage')) $('o-wage').value = prof.hourlyWage;
      if (prof.status && $('o-status')) $('o-status').value = prof.status;
      if (prof.state && $('o-state')) $('o-state').value = prof.state;
    }

    var ids = ['o-wage', 'o-reg-hrs', 'o-ot-hrs', 'o-dt-hrs', 'o-freq', 'o-status', 'o-state', 'o-obbb'];

    function recalc() {
      var baseWage = numVal('o-wage', 32);
      var res = engine.calcOvertimePaycheck({
        hourlyWage: baseWage,
        regHours: numVal('o-reg-hrs', 80),
        otHours: numVal('o-ot-hrs', 10),
        dtHours: numVal('o-dt-hrs', 0),
        payFreq: strVal('o-freq', 'biweekly'),
        filingStatus: strVal('o-status', 'single'),
        stateCode: strVal('o-state', 'CA'),
        obbbEnabled: boolVal('o-obbb', false)
      });

      setText('o-rate-hint', '1.5x rate = ' + fmtMoneyExact(baseWage * 1.5, 'us') + '/hr | 2.0x rate = ' + fmtMoneyExact(baseWage * 2, 'us') + '/hr');
      setText('o-gross-check', fmtMoneyExact(res.grossCheck, 'us'));
      setText('o-net-check', fmtMoneyExact(res.netCheck, 'us'));
      setText('o-ot-net-gain', '+' + fmtMoneyExact(res.otNetGain, 'us') + ' (' + fmtMoneyExact(res.otNetPerHour, 'us') + '/OT hr)');
      setText('o-eff-rate', fmtPct(res.effRate));
      setText('o-ot-premium', fmtMoneyExact(res.otPay + res.dtPay, 'us'));

      updateStickyBar(
        'Net Paycheck: ' + fmtMoneyExact(res.netCheck, 'us'),
        'OT Net Gain: +' + fmtMoneyExact(res.otNetGain, 'us') + ' | Eff. Tax: ' + fmtPct(res.effRate)
      );

      var rows = [
        ['Regular Pay (' + res.regHours + ' hrs @ 1.0x)', fmtMoneyExact(res.regPay, 'us')],
        ['Overtime Pay (' + res.otHours + ' hrs @ 1.5x)', fmtMoneyExact(res.otPay, 'us')],
        ['Double-Time Pay (' + res.dtHours + ' hrs @ 2.0x)', fmtMoneyExact(res.dtPay, 'us')],
        ['Total Gross Paycheck', fmtMoneyExact(res.grossCheck, 'us')],
        ['Federal Income Tax Withheld', '-' + fmtMoneyExact(res.fedTaxCheck, 'us')],
        ['FICA Payroll Tax (SS + Medicare)', '-' + fmtMoneyExact(res.ficaCheck, 'us')],
        ['State Income Tax (' + res.stateCode + ')', '-' + fmtMoneyExact(res.stateTaxCheck, 'us')]
      ];
      if (res.obbbEnabled) {
        rows.push(['OBBB Qualified OT Deduction (Annual Est.)', fmtMoney(res.obbbDeductionAnnual, 'us')]);
        rows.push(['OBBB Federal Tax Savings (This Check)', '+' + fmtMoneyExact(res.obbbTaxSavingsCheck, 'us')]);
      }
      rows.push(['Base Paycheck Net (0 OT Hours)', fmtMoneyExact(res.baseNetCheck, 'us')]);
      rows.push(['Incremental Net Pay from Overtime', '+' + fmtMoneyExact(res.otNetGain, 'us')]);
      rows.push(['Net Take-Home Paycheck', fmtMoneyExact(res.netCheck, 'us')]);

      var html = '';
      for (var i = 0; i < rows.length; i++) {
        var isHi = i === 3 || i === rows.length - 1;
        html += '<tr' + (isHi ? ' class="row-highlight"' : '') + '><td>' +
          escapeHtml(rows[i][0]) + '</td><td class="num">' + escapeHtml(rows[i][1]) + '</td></tr>';
      }
      setHtml('o-breakdown-rows', html);
    }

    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) {
        el.addEventListener('input', recalc);
        el.addEventListener('change', recalc);
      }
    }
    recalc();
  }

  // 9. Contact Form
  function initContactForm() {
    var form = $('contact-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = ($('cf-name') && $('cf-name').value || '').trim();
      var email = ($('cf-email') && $('cf-email').value || '').trim();
      var topic = ($('cf-topic') && $('cf-topic').value || 'Salary Calculator Inquiry').trim();
      var msg = ($('cf-msg') && $('cf-msg').value || '').trim();
      var statusEl = $('cf-status');

      if (!name || !email || email.indexOf('@') === -1 || msg.length < 10) {
        if (statusEl) {
          statusEl.textContent = 'Please enter your name, a valid email address, and a message of at least 10 characters.';
          statusEl.className = 'form-status form-error';
          statusEl.removeAttribute('hidden');
        }
        return;
      }

      var subject = encodeURIComponent('[SalaryAfterTaxCalculator] ' + topic + ' - ' + name);
      var body = encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\nTopic: ' + topic + '\n\n' + msg);
      var mailtoHref = 'mailto:kpimple234+salary@gmail.com?subject=' + subject + '&body=' + body;

      if (statusEl) {
        statusEl.innerHTML = 'Message prepared locally with zero server logging. Click to send via your email client: <a href="' +
          mailtoHref + '">Send Email to kpimple234+salary@gmail.com</a>';
        statusEl.className = 'form-status form-success';
        statusEl.removeAttribute('hidden');
      }
    });
  }

  // Bootstrap on DOM Ready
  function init() {
    initMobileNav();
    initStartButton();
    initTheme();
    initLangSwitcher();
    initServiceWorker();
    initContactForm();

    var engine = window.SalaryEngine;
    if (!engine) return;

    var page = document.body ? (document.body.getAttribute('data-page') || '') : '';
    if (page === 'home' || $('sal-amount')) {
      initHomeCalculator(engine);
    }
    if (page === 'hourly' || $('h-wage')) {
      initHourlyCalculator(engine);
    }
    if (page === 'bonus' || $('b-salary')) {
      initBonusCalculator(engine);
    }
    if (page === 'overtime' || $('o-wage')) {
      initOvertimeCalculator(engine);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
