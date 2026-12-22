const S = require('./_shared.js');
const { C, T, assert } = S;

T('R-168: slidesEta: no guess before the first pictures are back, then the pace so far; never negative; whole seconds', () => {
  assert.equal(C.slidesEta(0, 12, 0), null, 'nothing back yet');
  assert.equal(C.slidesEta(0, 12, 5000), null, 'no picture yet: no pace');
  assert.equal(C.slidesEta(3, 12, 6000), 18, '2 s a slide, 9 left');
  assert.equal(C.slidesEta(3, 12, 6400), 19, 'rounded to whole seconds');
  assert.equal(C.slidesEta(12, 12, 24000), 0, 'all done');
  assert.equal(C.slidesEta(14, 12, 24000), 0, 'never negative');
  assert.equal(C.SLIDES_BATCH, 3, 'three slides a call');
});

T('R-168: slidesEtaWords and slidesBarWords say it the way the window shows it', () => {
  assert.equal(C.slidesEtaWords(null), 'Working out the time…');
  assert.equal(C.slidesEtaWords(1), 'almost done');
  assert.equal(C.slidesEtaWords(9), 'about 9 seconds left');
  assert.equal(C.slidesEtaWords(59.4), 'about 59 seconds left');
  assert.equal(C.slidesEtaWords(65), 'about 1 minute left');
  assert.equal(C.slidesEtaWords(150), 'about 3 minutes left');
  assert.equal(C.slidesBarWords(3, 12), 'Slide 4 of 12');
  assert.equal(C.slidesBarWords(0, 1), 'Slide 1 of 1');
  assert.equal(C.slidesBarWords(12, 12), '12 slides done');
});

T('R-168: slidesStepWords: each line of the window’s list', () => {
  assert.equal(C.slidesStepWords('open', { deck: 'Testing Slide Import', slides: 3, n: 3 }), 'Opened Testing Slide Import: 3 slides');
  assert.equal(C.slidesStepWords('open', { deck: 'Big deck.pptx', slides: 95, n: 80 }), 'Opened Big deck.pptx: 95 slides (pictures of the first 80)');
  assert.equal(C.slidesStepWords('open', { deck: 'One', slides: 1, n: 1 }), 'Opened One: 1 slide');
  assert.equal(C.slidesStepWords('folder', { where: 'Media › Arena Playback › Events › 2027-01-08 Banquet › One slides' }), 'Folder: Media › Arena Playback › Events › 2027-01-08 Banquet › One slides');
  assert.equal(C.slidesStepWords('pic', { i: 2 }), 'Picture of slide 2');
  assert.equal(C.slidesStepWords('shortcut'), 'Shortcut to the deck');
  assert.equal(C.slidesStepWords('old', { n: 1 }), 'Put 1 older picture of this deck in the trash');
  assert.equal(C.slidesStepWords('stopped', { n: 3, total: 12 }), 'Stopped after 3 pictures of 12');
  assert.equal(C.slidesStepWords('button', { label: 'Testing Slide Import', n: 3 }), 'Turned the media “Testing Slide Import” into a slideshow of 3 pictures');
  assert.equal(C.slidesStepWords('nonsense'), '');
});
