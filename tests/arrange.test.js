const A = require('../js/arrange.js'), eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? p++ : (f++, console.log('FAIL', n, JSON.stringify(a), JSON.stringify(b))); }; let p = 0, f = 0;
const all = [...A.COLS.flat()].sort();
eq('بلا حفظ يرجع الأصلي', A.full(null, A.COLS), A.COLS); eq('القائمة الواحدة فيها كل الخانات', A.ONE.flat().sort(), all); eq('لكل خانة اسم', Object.keys(A.NAMES).sort(), all);
eq('المكرر والمجهول يُشال ولا تضيع خانة', A.full([['water', 'water', 'zzz'], [], ['hero']], A.COLS).flat().sort(), all);
eq('الترتيب المحفوظ يبقى', A.full([['water', 'hero']], A.ONE)[0].indexOf('water') < A.full([['water', 'hero']], A.ONE)[0].indexOf('hero'), true);
eq('حفظ تالف', A.full('x', A.COLS), A.COLS);
eq('المخفي يبقى بعد جاره', A.merge([['a', 'b', 'c'], ['d']], [['c', 'a'], ['d']]), [['c', 'a', 'b'], ['d']]); eq('المخفي أول العمود', A.merge([['a', 'b'], ['d']], [['b'], ['d']]), [['a', 'b'], ['d']]);
eq('سهم تحت', A.step([['a', 'b'], ['c']], 'a', 1), [['b', 'a'], ['c']]); eq('سهم إلى العمود التالي', A.step([['a', 'b'], ['c']], 'b', 1), [['a'], ['b', 'c']]); eq('سهم إلى السابق', A.step([['a'], ['c']], 'c', -1), [['a', 'c'], []]); eq('أول خانة لا ترتفع', A.step([['a'], ['c']], 'a', -1), [['a'], ['c']]);
console.log(p + ' passed, ' + f + ' failed'); process.exit(f ? 1 : 0);
