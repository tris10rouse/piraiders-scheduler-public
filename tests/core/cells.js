const S = require('./_shared.js');
const { C, T, assert } = S;
const G = [[true, true, false, true], [false, false, false, false], [true, true, false, true]];

T('R-136: arrows move the highlight to the next cell, skipping what is not a cell, and stop at the edges', () => {
  assert.deepEqual(C.cellMove('ArrowRight', { r: 0, c: 1 }, G), { r: 0, c: 3 }, 'skips the tag column');
  assert.deepEqual(C.cellMove('ArrowLeft', { r: 0, c: 3 }, G), { r: 0, c: 1 });
  assert.deepEqual(C.cellMove('ArrowDown', { r: 0, c: 0 }, G), { r: 2, c: 0 }, 'skips the hidden row');
  assert.deepEqual(C.cellMove('ArrowUp', { r: 2, c: 3 }, G), { r: 0, c: 3 });
  assert.equal(C.cellMove('ArrowUp', { r: 0, c: 0 }, G), null, 'first row');
  assert.equal(C.cellMove('ArrowDown', { r: 2, c: 1 }, G), null, 'last row');
  assert.equal(C.cellMove('ArrowLeft', { r: 2, c: 0 }, G), null, 'first column');
  assert.equal(C.cellMove('ArrowRight', { r: 2, c: 3 }, G), null, 'last column');
});

T('R-136: Home and End go to the row’s first and last cell; other keys and bad input move nothing', () => {
  assert.deepEqual(C.cellMove('Home', { r: 0, c: 3 }, G), { r: 0, c: 0 });
  assert.deepEqual(C.cellMove('End', { r: 2, c: 0 }, G), { r: 2, c: 3 });
  assert.equal(C.cellMove('Home', { r: 0, c: 0 }, G), null, 'already there');
  assert.equal(C.cellMove('Enter', { r: 0, c: 0 }, G), null);
  assert.equal(C.cellMove('ArrowDown', {}, G), null);
  assert.equal(C.cellMove('ArrowDown', { r: 0, c: 0 }, []), null);
  assert.deepEqual(C.cellMove('ArrowDown', { r: 0, c: 1 }, [[true, true], [true]]), null, 'a shorter row has nothing under it');
});

T('R-136 part 3: a cell that spans two columns (an Events › Grid shift row) is one stop for the arrows', () => {
  const W = [[true, true, true, true], [0, 2, 2, 3]];
  assert.deepEqual(C.cellMove('ArrowDown', { r: 0, c: 2 }, W), { r: 1, c: 1 }, 'down onto the wide cell lands where it starts');
  assert.deepEqual(C.cellMove('ArrowRight', { r: 1, c: 1 }, W), { r: 1, c: 3 }, 'right skips the wide cell’s second column');
  assert.deepEqual(C.cellMove('ArrowLeft', { r: 1, c: 3 }, W), { r: 1, c: 1 }, 'left lands on its start');
  assert.deepEqual(C.cellMove('ArrowUp', { r: 1, c: 2 }, W), { r: 0, c: 1 }, 'from inside the wide cell: up from where it starts');
  assert.deepEqual(C.cellMove('End', { r: 1, c: 1 }, W), { r: 1, c: 3 });
  assert.equal(C.cellMove('Home', { r: 1, c: 2 }, W), null, 'already on the first cell');
});
