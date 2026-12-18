// Identity board: switches the specimen between the three apps and two themes.
(function () {
  var apps = {
    m: {
      letter: 'M',
      mark: 'brand/quion-m.svg',
      left: ['Queries', ['Sales', 'Regions', 'Calendar', 'Sales by Region']],
      right: ['Applied steps', ['Source', 'Promoted Headers', 'Changed Type', 'Grouped Rows']],
      code: '= Table.Group(#"Changed Type", {"Region"}, {{"Revenue", each List.Sum([Revenue]), type number}})',
      status: '5 rows · 2 columns · 12 ms · 4 of 4 functions supported'
    },
    d: {
      letter: 'D',
      mark: 'brand/quion-d.svg',
      left: ['Model', ['Sales', 'Product', 'Calendar', 'Measures']],
      right: ['Filter context', ['Calendar[Year] = 2026', 'Product[Category] = "Bikes"', 'Sales → Product', 'Context transition ×1']],
      code: 'Revenue := SUMX ( Sales, Sales[Qty] * Sales[Price] )',
      status: '5 rows · 2 columns · 9 ms · trace available for every cell'
    },
    v: {
      letter: 'V',
      mark: 'brand/quion-v.svg',
      left: ['Modules', ['ThisWorkbook', 'Sheet1', 'modImport', 'modMargin']],
      right: ['Locals', ['ws = "Sales"', 'lastRow = 6', 'r = 4', 'margin = 0.31']],
      code: 'Cells(r, 5).Value = Cells(r, 3).Value - Cells(r, 4).Value',
      status: 'Paused at line 14 · 3 cells changed · 9 of 9 members emulated'
    }
  };

  var spec = document.getElementById('spec');
  if (!spec) return;

  function fillList(id, items) {
    var el = document.getElementById(id);
    el.textContent = '';
    items.forEach(function (text, i) {
      var li = document.createElement('li');
      li.textContent = text;
      if (i === items.length - 1) li.className = 'is-on';
      el.appendChild(li);
    });
  }

  function setApp(key) {
    var a = apps[key];
    spec.setAttribute('data-app', key);
    document.getElementById('spec-mark').src = a.mark;
    document.getElementById('spec-letter').textContent = a.letter;
    document.getElementById('spec-left-h').textContent = a.left[0];
    document.getElementById('spec-right-h').textContent = a.right[0];
    fillList('spec-left', a.left[1]);
    fillList('spec-right', a.right[1]);
    document.getElementById('spec-code').textContent = a.code;
    document.getElementById('spec-status-text').textContent = a.status;
  }

  function press(group, button) {
    document.querySelectorAll('[data-group="' + group + '"]').forEach(function (b) {
      b.setAttribute('aria-pressed', b === button ? 'true' : 'false');
    });
  }

  document.querySelectorAll('[data-set-app]').forEach(function (b) {
    b.addEventListener('click', function () {
      setApp(b.getAttribute('data-set-app'));
      press('app', b);
    });
  });

  document.querySelectorAll('[data-set-theme]').forEach(function (b) {
    b.addEventListener('click', function () {
      spec.setAttribute('data-theme', b.getAttribute('data-set-theme'));
      press('theme', b);
    });
  });
})();
