/*!
 * SalaryAfterTaxCalculator - 2026-2027 Salary & Paycheck Engine
 * Zero-dependency UMD module (Browser window.SalaryEngine + Node module.exports)
 * Covers: US IRS 2026 (Fed + FICA + 50 States + DC + Local + 401k/Roth/HSA/Sec125 + Net-to-Gross),
 * UK HMRC 2026/27 (PA taper + Income Tax + Class 1 NIC + Student Loans Plan 1/2/4/5/PGL + Net-to-Gross),
 * Canada CRA 2026 (14% base + BPA taper + CPP/CPP2/EI + 13 Provinces/Territories + Net-to-Gross),
 * Australia ATO 2026-27 (0/15/30/37/45% + LITO + 2% Medicare Levy + Net-to-Gross),
 * Hourly-to-Salary, Bonus Tax (22% Flat vs Aggregate vs True Marginal), and Overtime + OBBB.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SalaryEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var US_STD_DEDUCTION_2026 = {
    single: 16100,
    mfj: 32200,
    mfs: 16100,
    hoh: 24150
  };

  var US_FED_RATES_2026 = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];

  var US_FED_BRACKETS_2026 = {
    single: [12400, 50400, 105700, 201775, 256225, 640600, Infinity],
    mfj: [24800, 100800, 211400, 403550, 512450, 768700, Infinity],
    mfs: [12400, 50400, 105700, 201775, 256225, 384350, Infinity],
    hoh: [17700, 67450, 105700, 201750, 256200, 640600, Infinity]
  };

  var US_SS_WAGE_BASE_2026 = 184500;
  var US_SS_RATE = 0.062;
  var US_MED_RATE = 0.0145;
  var US_ADD_MED_RATE = 0.009;

  var US_ADD_MEDICARE_THRESHOLD = {
    single: 200000,
    hoh: 200000,
    mfj: 250000,
    mfs: 125000
  };

  var US_401K_LIMIT_2026 = 24500; // IRS Notice 2025-67
  var US_HSA_LIMIT_IND_2026 = 4400;
  var US_HSA_LIMIT_FAM_2026 = 8750;

  var US_LOCAL_PRESETS = {
    none: { name: 'None (0%)', rate: 0 },
    nyc: { name: 'New York City (~3.88%)', rate: 0.0388 },
    phl: { name: 'Philadelphia (3.75%)', rate: 0.0375 }
  };

  // 50 US States + DC (2026 brackets & standard deductions)
  var US_STATES_2026 = {
    NONE: { name: 'No State Tax (0%)', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    AK: { name: 'Alaska', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    FL: { name: 'Florida', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    NV: { name: 'Nevada', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    NH: { name: 'New Hampshire', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    SD: { name: 'South Dakota', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    TN: { name: 'Tennessee', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    TX: { name: 'Texas', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    WA: { name: 'Washington', std: [0, 0], b: [[Infinity, 0]], supp: 0 },
    WY: { name: 'Wyoming', std: [0, 0], b: [[Infinity, 0]], supp: 0 },

    AL: { name: 'Alabama', std: [3000, 8500], b: [[500, 0.02], [3000, 0.04], [Infinity, 0.05]], supp: 0.05 },
    AZ: { name: 'Arizona', std: [15000, 30000], b: [[Infinity, 0.025]], supp: 0.025 },
    AR: { name: 'Arkansas', std: [2410, 4820], b: [[4500, 0.0], [9000, 0.02], [13600, 0.03], [24300, 0.034], [Infinity, 0.039]], supp: 0.039 },
    CA: {
      name: 'California',
      std: [5706, 11412],
      b: [
        [10756, 0.01], [25499, 0.02], [40245, 0.04], [55866, 0.06],
        [70606, 0.08], [360659, 0.093], [432787, 0.103], [721314, 0.113],
        [1000000, 0.123], [Infinity, 0.133]
      ],
      supp: 0.1023
    },
    CO: { name: 'Colorado', std: [16100, 32200], b: [[Infinity, 0.044]], supp: 0.044 },
    CT: { name: 'Connecticut', std: [15000, 24000], b: [[10000, 0.02], [50000, 0.045], [100000, 0.055], [200000, 0.06], [250000, 0.065], [500000, 0.069], [Infinity, 0.0699]], supp: 0.0699 },
    DE: { name: 'Delaware', std: [3250, 6500], b: [[2000, 0.0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]], supp: 0.066 },
    DC: { name: 'District of Columbia', std: [15000, 30000], b: [[10000, 0.04], [40000, 0.06], [60000, 0.065], [250000, 0.085], [500000, 0.0925], [1000000, 0.0975], [Infinity, 0.1075]], supp: 0.085 },
    GA: { name: 'Georgia', std: [12000, 24000], b: [[Infinity, 0.0519]], supp: 0.0519 },
    HI: { name: 'Hawaii', std: [4400, 8800], b: [[9600, 0.014], [19200, 0.032], [28800, 0.055], [38400, 0.064], [48000, 0.068], [72000, 0.072], [96000, 0.076], [125000, 0.079], [175000, 0.0825], [225000, 0.09], [275000, 0.10], [Infinity, 0.11]], supp: 0.08 },
    ID: { name: 'Idaho', std: [16100, 32200], b: [[4673, 0.0], [Infinity, 0.05695]], supp: 0.05695 },
    IL: { name: 'Illinois', std: [2850, 5700], b: [[Infinity, 0.0495]], supp: 0.0495 },
    IN: { name: 'Indiana', std: [1000, 2000], b: [[Infinity, 0.0295]], supp: 0.0295 },
    IA: { name: 'Iowa', std: [16100, 32200], b: [[Infinity, 0.038]], supp: 0.038 },
    KS: { name: 'Kansas', std: [3605, 8240], b: [[23000, 0.052], [Infinity, 0.0558]], supp: 0.05 },
    KY: { name: 'Kentucky', std: [3270, 6540], b: [[Infinity, 0.035]], supp: 0.035 },
    LA: { name: 'Louisiana', std: [12500, 25000], b: [[Infinity, 0.03]], supp: 0.03 },
    ME: { name: 'Maine', std: [15000, 30000], b: [[26800, 0.058], [63450, 0.0675], [Infinity, 0.0715]], supp: 0.05 },
    MD: { name: 'Maryland', std: [2700, 5400], b: [[1000, 0.02], [2000, 0.03], [3000, 0.04], [100000, 0.0475], [125000, 0.05], [150000, 0.0525], [250000, 0.055], [Infinity, 0.0575]], supp: 0.0575 },
    MA: { name: 'Massachusetts', std: [4400, 8800], b: [[1083150, 0.05], [Infinity, 0.09]], supp: 0.05 },
    MI: { name: 'Michigan', std: [5800, 11600], b: [[Infinity, 0.0425]], supp: 0.0425 },
    MN: { name: 'Minnesota', std: [14950, 29900], b: [[32570, 0.0535], [106990, 0.068], [198630, 0.0785], [Infinity, 0.0985]], supp: 0.0625 },
    MS: { name: 'Mississippi', std: [8300, 16600], b: [[10000, 0.0], [Infinity, 0.04]], supp: 0.04 },
    MO: { name: 'Missouri', std: [16100, 32200], b: [[1313, 0.0], [2626, 0.02], [3939, 0.025], [5252, 0.03], [6565, 0.035], [7878, 0.04], [9191, 0.045], [Infinity, 0.047]], supp: 0.047 },
    MT: { name: 'Montana', std: [16100, 32200], b: [[21100, 0.047], [Infinity, 0.059]], supp: 0.059 },
    NE: { name: 'Nebraska', std: [8600, 17200], b: [[3930, 0.0246], [23560, 0.0351], [37950, 0.0501], [Infinity, 0.052]], supp: 0.05 },
    NJ: { name: 'New Jersey', std: [1000, 2000], b: [[20000, 0.014], [35000, 0.0175], [40000, 0.035], [75000, 0.05525], [500000, 0.0637], [1000000, 0.0897], [Infinity, 0.1075]], supp: 0.0637 },
    NM: { name: 'New Mexico', std: [16100, 32200], b: [[5500, 0.015], [16500, 0.032], [33500, 0.043], [66500, 0.047], [210000, 0.049], [Infinity, 0.059]], supp: 0.059 },
    NY: {
      name: 'New York',
      std: [8000, 16050],
      b: [
        [8500, 0.04], [11700, 0.045], [13900, 0.0525], [80650, 0.055],
        [215400, 0.06], [1077550, 0.0685], [5000000, 0.0965], [25000000, 0.103], [Infinity, 0.109]
      ],
      supp: 0.117
    },
    NC: { name: 'North Carolina', std: [12750, 25500], b: [[Infinity, 0.0399]], supp: 0.04 },
    ND: { name: 'North Dakota', std: [16100, 32200], b: [[47500, 0.0], [239000, 0.0195], [Infinity, 0.025]], supp: 0.0195 },
    OH: { name: 'Ohio', std: [2400, 4800], b: [[26050, 0.0], [Infinity, 0.0275]], supp: 0.035 },
    OK: { name: 'Oklahoma', std: [6350, 12700], b: [[1000, 0.0025], [2500, 0.0075], [3750, 0.0175], [4900, 0.0275], [7200, 0.0375], [Infinity, 0.0475]], supp: 0.0475 },
    OR: { name: 'Oregon', std: [2835, 5670], b: [[4400, 0.0475], [11050, 0.0675], [125000, 0.0875], [Infinity, 0.099]], supp: 0.08 },
    PA: { name: 'Pennsylvania', std: [0, 0], b: [[Infinity, 0.0307]], supp: 0.0307 },
    RI: { name: 'Rhode Island', std: [10900, 21800], b: [[77450, 0.0375], [176050, 0.0475], [Infinity, 0.0599]], supp: 0.0599 },
    SC: { name: 'South Carolina', std: [16100, 32200], b: [[3560, 0.0], [17830, 0.03], [Infinity, 0.06]], supp: 0.06 },
    UT: { name: 'Utah', std: [1800, 3600], b: [[Infinity, 0.0455]], supp: 0.0455 },
    VT: { name: 'Vermont', std: [7400, 14850], b: [[47900, 0.0335], [116000, 0.066], [242000, 0.076], [Infinity, 0.0875]], supp: 0.06 },
    VA: { name: 'Virginia', std: [8500, 17000], b: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]], supp: 0.0575 },
    WV: { name: 'West Virginia', std: [2000, 4000], b: [[10000, 0.0222], [25000, 0.0296], [40000, 0.0333], [60000, 0.0444], [Infinity, 0.0482]], supp: 0.0482 },
    WI: { name: 'Wisconsin', std: [13560, 25110], b: [[14680, 0.035], [29370, 0.044], [323290, 0.053], [Infinity, 0.0765]], supp: 0.053 }
  };

  var UK_STUDENT_LOANS_2026 = {
    none: { name: 'No Student Loan', threshold: Infinity, rate: 0 },
    plan1: { name: 'Plan 1 (£26,900 @ 9%)', threshold: 26900, rate: 0.09 },
    plan2: { name: 'Plan 2 (£29,385 @ 9%)', threshold: 29385, rate: 0.09 },
    plan4: { name: 'Plan 4 (£33,795 @ 9%)', threshold: 33795, rate: 0.09 },
    plan5: { name: 'Plan 5 (£25,000 @ 9%)', threshold: 25000, rate: 0.09 },
    pgl: { name: 'Postgraduate Loan (£21,000 @ 6%)', threshold: 21000, rate: 0.06 }
  };

  var CA_PROVINCES_2026 = {
    ON: { name: 'Ontario', bpa: 12747, b: [[52886, 0.0505], [105775, 0.0915], [150000, 0.1116], [220000, 0.1216], [Infinity, 0.1316]] },
    BC: { name: 'British Columbia', bpa: 12932, b: [[49279, 0.0506], [98560, 0.077], [113158, 0.105], [137407, 0.1229], [186306, 0.147], [259829, 0.168], [Infinity, 0.205]] },
    AB: { name: 'Alberta', bpa: 22323, b: [[60000, 0.08], [151234, 0.10], [181481, 0.12], [241974, 0.13], [362961, 0.14], [Infinity, 0.15]] },
    QC: { name: 'Quebec', bpa: 18571, b: [[53255, 0.14], [106495, 0.19], [129590, 0.24], [Infinity, 0.2575]], fedAbatement: 0.165 },
    MB: { name: 'Manitoba', bpa: 15780, b: [[47000, 0.108], [100000, 0.1275], [Infinity, 0.174]] },
    SK: { name: 'Saskatchewan', bpa: 19491, b: [[53463, 0.105], [152750, 0.125], [Infinity, 0.145]] },
    NS: { name: 'Nova Scotia', bpa: 11744, b: [[30507, 0.0879], [61015, 0.1495], [95883, 0.1667], [154650, 0.175], [Infinity, 0.21]] },
    NB: { name: 'New Brunswick', bpa: 13396, b: [[51306, 0.094], [102614, 0.14], [190060, 0.16], [Infinity, 0.195]] },
    NL: { name: 'Newfoundland and Labrador', bpa: 11067, b: [[44192, 0.087], [88382, 0.145], [157792, 0.158], [220910, 0.178], [282214, 0.198], [Infinity, 0.218]] },
    PE: { name: 'Prince Edward Island', bpa: 14650, b: [[33328, 0.095], [64656, 0.1347], [105000, 0.166], [140000, 0.1762], [Infinity, 0.19]] },
    YT: { name: 'Yukon', bpa: 16452, b: [[58523, 0.064], [117045, 0.09], [181440, 0.109], [500000, 0.128], [Infinity, 0.15]] },
    NT: { name: 'Northwest Territories', bpa: 17842, b: [[51964, 0.059], [103930, 0.086], [168967, 0.122], [Infinity, 0.1405]] },
    NU: { name: 'Nunavut', bpa: 19274, b: [[54707, 0.04], [109413, 0.07], [177881, 0.09], [Infinity, 0.115]] }
  };

  function num(v, fallback) {
    var n = Number(v);
    if (!isFinite(n) || isNaN(n)) return fallback || 0;
    return n;
  }

  function pos(v) {
    return Math.max(0, num(v, 0));
  }

  function round2(v) {
    return Math.round(v * 100) / 100;
  }

  function calcProgressive(taxable, limits, rates) {
    var tax = 0;
    var prev = 0;
    var marginalRate = rates[0];
    var inc = Math.max(0, taxable);
    if (inc <= 0) {
      return { tax: 0, marginalRate: rates[0] };
    }
    for (var i = 0; i < limits.length; i++) {
      var cap = limits[i];
      var rate = rates[i];
      if (inc > prev) {
        var slice = Math.min(inc, cap) - prev;
        tax += slice * rate;
        marginalRate = rate;
        prev = cap;
      } else {
        break;
      }
    }
    return { tax: tax, marginalRate: marginalRate };
  }

  function calcPairBrackets(taxable, pairs) {
    var tax = 0;
    var prev = 0;
    var marginalRate = pairs[0][1];
    var inc = Math.max(0, taxable);
    if (inc <= 0) {
      return { tax: 0, marginalRate: pairs[0][1] };
    }
    for (var i = 0; i < pairs.length; i++) {
      var cap = pairs[i][0];
      var rate = pairs[i][1];
      if (inc > prev) {
        var slice = Math.min(inc, cap) - prev;
        tax += slice * rate;
        marginalRate = rate;
        prev = cap;
      } else {
        break;
      }
    }
    return { tax: tax, marginalRate: marginalRate };
  }

  function buildFrequencySplit(grossAnnual, netAnnual, totalTax, preTaxDed, roth401k, hoursPerYear) {
    var hrs = hoursPerYear > 0 ? hoursPerYear : 2080;
    function slice(div) {
      return {
        gross: round2(grossAnnual / div),
        net: round2(netAnnual / div),
        tax: round2(totalTax / div),
        preTax: round2(preTaxDed / div),
        roth: round2(roth401k / div)
      };
    }
    return {
      annual: slice(1),
      monthly: slice(12),
      semimonthly: slice(24),
      biweekly: slice(26),
      weekly: slice(52),
      hourly: slice(hrs)
    };
  }

  function calcUSStateTax(stateBaseIncome, stateCode, filingStatus) {
    var code = (stateCode || 'NONE').toUpperCase();
    var st = US_STATES_2026[code] || US_STATES_2026.NONE;
    var stdIdx = filingStatus === 'mfj' ? 1 : 0;
    var stdDed = st.std[stdIdx] || 0;
    var scale = filingStatus === 'mfj' ? 2 : 1;
    var scaledPairs = [];
    for (var i = 0; i < st.b.length; i++) {
      var lim = st.b[i][0];
      scaledPairs.push([lim === Infinity ? Infinity : lim * scale, st.b[i][1]]);
    }
    var taxable = Math.max(0, stateBaseIncome - stdDed);
    var res = calcPairBrackets(taxable, scaledPairs);
    return {
      code: code,
      name: st.name,
      taxable: round2(taxable),
      tax: round2(res.tax),
      marginalRate: res.marginalRate,
      suppRate: st.supp || 0
    };
  }

  function calcUSSalary(opts) {
    var o = opts || {};
    var hoursPerWeek = pos(o.hoursPerWeek) > 0 ? pos(o.hoursPerWeek) : 40;
    var weeksPerYear = pos(o.weeksPerYear) > 0 ? pos(o.weeksPerYear) : 52;
    var grossAnnual = o.inputMode === 'hourly' && o.hourlyWage != null
      ? pos(o.hourlyWage) * hoursPerWeek * weeksPerYear
      : pos(o.grossAnnual);

    var status = US_STD_DEDUCTION_2026[o.filingStatus] ? o.filingStatus : 'single';
    var stateCode = (o.stateCode || 'CA').toUpperCase();
    if (!US_STATES_2026[stateCode]) stateCode = 'NONE';

    // Section 125 deductions (lower Federal AND FICA)
    var hsaLimit = o.hsaFamily === true ? US_HSA_LIMIT_FAM_2026
      : (o.hsaFamily === false ? US_HSA_LIMIT_IND_2026
        : (status === 'mfj' ? US_HSA_LIMIT_FAM_2026 : US_HSA_LIMIT_IND_2026));
    var rawHsa = pos(o.hsaAnnual != null ? o.hsaAnnual : o.hsa);
    var hsa = Math.min(rawHsa, hsaLimit, grossAnnual);
    var hsaCapped = rawHsa > hsaLimit;

    var rawHealth = pos(o.healthAnnual != null ? o.healthAnnual : o.health);
    var health = Math.min(rawHealth, Math.max(0, grossAnnual - hsa));
    var sec125 = hsa + health;

    // 401(k) Pre-Tax (lowers Federal, stays subject to FICA; capped $24,500)
    var k401Type = (o.k401Type === 'usd' || o.k401Type === '$') ? 'usd' : 'pct';
    var k401Input = pos(o.k401Value != null ? o.k401Value : o.k401);
    var raw401k = k401Type === 'pct' ? grossAnnual * (k401Input / 100) : k401Input;
    var max401kAvail = Math.max(0, grossAnnual - sec125);
    var k401 = Math.min(raw401k, US_401K_LIMIT_2026, max401kAvail);
    var k401Capped = raw401k > US_401K_LIMIT_2026;
    var k401Excess = Math.max(0, raw401k - US_401K_LIMIT_2026);

    // Post-tax Roth 401(k) (does NOT lower taxable income or FICA; shares $24,500 elective cap)
    var rothInput = pos(o.roth401k);
    var rawRoth = o.roth401kType === 'pct' ? grossAnnual * (rothInput / 100) : rothInput;
    var rothRemainingCap = Math.max(0, US_401K_LIMIT_2026 - k401);
    var roth401k = Math.min(rawRoth, rothRemainingCap, Math.max(0, grossAnnual - sec125 - k401));
    var electiveTotalCapped = (raw401k + rawRoth) > US_401K_LIMIT_2026;

    // FICA (2026): Sec 125 reduces FICA wages; 401(k) does NOT
    var ficaWages = Math.max(0, grossAnnual - sec125);
    var ssTaxable = Math.min(ficaWages, US_SS_WAGE_BASE_2026);
    var ssTax = ssTaxable * US_SS_RATE;
    var medicareTax = ficaWages * US_MED_RATE;
    var addMedThresh = US_ADD_MEDICARE_THRESHOLD[status];
    var addMedicareTax = Math.max(0, ficaWages - addMedThresh) * US_ADD_MED_RATE;
    var ficaTotal = ssTax + medicareTax + addMedicareTax;

    // Federal Income Tax
    var agi = Math.max(0, grossAnnual - sec125 - k401);
    var stdDeduction = US_STD_DEDUCTION_2026[status];
    var fedTaxable = Math.max(0, agi - stdDeduction);
    var fedRes = calcProgressive(fedTaxable, US_FED_BRACKETS_2026[status], US_FED_RATES_2026);

    // State Income Tax + NJ/PA/CA quirks
    var stateBase = agi;
    var stateQuirkNote = '';
    if (stateCode === 'PA') {
      stateBase = grossAnnual;
      if (k401 > 0 || hsa > 0) {
        stateQuirkNote = 'PA does not exclude 401(k) or HSA contributions from state income tax.';
      }
    } else if (stateCode === 'NJ') {
      stateBase = Math.max(0, grossAnnual - k401);
      if (hsa > 0 || health > 0) {
        stateQuirkNote = 'NJ excludes 401(k) deferrals but taxes HSA and Sec. 125 health premiums.';
      }
    } else if (stateCode === 'CA') {
      stateBase = Math.max(0, grossAnnual - k401 - health);
      if (hsa > 0) {
        stateQuirkNote = 'CA conforms to 401(k) & health exclusions but taxes HSA contributions.';
      }
    }
    var stateRes = calcUSStateTax(stateBase, stateCode, status);

    // Local City Tax
    var localPreset = (o.localTaxPreset || 'none').toLowerCase();
    var localRate = 0;
    var localBase = Math.max(0, grossAnnual - sec125);
    if (localPreset === 'nyc') {
      localRate = US_LOCAL_PRESETS.nyc.rate;
      var nyStd = status === 'mfj' ? 16050 : 8000;
      localBase = Math.max(0, agi - nyStd);
    } else if (localPreset === 'phl') {
      localRate = US_LOCAL_PRESETS.phl.rate;
      localBase = Math.max(0, grossAnnual - sec125);
    } else if (localPreset === 'custom') {
      localRate = Math.min(0.25, pos(o.localCustomPct) / 100);
      localBase = Math.max(0, grossAnnual - sec125);
    }
    var localTax = localBase * localRate;

    var extraWithholding = pos(o.extraWithholding);
    var totalIncomeAndPayrollTax = fedRes.tax + ficaTotal + stateRes.tax + localTax;
    var totalDeductionsAndTax = totalIncomeAndPayrollTax + sec125 + k401 + roth401k + extraWithholding;
    var netAnnual = Math.max(0, grossAnnual - totalDeductionsAndTax);
    var effectiveTaxRate = grossAnnual > 0 ? (totalIncomeAndPayrollTax / grossAnnual) * 100 : 0;

    var hoursPerYear = o.inputMode === 'hourly' ? (hoursPerWeek * weeksPerYear) : 2080;
    var periods = buildFrequencySplit(grossAnnual, netAnnual, totalIncomeAndPayrollTax, sec125 + k401, roth401k, hoursPerYear);

    return {
      country: 'us',
      currency: 'USD',
      grossAnnual: round2(grossAnnual),
      filingStatus: status,
      stateCode: stateRes.code,
      stateName: stateRes.name,
      stateQuirkNote: stateQuirkNote,
      localPreset: localPreset,
      localRate: round2(localRate * 100),
      localTax: round2(localTax),
      k401: round2(k401),
      k401Capped: k401Capped || electiveTotalCapped,
      k401Excess: round2(k401Excess),
      roth401k: round2(roth401k),
      hsa: round2(hsa),
      hsaLimit: hsaLimit,
      hsaCapped: hsaCapped,
      health: round2(health),
      sec125: round2(sec125),
      preTaxTotal: round2(k401 + sec125),
      agi: round2(agi),
      stdDeduction: stdDeduction,
      fedTaxable: round2(fedTaxable),
      fedTax: round2(fedRes.tax),
      marginalFedRate: round2(fedRes.marginalRate * 100),
      ficaWages: round2(ficaWages),
      ssTax: round2(ssTax),
      medicareTax: round2(medicareTax),
      addMedicareTax: round2(addMedicareTax),
      ficaTotal: round2(ficaTotal),
      stateTax: round2(stateRes.tax),
      marginalStateRate: round2(stateRes.marginalRate * 100),
      extraWithholding: round2(extraWithholding),
      totalTax: round2(totalIncomeAndPayrollTax),
      netAnnual: round2(netAnnual),
      effectiveRate: round2(effectiveTaxRate),
      periods: periods
    };
  }

  function calcUKSalary(opts) {
    var o = opts || {};
    var hoursPerWeek = pos(o.hoursPerWeek) > 0 ? pos(o.hoursPerWeek) : 40;
    var weeksPerYear = pos(o.weeksPerYear) > 0 ? pos(o.weeksPerYear) : 52;
    var grossAnnual = o.inputMode === 'hourly' && o.hourlyWage != null
      ? pos(o.hourlyWage) * hoursPerWeek * weeksPerYear
      : pos(o.grossAnnual);

    var pensionInput = pos(o.pensionPct != null ? o.pensionPct : o.k401Value);
    var pensionType = (o.k401Type === 'usd' || o.k401Type === '$') ? 'usd' : 'pct';
    var pension = pensionType === 'pct'
      ? Math.min(grossAnnual, grossAnnual * (pensionInput / 100))
      : Math.min(grossAnnual, pensionInput);

    var adjustedNetIncome = Math.max(0, grossAnnual - pension);

    // Personal Allowance £12,570 tapered £1 per £2 over £100,000
    var basePA = 12570;
    var paReduction = adjustedNetIncome > 100000 ? (adjustedNetIncome - 100000) * 0.5 : 0;
    var personalAllowance = Math.max(0, basePA - paReduction);
    var taxableIncome = Math.max(0, adjustedNetIncome - personalAllowance);

    // UK Income Tax (20% basic £37,700; 40% higher up to £125,140 taxable; 45% above)
    var basicSlice = Math.min(taxableIncome, 37700);
    var higherSlice = Math.max(0, Math.min(taxableIncome, 125140) - 37700);
    var addSlice = Math.max(0, taxableIncome - 125140);
    var incomeTax = basicSlice * 0.20 + higherSlice * 0.40 + addSlice * 0.45;
    var marginalRate = taxableIncome > 125140 ? 45 : (taxableIncome > 37700 ? 40 : (taxableIncome > 0 ? 20 : 0));

    // Employee Class 1 NIC (2026/27: 8% £12,570-£50,270, 2% above £50,270)
    var nicMain = Math.max(0, Math.min(grossAnnual, 50270) - 12570) * 0.08;
    var nicUpper = Math.max(0, grossAnnual - 50270) * 0.02;
    var nicTotal = nicMain + nicUpper;

    // Student Loan Repayment
    var loanPlan = (o.studentLoanPlan || 'none').toLowerCase();
    var planMeta = UK_STUDENT_LOANS_2026[loanPlan] || UK_STUDENT_LOANS_2026.none;
    var studentLoan = Math.max(0, grossAnnual - planMeta.threshold) * planMeta.rate;

    var extraWithholding = pos(o.extraWithholding);
    var totalTax = incomeTax + nicTotal + studentLoan;
    var netAnnual = Math.max(0, grossAnnual - pension - totalTax - extraWithholding);
    var effectiveRate = grossAnnual > 0 ? (totalTax / grossAnnual) * 100 : 0;
    var hoursPerYear = o.inputMode === 'hourly' ? (hoursPerWeek * weeksPerYear) : 2080;

    return {
      country: 'uk',
      currency: 'GBP',
      grossAnnual: round2(grossAnnual),
      pension: round2(pension),
      adjustedNetIncome: round2(adjustedNetIncome),
      personalAllowance: round2(personalAllowance),
      taxableIncome: round2(taxableIncome),
      fedTax: round2(incomeTax),
      incomeTax: round2(incomeTax),
      ficaTotal: round2(nicTotal),
      nicTotal: round2(nicTotal),
      studentLoanPlan: loanPlan,
      studentLoan: round2(studentLoan),
      stateTax: 0,
      localTax: 0,
      marginalFedRate: marginalRate,
      extraWithholding: round2(extraWithholding),
      totalTax: round2(totalTax),
      netAnnual: round2(netAnnual),
      effectiveRate: round2(effectiveRate),
      periods: buildFrequencySplit(grossAnnual, netAnnual, totalTax, pension, 0, hoursPerYear)
    };
  }

  function calcCASalary(opts) {
    var o = opts || {};
    var hoursPerWeek = pos(o.hoursPerWeek) > 0 ? pos(o.hoursPerWeek) : 40;
    var weeksPerYear = pos(o.weeksPerYear) > 0 ? pos(o.weeksPerYear) : 52;
    var grossAnnual = o.inputMode === 'hourly' && o.hourlyWage != null
      ? pos(o.hourlyWage) * hoursPerWeek * weeksPerYear
      : pos(o.grossAnnual);

    var provCode = (o.province || o.stateCode || 'ON').toUpperCase();
    var prov = CA_PROVINCES_2026[provCode] || CA_PROVINCES_2026.ON;

    var rrspInput = pos(o.rrsp != null ? o.rrsp : o.k401Value);
    var rrspType = (o.k401Type === 'usd' || o.k401Type === '$') ? 'usd' : 'pct';
    var rrsp = rrspType === 'pct'
      ? Math.min(grossAnnual, grossAnnual * (rrspInput / 100))
      : Math.min(grossAnnual, rrspInput);

    // 2026 CPP (5.95% on $3,500-$74,600, max $4,230.45) + CPP2 (4.00% on $74,600-$85,000, max $416.00)
    var cppPensionable1 = Math.max(0, Math.min(grossAnnual, 74600) - 3500);
    var cppBase = cppPensionable1 * 0.0495;
    var cpp1Enh = cppPensionable1 * 0.01;
    var cpp1Total = cppPensionable1 * 0.0595; // max $4,230.45
    var cpp2Pensionable = Math.max(0, Math.min(grossAnnual, 85000) - 74600);
    var cpp2 = cpp2Pensionable * 0.04; // max $416.00
    var cppEnhancedDeduction = cpp1Enh + cpp2;
    var cppTotal = cpp1Total + cpp2;

    // 2026 EI (1.63% up to $68,900, max $1,123.07)
    var eiInsurable = Math.min(grossAnnual, 68900);
    var ei = eiInsurable * 0.0163;
    var payrollTotal = cppTotal + ei;

    var taxableIncome = Math.max(0, grossAnnual - rrsp - cppEnhancedDeduction);

    // CRA 2026 Federal BPA $16,452 (tapers to $14,829 over $181,440-$258,482)
    var bpa = 16452;
    if (taxableIncome > 181440) {
      var frac = Math.min(1, (taxableIncome - 181440) / (258482 - 181440));
      bpa = 16452 - frac * (16452 - 14829);
    }

    // CRA 2026 Federal Brackets (14% / 20.5% / 26% / 29% / 33%)
    var fedRes = calcProgressive(
      taxableIncome,
      [58523, 117045, 181440, 258482, Infinity],
      [0.14, 0.205, 0.26, 0.29, 0.33]
    );
    var fedCredits = (bpa + cppBase + ei) * 0.14;
    var fedTax = Math.max(0, fedRes.tax - fedCredits);
    if (prov.fedAbatement) {
      fedTax = fedTax * (1 - prov.fedAbatement);
    }

    // Provincial / Territorial Tax
    var provRes = calcPairBrackets(taxableIncome, prov.b);
    var provCreditRate = prov.b[0][1];
    var provCredits = (prov.bpa + cppBase + ei) * provCreditRate;
    var provTax = Math.max(0, provRes.tax - provCredits);

    var extraWithholding = pos(o.extraWithholding);
    var totalTax = fedTax + provTax + payrollTotal;
    var netAnnual = Math.max(0, grossAnnual - rrsp - totalTax - extraWithholding);
    var effectiveRate = grossAnnual > 0 ? (totalTax / grossAnnual) * 100 : 0;
    var hoursPerYear = o.inputMode === 'hourly' ? (hoursPerWeek * weeksPerYear) : 2080;

    return {
      country: 'ca',
      currency: 'CAD',
      province: provCode,
      stateCode: provCode,
      stateName: prov.name,
      grossAnnual: round2(grossAnnual),
      rrsp: round2(rrsp),
      bpa: round2(bpa),
      taxableIncome: round2(taxableIncome),
      cpp1: round2(cpp1Total),
      cpp2: round2(cpp2),
      cppTotal: round2(cppTotal),
      ei: round2(ei),
      ficaTotal: round2(payrollTotal),
      fedTax: round2(fedTax),
      stateTax: round2(provTax),
      provTax: round2(provTax),
      localTax: 0,
      marginalFedRate: round2(fedRes.marginalRate * 100),
      extraWithholding: round2(extraWithholding),
      totalTax: round2(totalTax),
      netAnnual: round2(netAnnual),
      effectiveRate: round2(effectiveRate),
      periods: buildFrequencySplit(grossAnnual, netAnnual, totalTax, rrsp, 0, hoursPerYear)
    };
  }

  function calcAUSalary(opts) {
    var o = opts || {};
    var hoursPerWeek = pos(o.hoursPerWeek) > 0 ? pos(o.hoursPerWeek) : 40;
    var weeksPerYear = pos(o.weeksPerYear) > 0 ? pos(o.weeksPerYear) : 52;
    var grossAnnual = o.inputMode === 'hourly' && o.hourlyWage != null
      ? pos(o.hourlyWage) * hoursPerWeek * weeksPerYear
      : pos(o.grossAnnual);

    var salSacInput = pos(o.salarySacrifice != null ? o.salarySacrifice : o.k401Value);
    var salSacType = (o.k401Type === 'usd' || o.k401Type === '$') ? 'usd' : 'pct';
    var salarySacrifice = salSacType === 'pct'
      ? Math.min(grossAnnual, grossAnnual * (salSacInput / 100))
      : Math.min(grossAnnual, salSacInput);

    var taxableIncome = Math.max(0, grossAnnual - salarySacrifice);

    // ATO 2026-27 Brackets: 0% <= 18,200; 15% <= 45,000; 30% <= 135,000; 37% <= 190,000; 45% > 190,000
    var atoRes = calcProgressive(
      taxableIncome,
      [18200, 45000, 135000, 190000, Infinity],
      [0.0, 0.15, 0.30, 0.37, 0.45]
    );

    // Low Income Tax Offset (LITO): up to $700 tapering 37,500-66,667
    var lito = 0;
    if (taxableIncome > 0 && taxableIncome <= 37500) {
      lito = 700;
    } else if (taxableIncome > 37500 && taxableIncome <= 45000) {
      lito = 700 - (taxableIncome - 37500) * 0.05;
    } else if (taxableIncome > 45000 && taxableIncome <= 66667) {
      lito = Math.max(0, 325 - (taxableIncome - 45000) * 0.015);
    }
    var incomeTax = Math.max(0, atoRes.tax - lito);

    // Medicare Levy: 2% (shaded below $27,222)
    var medicareLevy = 0;
    if (taxableIncome > 27222) {
      var fullLevy = taxableIncome * 0.02;
      var shadeLimit = 34027;
      if (taxableIncome < shadeLimit) {
        medicareLevy = Math.min(fullLevy, (taxableIncome - 27222) * 0.10);
      } else {
        medicareLevy = fullLevy;
      }
    }

    var extraWithholding = pos(o.extraWithholding);
    var totalTax = incomeTax + medicareLevy;
    var netAnnual = Math.max(0, grossAnnual - salarySacrifice - totalTax - extraWithholding);
    var effectiveRate = grossAnnual > 0 ? (totalTax / grossAnnual) * 100 : 0;
    var hoursPerYear = o.inputMode === 'hourly' ? (hoursPerWeek * weeksPerYear) : 2080;

    return {
      country: 'au',
      currency: 'AUD',
      grossAnnual: round2(grossAnnual),
      salarySacrifice: round2(salarySacrifice),
      taxableIncome: round2(taxableIncome),
      lito: round2(lito),
      fedTax: round2(incomeTax),
      incomeTax: round2(incomeTax),
      ficaTotal: round2(medicareLevy),
      medicareLevy: round2(medicareLevy),
      stateTax: 0,
      localTax: 0,
      marginalFedRate: round2(atoRes.marginalRate * 100),
      extraWithholding: round2(extraWithholding),
      totalTax: round2(totalTax),
      netAnnual: round2(netAnnual),
      effectiveRate: round2(effectiveRate),
      periods: buildFrequencySplit(grossAnnual, netAnnual, totalTax, salarySacrifice, 0, hoursPerYear)
    };
  }

  function solveNetToGrossWith(calcFn, targetNetAnnual, opts) {
    var target = pos(targetNetAnnual);
    var baseOpts = {};
    if (opts) {
      var keys = Object.keys(opts);
      for (var i = 0; i < keys.length; i++) {
        baseOpts[keys[i]] = opts[keys[i]];
      }
    }
    baseOpts.inputMode = 'annual';

    if (target <= 0) {
      baseOpts.grossAnnual = 0;
      var zeroRes = calcFn(baseOpts);
      zeroRes.targetNetAnnual = 0;
      zeroRes.solvedGrossAnnual = zeroRes.grossAnnual;
      return zeroRes;
    }

    var lo = target;
    var hi = Math.max(target * 2.5, 50000);
    for (var expand = 0; expand < 6; expand++) {
      baseOpts.grossAnnual = hi;
      if (calcFn(baseOpts).netAnnual >= target) break;
      hi *= 2;
    }

    for (var iter = 0; iter < 64; iter++) {
      var mid = (lo + hi) * 0.5;
      baseOpts.grossAnnual = mid;
      var testRes = calcFn(baseOpts);
      if (testRes.netAnnual < target) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    var solvedGross = round2((lo + hi) * 0.5);
    baseOpts.grossAnnual = solvedGross;
    var finalRes = calcFn(baseOpts);
    finalRes.targetNetAnnual = round2(target);
    finalRes.solvedGrossAnnual = round2(finalRes.grossAnnual);
    return finalRes;
  }

  function solveUSNetToGross(targetNetAnnual, opts) {
    return solveNetToGrossWith(calcUSSalary, targetNetAnnual, opts);
  }

  function solveUKNetToGross(targetNetAnnual, opts) {
    return solveNetToGrossWith(calcUKSalary, targetNetAnnual, opts);
  }

  function solveCANetToGross(targetNetAnnual, opts) {
    return solveNetToGrossWith(calcCASalary, targetNetAnnual, opts);
  }

  function solveAUNetToGross(targetNetAnnual, opts) {
    return solveNetToGrossWith(calcAUSalary, targetNetAnnual, opts);
  }

  // Split Tool 1: Hourly to Salary Calculator
  function calcHourlyToSalary(opts) {
    var o = opts || {};
    var hourlyWage = pos(o.hourlyWage);
    var hoursPerWeek = pos(o.hoursPerWeek) > 0 ? pos(o.hoursPerWeek) : 40;
    var weeksPerYear = pos(o.weeksPerYear) > 0 ? pos(o.weeksPerYear) : 52;
    var grossAnnual = hourlyWage * hoursPerWeek * weeksPerYear;

    var res = calcUSSalary({
      grossAnnual: grossAnnual,
      filingStatus: o.filingStatus || 'single',
      stateCode: o.stateCode || 'CA',
      k401Value: pos(o.k401Pct != null ? o.k401Pct : o.k401Value),
      k401Type: o.k401Type || 'pct',
      hsaAnnual: pos(o.hsaAnnual),
      healthAnnual: pos(o.healthAnnual)
    });

    var totalHours = hoursPerWeek * weeksPerYear;
    var netHourly = totalHours > 0 ? res.netAnnual / totalHours : 0;

    return {
      hourlyWage: round2(hourlyWage),
      hoursPerWeek: hoursPerWeek,
      weeksPerYear: weeksPerYear,
      totalHours: totalHours,
      grossAnnual: res.grossAnnual,
      grossMonthly: round2(res.grossAnnual / 12),
      grossBiweekly: round2(res.grossAnnual / 26),
      grossWeekly: round2(res.grossAnnual / 52),
      netAnnual: res.netAnnual,
      netMonthly: round2(res.netAnnual / 12),
      netBiweekly: round2(res.netAnnual / 26),
      netWeekly: round2(res.netAnnual / 52),
      netHourly: round2(netHourly),
      fedTax: res.fedTax,
      ficaTotal: res.ficaTotal,
      stateTax: res.stateTax,
      k401: res.k401,
      totalTax: res.totalTax,
      effectiveRate: res.effectiveRate,
      filingStatus: res.filingStatus,
      stateCode: res.stateCode,
      stateName: res.stateName
    };
  }

  // Split Tool 2: Bonus Tax Calculator (22% Flat vs Aggregate vs True Marginal)
  function calcBonusTax(opts) {
    var o = opts || {};
    var baseSalary = pos(o.baseSalary);
    var bonusAmount = pos(o.bonusAmount);
    var status = US_STD_DEDUCTION_2026[o.filingStatus] ? o.filingStatus : 'single';
    var stateCode = (o.stateCode || 'CA').toUpperCase();
    var k401Pct = Math.min(100, pos(o.k401Pct));
    var method = (o.method || o.withholdingMethod || 'flat').toLowerCase();

    var base401k = Math.min(US_401K_LIMIT_2026, baseSalary * (k401Pct / 100));
    var bonus401kRaw = bonusAmount * (k401Pct / 100);
    var bonus401k = Math.min(bonus401kRaw, Math.max(0, US_401K_LIMIT_2026 - base401k), bonusAmount);
    var bonusTaxableWages = Math.max(0, bonusAmount - bonus401k);

    // FICA on bonus (aware of $184,500 SS cap already consumed by baseSalary)
    var remSSCap = Math.max(0, US_SS_WAGE_BASE_2026 - baseSalary);
    var bonusSS = Math.min(bonusAmount, remSSCap) * US_SS_RATE;
    var bonusMed = bonusAmount * US_MED_RATE;
    var addThresh = US_ADD_MEDICARE_THRESHOLD[status];
    var bonusAddMed = Math.max(0, (baseSalary + bonusAmount) - addThresh) * US_ADD_MED_RATE -
      Math.max(0, baseSalary - addThresh) * US_ADD_MED_RATE;
    var bonusFica = bonusSS + bonusMed + Math.max(0, bonusAddMed);

    // Method 1: IRS Flat Supplemental Rate (22% up to $1M, 37% above $1M)
    var under1M = Math.min(bonusTaxableWages, 1000000);
    var over1M = Math.max(0, bonusTaxableWages - 1000000);
    var flatFed = under1M * 0.22 + over1M * 0.37;
    var stMeta = US_STATES_2026[stateCode] || US_STATES_2026.NONE;
    var stateSuppRate = stMeta.supp || 0;
    var flatStateBase = stateCode === 'PA' ? bonusAmount : bonusTaxableWages;
    var flatState = flatStateBase * stateSuppRate;
    var flatTotalWithholding = flatFed + flatState + bonusFica;
    var flatNetBonus = Math.max(0, bonusAmount - bonus401k - flatTotalWithholding);

    // Method 2: Aggregate Paycheck Withholding (combined on 1 biweekly check, annualized x26)
    var basePeriodGross = baseSalary / 26;
    var basePeriod401k = base401k / 26;
    var basePeriodRes = calcUSSalary({
      grossAnnual: baseSalary,
      filingStatus: status,
      stateCode: stateCode,
      k401Value: base401k,
      k401Type: 'usd'
    });
    var aggAnnualizedGross = (basePeriodGross + bonusAmount) * 26;
    var aggAnnualized401k = (basePeriod401k + bonus401k) * 26;
    var aggFedTaxable = Math.max(0, aggAnnualizedGross - aggAnnualized401k - US_STD_DEDUCTION_2026[status]);
    var aggAnnualFed = calcProgressive(aggFedTaxable, US_FED_BRACKETS_2026[status], US_FED_RATES_2026).tax;
    var aggFed = Math.max(0, (aggAnnualFed / 26) - (basePeriodRes.fedTax / 26));
    var aggAnnualState = calcUSStateTax(
      stateCode === 'PA' ? aggAnnualizedGross : Math.max(0, aggAnnualizedGross - aggAnnualized401k),
      stateCode,
      status
    ).tax;
    var aggState = Math.max(0, (aggAnnualState / 26) - (basePeriodRes.stateTax / 26));
    var aggTotalWithholding = aggFed + aggState + bonusFica;
    var aggNetBonus = Math.max(0, bonusAmount - bonus401k - aggTotalWithholding);

    // Method 3: True Annual Marginal Tax Impact on (salary + bonus)
    var combinedRes = calcUSSalary({
      grossAnnual: baseSalary + bonusAmount,
      filingStatus: status,
      stateCode: stateCode,
      k401Value: base401k + bonus401k,
      k401Type: 'usd'
    });
    var trueMarginalFed = Math.max(0, combinedRes.fedTax - basePeriodRes.fedTax);
    var trueMarginalState = Math.max(0, combinedRes.stateTax - basePeriodRes.stateTax);
    var trueTotalTax = trueMarginalFed + trueMarginalState + bonusFica;
    var trueNetBonus = Math.max(0, bonusAmount - bonus401k - trueTotalTax);

    var selectedTotalWithholding = method === 'aggregate' ? aggTotalWithholding : flatTotalWithholding;
    var selectedNetBonus = method === 'aggregate' ? aggNetBonus : flatNetBonus;
    var overWithheldDelta = selectedTotalWithholding - trueTotalTax;

    return {
      baseSalary: round2(baseSalary),
      bonusAmount: round2(bonusAmount),
      filingStatus: status,
      stateCode: stateCode,
      stateName: stMeta.name,
      method: method,
      bonus401k: round2(bonus401k),
      bonusSS: round2(bonusSS),
      bonusMed: round2(bonusMed + Math.max(0, bonusAddMed)),
      bonusFica: round2(bonusFica),
      flatFedWithholding: round2(flatFed),
      flatStateWithholding: round2(flatState),
      flatTotalWithholding: round2(flatTotalWithholding),
      flatNetBonus: round2(flatNetBonus),
      aggFedWithholding: round2(aggFed),
      aggStateWithholding: round2(aggState),
      aggTotalWithholding: round2(aggTotalWithholding),
      aggNetBonus: round2(aggNetBonus),
      trueMarginalFedTax: round2(trueMarginalFed),
      trueMarginalStateTax: round2(trueMarginalState),
      trueTotalTaxOnBonus: round2(trueTotalTax),
      trueNetBonus: round2(trueNetBonus),
      selectedNetBonus: round2(selectedNetBonus),
      overWithheldDelta: round2(overWithheldDelta)
    };
  }

  // Split Tool 3: Overtime Paycheck Calculator (with OBBB Qualified Overtime Deduction check)
  function calcOvertimePaycheck(opts) {
    var o = opts || {};
    var hourlyWage = pos(o.hourlyWage);
    var regHours = pos(o.regHours);
    var otHours = pos(o.otHours);
    var dtHours = pos(o.dtHours);
    var freq = (o.payFreq || o.freq || 'biweekly').toLowerCase();
    var periodsMap = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };
    var periods = periodsMap[freq] || 26;
    var status = US_STD_DEDUCTION_2026[o.filingStatus] ? o.filingStatus : 'single';
    var stateCode = (o.stateCode || 'CA').toUpperCase();
    var obbbEnabled = Boolean(o.obbbEnabled);

    var regPay = hourlyWage * regHours;
    var otPay = hourlyWage * 1.5 * otHours;
    var dtPay = hourlyWage * 2.0 * dtHours;
    var grossCheck = regPay + otPay + dtPay;

    var annualGrossWithOt = grossCheck * periods;
    var annualGrossBase = regPay * periods;

    var baseRes = calcUSSalary({
      grossAnnual: annualGrossBase,
      filingStatus: status,
      stateCode: stateCode
    });

    // OBBB Qualified Overtime Half-Time Deduction (IRC Sec. 225, max $12.5k Single/HoH, $25k MFJ, $0 MFS)
    // Qualified OT is the 0.5x FLSA overtime premium; phased out $100 per $1,000 over $150k ($300k MFJ)
    var otPremiumPerCheck = 0.5 * hourlyWage * (otHours + dtHours);
    var annualOtPremium = otPremiumPerCheck * periods;
    var obbbCap = status === 'mfj' ? 25000 : (status === 'mfs' ? 0 : 12500);
    var obbbPhaseStart = status === 'mfj' ? 300000 : 150000;
    var obbbReduction = Math.max(0, annualGrossWithOt - obbbPhaseStart) * 0.10;
    var obbbMaxAllowed = Math.max(0, obbbCap - obbbReduction);
    var obbbDeductionAnnual = obbbEnabled ? Math.min(annualOtPremium, obbbMaxAllowed) : 0;

    var withOtNoObbb = calcUSSalary({
      grossAnnual: annualGrossWithOt,
      filingStatus: status,
      stateCode: stateCode
    });

    var fedTaxableWithObbb = Math.max(0, withOtNoObbb.agi - US_STD_DEDUCTION_2026[status] - obbbDeductionAnnual);
    var fedAnnualWithObbb = calcProgressive(fedTaxableWithObbb, US_FED_BRACKETS_2026[status], US_FED_RATES_2026).tax;
    var obbbTaxSavingsAnnual = obbbEnabled ? Math.max(0, withOtNoObbb.fedTax - fedAnnualWithObbb) : 0;

    var fedTaxCheck = (obbbEnabled ? fedAnnualWithObbb : withOtNoObbb.fedTax) / periods;
    var ficaCheck = withOtNoObbb.ficaTotal / periods;
    var stateTaxCheck = withOtNoObbb.stateTax / periods;
    var totalTaxCheck = fedTaxCheck + ficaCheck + stateTaxCheck;
    var netCheck = Math.max(0, grossCheck - totalTaxCheck);
    var effRate = grossCheck > 0 ? (totalTaxCheck / grossCheck) * 100 : 0;

    var baseNetCheck = baseRes.netAnnual / periods;
    var otNetGain = netCheck - baseNetCheck;
    var totalExtraHours = otHours + dtHours;
    var otNetPerHour = totalExtraHours > 0 ? otNetGain / totalExtraHours : 0;

    return {
      hourlyWage: round2(hourlyWage),
      regHours: regHours,
      otHours: otHours,
      dtHours: dtHours,
      payFreq: freq,
      periods: periods,
      filingStatus: status,
      stateCode: stateCode,
      stateName: withOtNoObbb.stateName,
      regPay: round2(regPay),
      otPay: round2(otPay),
      dtPay: round2(dtPay),
      grossCheck: round2(grossCheck),
      fedTaxCheck: round2(fedTaxCheck),
      ficaCheck: round2(ficaCheck),
      stateTaxCheck: round2(stateTaxCheck),
      totalTaxCheck: round2(totalTaxCheck),
      netCheck: round2(netCheck),
      effRate: round2(effRate),
      baseNetCheck: round2(baseNetCheck),
      otNetGain: round2(otNetGain),
      otNetPerHour: round2(otNetPerHour),
      obbbEnabled: obbbEnabled,
      obbbDeductionAnnual: round2(obbbDeductionAnnual),
      obbbTaxSavingsCheck: round2(obbbTaxSavingsAnnual / periods)
    };
  }

  return {
    US_STD_DEDUCTION_2026: US_STD_DEDUCTION_2026,
    US_FED_RATES_2026: US_FED_RATES_2026,
    US_FED_BRACKETS_2026: US_FED_BRACKETS_2026,
    US_SS_WAGE_BASE_2026: US_SS_WAGE_BASE_2026,
    US_401K_LIMIT_2026: US_401K_LIMIT_2026,
    US_HSA_LIMIT_IND_2026: US_HSA_LIMIT_IND_2026,
    US_HSA_LIMIT_FAM_2026: US_HSA_LIMIT_FAM_2026,
    US_LOCAL_PRESETS: US_LOCAL_PRESETS,
    US_STATES_2026: US_STATES_2026,
    UK_STUDENT_LOANS_2026: UK_STUDENT_LOANS_2026,
    CA_PROVINCES_2026: CA_PROVINCES_2026,
    calcUSSalary: calcUSSalary,
    solveUSNetToGross: solveUSNetToGross,
    calcUKSalary: calcUKSalary,
    solveUKNetToGross: solveUKNetToGross,
    calcCASalary: calcCASalary,
    solveCANetToGross: solveCANetToGross,
    calcAUSalary: calcAUSalary,
    solveAUNetToGross: solveAUNetToGross,
    calcHourlyToSalary: calcHourlyToSalary,
    calcBonusTax: calcBonusTax,
    calcOvertimePaycheck: calcOvertimePaycheck
  };
}));
