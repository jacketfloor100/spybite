// Accessory sprites use half the creature's unit, so each color block stays crisp as it approaches.
const regaliaSprites = {
  Instant: {
    palette: { K:'#142145', a:'#2f4c93', c:'#578ee1', d:'#8cd6fa', e:'#ddfcff', g:'#46f3ec' },
    art: [
      'KK.........',
      'KeKK.......',
      'KdeKKK.....',
      '.KddcKK....',
      '.KeddaKK...',
      '..KcddaKKK.',
      '..KcdccdaKK',
      '...KccagcaK',
      '....KaagcKK',
      '.....KKKK..'
    ]
  },
  Haiku: {
    palette: { K:'#172d34', a:'#176657', c:'#21a684', d:'#63db9c', e:'#b7ffd1', g:'#f4ffe0' },
    art: [
      '..KKKKKKKKKKKKKKKKKKKKKK....',
      '.KccccccccccccccccccccccKK..',
      'KdedddddedddddeededddddcaKK.',
      'KcccccccccccccccccccccddgcaK',
      '.KaaaaaaaaaaaaaaaaaacddecKK',
      '..KKKKKKKKKKKKKKKKKKKKaddcK.',
      '.....................KccacK.',
      '......................KcaacK',
      '......................KaaKK.',
      '......................KKK...',
      '.......................K....'
    ]
  },
  Sonnet: {
    palette: { K:'#1b234a', a:'#3349a2', c:'#526fea', d:'#74beff', e:'#bef5ff', g:'#f6ffff' },
    art: [
      '.........K.........',
      '........KeK........',
      '.......KedcK.......',
      'K.....KegddaK.....K',
      'KKa...KdddccK...aKK',
      'KcKa..KccacaK..aKcK',
      '.KdaKK.KadaK.KKacK.',
      '..KddaK.KaK.KaccK..',
      '...KcdaddKddadcK...',
      '....KaccaaaccaK....',
      '.....KKKKKKKKK.....'
    ]
  },
  Opus: {
    palette: { K:'#381b34', a:'#a75a22', c:'#e49b31', d:'#ffd270', e:'#fff0bb', g:'#ed527b', h:'#fff2f3' },
    art: [
      '..........KKK..........',
      '..KK.....KedeK.....KK..',
      '.KedK...KedcdcK...KdcK.',
      'KedddKKKddcdcddKKKddcaK',
      'KedcdddedddgddddddcdcaK',
      '.KdddddeddhggddddddcaK.',
      '.KdcddddddgggddddcacaK.',
      '..KeedeeeedcdeeeeddaK..',
      '..KcccccccaacccccccaK..',
      '...KKKKKKKKKKKKKKKKK...'
    ]
  },
  Fable: {
    palette: { K:'#201534', a:'#49316d', c:'#7049ad', d:'#a66de9', e:'#dea6ff', g:'#ffd87d', h:'#fff1bc' },
    art: [
      '......KKKKKKK.........',
      '.....KeecddaaK........',
      '....KddcddKKK.........',
      '....KdcdddcK..........',
      '...KdcddddcK..........',
      '...KdcdddddK..........',
      '..KdcgggggacK.........',
      'KKddggchgggacKKKKKKKK.',
      'KededcchccecddddddcaKK',
      '.KKcddddccdddddddacaK.',
      '...KKKKKKKKKKKKKKKKK..'
    ]
  },
  Mythos: {
    palette: { K:'#30172e', a:'#76233c', c:'#b93248', d:'#f45c60', e:'#ffa58a', g:'#ffe0b8' },
    art: [
      '.KK............',
      'KgeK...........',
      'KedK...........',
      'KddK...........',
      'KddcK..........',
      '.KdecK.........',
      '.KddcKK........',
      '..KccccKK......',
      '...KcddcaKK....',
      '....KcccccaK...',
      '.....KKaaaaK...',
      '.......KKKK....'
    ]
  },
  Gov: {
    palette: { K:'#151b37', a:'#2c3f63', c:'#487384', d:'#54d7c9', e:'#b9fff7', g:'#97ffe3', r:'#ff586f' },
    art: [
      '..KKKKKKKKKK.....KKKKKKKKKK..',
      '.KcccccccccaK...KcccccccccaK.',
      'KKcdddddddcaKKKKKcdddddddcaKK',
      'KacddeeedcaaacccacddgggdcaaKK',
      'KKcddddddcaKKKKKKcddddddcaKKK',
      '.KcdddddcaK.....KcdddddcaKrK.',
      '..KKKKKKKKK.....KKKKKKKKKKK..'
    ]
  }
};

function regalia(x, bottom, w, t, id, family, attack = 0) {
  if (!Object.hasOwn(regaliaSprites, family)) return;
  const sprite = regaliaSprites[family];
  const unit = w / 16;
  const cell = unit / 2;
  const step = sin(11 * t + id * 5);
  const bob = abs(step) * unit * .56;
  const bodyY = round(bottom - w * .66 - bob);
  const projectedX = round(x);
  const back = projectedX > C ? -1 : 1;
  const shift = clamp(abs(C - projectedX) / W * 3, .16, 1);
  const bodyX = round(projectedX + back * max(1, round(shift * unit * .94)) * .5);
  const width = max(...sprite.art.map(row => row.length));

  function drawSprite(offsetX, offsetY, mirror = false) {
    for (const [rowIndex, row] of sprite.art.entries()) {
      const top = round(bodyY + (offsetY + rowIndex) * cell);
      const height = round(bodyY + (offsetY + rowIndex + 1) * cell) - top;
      for (let start = 0; start < row.length;) {
        const value = row[start];
        let end = start + 1;
        while (end < row.length && row[end] === value) end++;
        if (value !== '.') {
          const col = mirror ? width - end : start;
          const left = round(bodyX + (offsetX + col) * cell);
          const right = round(bodyX + (offsetX + col + end - start) * cell);
          rect(left, top, right - left, height, sprite.palette[value]);
        }
        start = end;
      }
    }
  }

  switch (family) {
    case 'Instant': {
      const flap = sin(t * 24 + id) * 1.3;
      drawSprite(-17.2, -5.3 + flap - attack);
      drawSprite(17.2 - width, -5.3 - flap - attack, true);
      break;
    }
    case 'Haiku':
      drawSprite(-12.9, -2.2);
      break;
    case 'Sonnet': {
      const float = sin(t * 4 + id) * .55;
      drawSprite(-width / 2, -8.5 + float);
      break;
    }
    case 'Opus':
      drawSprite(-width / 2, -7);
      break;
    case 'Fable':
      drawSprite(-width / 2, -8.1);
      break;
    case 'Mythos':
      drawSprite(-14, -8.25);
      drawSprite(14 - width, -8.25, true);
      break;
    case 'Gov':
      drawSprite(-width / 2, 2.8);
      break;
  }
}
