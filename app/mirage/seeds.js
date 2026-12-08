export function seedDatabase(server) {
  const cp = server.create('coin', { name: 'CP', value: 0.01 });
  const sp = server.create('coin', { name: 'SP', value: 0.1 });
  const ep = server.create('coin', { name: 'EP', value: 0.5 });
  const gp = server.create('coin', { name: 'GP', value: 1 });
  const pp = server.create('coin', { name: 'PP', value: 10 });

  const d1 = server.create('die', { ceil: 1, floor: 1, name: 'd1', showToUser: false });
  server.create('die', { ceil: 2, floor: 1, name: 'd2', showToUser: true });
  server.create('die', { ceil: 3, floor: 1, name: 'd3', showToUser: true });
  const d4 = server.create('die', { ceil: 4, floor: 1, name: 'd4', showToUser: true });
  const d6 = server.create('die', { ceil: 6, floor: 1, name: 'd6', showToUser: true });
  const d8 = server.create('die', { ceil: 8, floor: 1, name: 'd8', showToUser: true });
  const d10 = server.create('die', { ceil: 10, floor: 1, name: 'd10', showToUser: true });
  server.create('die', { ceil: 12, floor: 1, name: 'd12', showToUser: true });
  const d20 = server.create('die', { ceil: 20, floor: 1, name: 'd20', showToUser: true });
  server.create('die', { ceil: 100, floor: 1, name: 'd100', showToUser: true });

  // Art Objects (DMG tables)
  const artObjects = [
    { name: 'Silver ewer', value: 25 },
    { name: 'Carved bone statuette', value: 25 },
    { name: 'Small gold bracelet', value: 25 },
    { name: 'Gold ring set with bloodstones', value: 250 },
    { name: 'Carved ivory statuette', value: 250 },
    { name: 'Silk robe with gold embroidery', value: 250 },
    { name: 'Silver chalice set with moonstones', value: 750 },
    { name: 'Silver-plated steel longsword with jet set in hilt', value: 750 },
    { name: 'Fine gold chain set with a fire opal', value: 2500 },
    { name: 'Old masterpiece painting', value: 2500 },
    { name: 'Jeweled gold crown', value: 7500 },
    { name: 'Jeweled platinum ring', value: 7500 },
  ];
  for (const art of artObjects) {
    server.create('artObject', art);
  }

  // Gemstones (DMG tables)
  const gemstones = [
    { description: 'opaque mottled deep blue', name: 'Azurite', value: 10 },
    { description: 'opaque light and dark green', name: 'Malachite', value: 10 },
    { description: 'opaque dark gray with red flecks', name: 'Bloodstone', value: 50 },
    { description: 'translucent pale blue', name: 'Chalcedony', value: 50 },
    { description: 'transparent watery gold to rich gold', name: 'Amber', value: 100 },
    { description: 'transparent deep purple', name: 'Amethyst', value: 100 },
    { description: 'transparent dark green', name: 'Alexandrite', value: 500 },
    { description: 'opaque lustrous white, yellow, or pink', name: 'Pearl', value: 500 },
    { description: 'translucent dark green with black mottling and golden flecks', name: 'Black opal', value: 1000 },
    { description: 'transparent deep green', name: 'Emerald', value: 1000 },
    { description: 'translucent lustrous black with glowing highlights', name: 'Black sapphire', value: 5000 },
    { description: 'transparent blue-white, canary, pink, brown, or blue', name: 'Diamond', value: 5000 },
  ];
  for (const gem of gemstones) {
    server.create('gemstone', gem);
  }

  // Magic Items across DMG Tables A-I
  const magicItems = [
    // Table A
    { max: 50, min: 1, name: 'potion of healing', table: 'A' },
    { max: 60, min: 51, name: 'spell scroll (cantrip)', table: 'A' },
    { max: 70, min: 61, name: 'potion of climbing', table: 'A' },
    { max: 90, min: 71, name: 'spell scroll (1st level)', table: 'A' },
    { max: 94, min: 91, name: 'spell scroll (2nd level)', table: 'A' },
    { max: 98, min: 95, name: 'potion of greater healing', table: 'A' },
    { max: 99, min: 99, name: 'bag of holding', table: 'A' },
    { max: 100, min: 100, name: 'driftglobe', table: 'A' },
    // Table B
    { max: 25, min: 1, name: 'potion of greater healing', table: 'B' },
    { max: 45, min: 26, name: 'potion of fire breath', table: 'B' },
    { max: 65, min: 46, name: 'ammunition, +1', table: 'B' },
    { max: 80, min: 66, name: 'alchemy jug', table: 'B' },
    { max: 90, min: 81, name: 'goggles of night', table: 'B' },
    { max: 100, min: 91, name: 'mithral armor', table: 'B' },
    // Table C
    { max: 25, min: 1, name: 'potion of superior healing', table: 'C' },
    { max: 50, min: 26, name: 'spell scroll (4th level)', table: 'C' },
    { max: 75, min: 51, name: 'chime of opening', table: 'C' },
    { max: 100, min: 76, name: 'horseshoes of speed', table: 'C' },
    // Table D
    { max: 35, min: 1, name: 'potion of supreme healing', table: 'D' },
    { max: 70, min: 36, name: 'potion of invisibility', table: 'D' },
    { max: 100, min: 71, name: 'portable hole', table: 'D' },
    // Table E
    { max: 50, min: 1, name: 'spell scroll (8th level)', table: 'E' },
    { max: 80, min: 51, name: 'potion of storm giant strength', table: 'E' },
    { max: 100, min: 81, name: 'sovereign glue', table: 'E' },
    // Table F
    { max: 25, min: 1, name: 'weapon, +1', table: 'F' },
    { max: 50, min: 26, name: 'shield, +1', table: 'F' },
    { max: 75, min: 51, name: 'boots of elvenkind', table: 'F' },
    { max: 100, min: 76, name: 'cloak of protection', table: 'F' },
    // Table G
    { max: 30, min: 1, name: 'weapon, +2', table: 'G' },
    { max: 60, min: 31, name: 'flame tongue', table: 'G' },
    { max: 85, min: 61, name: 'ring of spell storing', table: 'G' },
    { max: 100, min: 86, name: 'sun blade', table: 'G' },
    // Table H
    { max: 35, min: 1, name: 'weapon, +3', table: 'H' },
    { max: 70, min: 36, name: 'staff of power', table: 'H' },
    { max: 100, min: 71, name: 'cloak of arachnida', table: 'H' },
    // Table I
    { max: 35, min: 1, name: 'holy avenger', table: 'I' },
    { max: 70, min: 36, name: 'vorpal sword', table: 'I' },
    { max: 100, min: 71, name: 'ring of three wishes', table: 'I' },
  ];
  for (const item of magicItems) {
    server.create('magicItem', item);
  }

  const addCalc = (attrs) => server.create('diceCalculation', attrs);
  const addRule = (ruleSet, min, max, calcs) => {
    const rule = server.create('treasureRule', { min, max, treasureRuleSet: ruleSet });
    for (const calc of calcs) {
      addCalc({ ...calc, treasureRule: rule });
    }
    return rule;
  };

  // ── Hoard Rules: CR 0–4 ────────────────────────────────────
  let trs = server.create('treasureRuleSet', { minCr: 0, maxCr: 4, treasureType: 'hoard' });
  addCalc({ diceCount: 6, multiplier: 100, coin: cp, die: d6, treasureRuleSet: trs });
  addCalc({ diceCount: 3, multiplier: 100, coin: sp, die: d6, treasureRuleSet: trs });
  addCalc({ diceCount: 2, multiplier: 10, coin: gp, die: d6, treasureRuleSet: trs });

  addRule(trs, 1, 6, [{ diceCount: 0, die: d6, itemType: 'gemstone', itemValue: 10, multiplier: 0 }]);
  addRule(trs, 7, 16, [{ diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 10 }]);
  addRule(trs, 17, 26, [{ diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 }]);
  addRule(trs, 27, 36, [{ diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 50 }]);
  addRule(trs, 37, 44, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 10 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 45, 52, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 53, 60, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 61, 65, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 10 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 66, 70, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 71, 75, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 76, 78, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 10 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 79, 80, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 81, 85, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 86, 92, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d4, itemTable: 'F', itemType: 'magic-item' },
  ]);
  addRule(trs, 93, 97, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d4, itemTable: 'F', itemType: 'magic-item' },
  ]);
  addRule(trs, 98, 99, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d1, itemTable: 'G', itemType: 'magic-item' },
  ]);
  addRule(trs, 100, 100, [
    { diceCount: 2, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d1, itemTable: 'G', itemType: 'magic-item' },
  ]);

  // ── Hoard Rules: CR 5–10 ───────────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 5, maxCr: 10, treasureType: 'hoard' });
  addCalc({ diceCount: 2, multiplier: 100, coin: cp, die: d6, treasureRuleSet: trs });
  addCalc({ diceCount: 2, multiplier: 1000, coin: sp, die: d6, treasureRuleSet: trs });
  addCalc({ diceCount: 6, multiplier: 100, coin: gp, die: d6, treasureRuleSet: trs });
  addCalc({ diceCount: 3, multiplier: 10, coin: pp, die: d6, treasureRuleSet: trs });

  addRule(trs, 1, 4, [{ diceCount: 0, die: d6, itemType: 'gemstone', itemValue: 10, multiplier: 0 }]);
  addRule(trs, 5, 10, [{ diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 }]);
  addRule(trs, 11, 16, [{ diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 50 }]);
  addRule(trs, 17, 22, [{ diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 }]);
  addRule(trs, 23, 28, [{ diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 }]);
  addRule(trs, 29, 32, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 33, 36, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 37, 40, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 41, 44, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d6, itemTable: 'A', itemType: 'magic-item' },
  ]);
  addRule(trs, 45, 49, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 50, 54, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 55, 59, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 60, 63, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d4, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 64, 66, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 67, 69, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 70, 72, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 73, 74, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d4, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 75, 76, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d1, itemTable: 'D', itemType: 'magic-item' },
  ]);
  addRule(trs, 77, 78, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d1, itemTable: 'D', itemType: 'magic-item' },
  ]);
  addRule(trs, 79, 79, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d1, itemTable: 'D', itemType: 'magic-item' },
  ]);
  addRule(trs, 80, 80, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d1, itemTable: 'D', itemType: 'magic-item' },
  ]);
  addRule(trs, 81, 84, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 25 },
    { diceCount: 1, die: d4, itemTable: 'F', itemType: 'magic-item' },
  ]);
  addRule(trs, 85, 88, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 50 },
    { diceCount: 1, die: d4, itemTable: 'F', itemType: 'magic-item' },
  ]);
  addRule(trs, 89, 91, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d4, itemTable: 'F', itemType: 'magic-item' },
  ]);
  addRule(trs, 92, 94, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d4, itemTable: 'F', itemType: 'magic-item' },
  ]);
  addRule(trs, 95, 96, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d4, itemTable: 'G', itemType: 'magic-item' },
  ]);
  addRule(trs, 97, 98, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d4, itemTable: 'G', itemType: 'magic-item' },
  ]);
  addRule(trs, 99, 99, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 100 },
    { diceCount: 1, die: d1, itemTable: 'H', itemType: 'magic-item' },
  ]);
  addRule(trs, 100, 100, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 },
    { diceCount: 1, die: d1, itemTable: 'H', itemType: 'magic-item' },
  ]);

  // ── Hoard Rules: CR 11–16 ──────────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 11, maxCr: 16, treasureType: 'hoard' });
  addCalc({ coin: gp, diceCount: 4, die: d6, multiplier: 1000, treasureRuleSet: trs });
  addCalc({ coin: pp, diceCount: 5, die: d6, multiplier: 100, treasureRuleSet: trs });

  addRule(trs, 1, 3, [{ diceCount: 0, die: d6, itemType: 'gemstone', itemValue: 10, multiplier: 0 }]);
  addRule(trs, 4, 6, [{ diceCount: 2, die: d4, itemType: 'art-object', itemValue: 250 }]);
  addRule(trs, 7, 9, [{ diceCount: 2, die: d4, itemType: 'art-object', itemValue: 750 }]);
  addRule(trs, 10, 12, [{ diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 500 }]);
  addRule(trs, 13, 15, [{ diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 1000 }]);
  addRule(trs, 16, 29, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 750 },
    { diceCount: 1, die: d4, itemTable: 'A', itemType: 'magic-item' },
    { diceCount: 1, die: d6, itemTable: 'B', itemType: 'magic-item' },
  ]);
  addRule(trs, 30, 50, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 500 },
    { diceCount: 1, die: d6, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 51, 66, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 1000 },
    { diceCount: 1, die: d4, itemTable: 'D', itemType: 'magic-item' },
  ]);
  addRule(trs, 67, 74, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 750 },
    { diceCount: 1, die: d1, itemTable: 'E', itemType: 'magic-item' },
  ]);
  addRule(trs, 75, 82, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 1000 },
    { diceCount: 1, die: d1, itemTable: 'F', itemType: 'magic-item' },
    { diceCount: 1, die: d4, itemTable: 'G', itemType: 'magic-item' },
  ]);
  addRule(trs, 83, 92, [
    { diceCount: 2, die: d4, itemType: 'art-object', itemValue: 750 },
    { diceCount: 1, die: d4, itemTable: 'H', itemType: 'magic-item' },
  ]);
  addRule(trs, 93, 100, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 1000 },
    { diceCount: 1, die: d1, itemTable: 'I', itemType: 'magic-item' },
  ]);

  // ── Hoard Rules: CR 17+ ────────────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 17, maxCr: null, treasureType: 'hoard' });
  addCalc({ coin: gp, diceCount: 12, die: d6, multiplier: 1000, treasureRuleSet: trs });
  addCalc({ coin: pp, diceCount: 8, die: d6, multiplier: 1000, treasureRuleSet: trs });

  addRule(trs, 1, 2, [{ diceCount: 0, die: d6, itemType: 'gemstone', itemValue: 10, multiplier: 0 }]);
  addRule(trs, 3, 14, [
    { diceCount: 3, die: d6, itemType: 'gemstone', itemValue: 1000 },
    { diceCount: 1, die: d8, itemTable: 'C', itemType: 'magic-item' },
  ]);
  addRule(trs, 15, 46, [
    { diceCount: 1, die: d10, itemType: 'art-object', itemValue: 2500 },
    { diceCount: 1, die: d6, itemTable: 'D', itemType: 'magic-item' },
  ]);
  addRule(trs, 47, 68, [
    { diceCount: 1, die: d4, itemType: 'art-object', itemValue: 7500 },
    { diceCount: 1, die: d6, itemTable: 'E', itemType: 'magic-item' },
  ]);
  addRule(trs, 69, 72, [
    { diceCount: 1, die: d8, itemType: 'gemstone', itemValue: 5000 },
    { diceCount: 1, die: d4, itemTable: 'G', itemType: 'magic-item' },
  ]);
  addRule(trs, 73, 80, [
    { diceCount: 1, die: d4, itemType: 'art-object', itemValue: 7500 },
    { diceCount: 1, die: d4, itemTable: 'H', itemType: 'magic-item' },
  ]);
  addRule(trs, 81, 100, [
    { diceCount: 1, die: d8, itemType: 'gemstone', itemValue: 5000 },
    { diceCount: 1, die: d4, itemTable: 'I', itemType: 'magic-item' },
  ]);

  // ── Individual Rules: CR 0–4 ───────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 0, maxCr: 4, treasureType: 'individual' });
  addRule(trs, 1, 30, [{ diceCount: 5, die: d6, coin: cp }]);
  addRule(trs, 31, 60, [{ diceCount: 4, die: d6, coin: sp }]);
  addRule(trs, 61, 70, [{ diceCount: 3, die: d6, coin: ep }]);
  addRule(trs, 71, 95, [{ diceCount: 3, die: d6, coin: gp }]);
  addRule(trs, 96, 100, [{ diceCount: 1, die: d6, coin: pp }]);

  // ── Individual Rules: CR 5–10 ──────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 5, maxCr: 10, treasureType: 'individual' });
  addRule(trs, 1, 30, [
    { diceCount: 4, die: d6, coin: cp, multiplier: 100 },
    { diceCount: 1, die: d6, coin: ep, multiplier: 10 },
  ]);
  addRule(trs, 31, 60, [
    { diceCount: 6, die: d6, coin: sp, multiplier: 10 },
    { diceCount: 2, die: d6, coin: gp, multiplier: 10 },
  ]);
  addRule(trs, 61, 70, [
    { diceCount: 3, die: d6, coin: ep, multiplier: 10 },
    { diceCount: 2, die: d6, coin: gp, multiplier: 10 },
  ]);
  addRule(trs, 71, 95, [{ diceCount: 4, die: d6, coin: gp, multiplier: 10 }]);
  addRule(trs, 96, 100, [
    { diceCount: 2, die: d6, coin: gp, multiplier: 10 },
    { diceCount: 3, die: d6, coin: pp },
  ]);

  // ── Individual Rules: CR 11–16 ─────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 11, maxCr: 16, treasureType: 'individual' });
  addRule(trs, 1, 20, [
    { diceCount: 4, die: d6, coin: sp, multiplier: 100 },
    { diceCount: 1, die: d6, coin: gp, multiplier: 100 },
  ]);
  addRule(trs, 21, 35, [
    { diceCount: 1, die: d6, coin: ep, multiplier: 100 },
    { diceCount: 1, die: d6, coin: gp, multiplier: 100 },
  ]);
  addRule(trs, 36, 75, [
    { diceCount: 2, die: d6, coin: gp, multiplier: 100 },
    { diceCount: 1, die: d6, coin: pp, multiplier: 10 },
  ]);
  addRule(trs, 76, 100, [
    { diceCount: 2, die: d6, coin: gp, multiplier: 100 },
    { diceCount: 2, die: d6, coin: pp, multiplier: 10 },
  ]);

  // ── Individual Rules: CR 17+ ───────────────────────────────
  trs = server.create('treasureRuleSet', { minCr: 17, maxCr: null, treasureType: 'individual' });
  addRule(trs, 1, 15, [
    { diceCount: 2, die: d6, coin: ep, multiplier: 1000 },
    { diceCount: 8, die: d6, coin: gp, multiplier: 100 },
  ]);
  addRule(trs, 16, 55, [
    { diceCount: 1, die: d6, coin: gp, multiplier: 1000 },
    { diceCount: 1, die: d6, coin: pp, multiplier: 100 },
  ]);
  addRule(trs, 56, 100, [
    { diceCount: 1, die: d6, coin: gp, multiplier: 1000 },
    { diceCount: 2, die: d6, coin: pp, multiplier: 100 },
  ]);

  // ── Demo Adventurer Account & Initial Roll Event ───────────
  const demoProfile = server.create('profile', {
    email: 'adventurer@dnd.local',
    name: 'Mordenkainen the Archmage',
  });
  server.create('user', {
    email: 'adventurer@dnd.local',
    password: 'dungeon',
    profile: demoProfile,
  });

  const sampleEvent = server.create('diceRollEvent', {
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    route: 'main.dice-roll',
    profile: demoProfile,
  });
  server.create('dieRoll', { order: 0, result: 18, die: d20, diceRollEvent: sampleEvent });
  server.create('dieRoll', { order: 1, result: 5, die: d6, diceRollEvent: sampleEvent });
  server.create('dieRoll', { order: 2, result: 6, die: d6, diceRollEvent: sampleEvent });

  // ── Core 5e SRD Races (NPC Creation) ──────────────────────
  const races = [
    {
      name: 'dwarf',
      strength: 0,
      dexterity: 0,
      constitution: 2,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
      speed: 25,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Bold, hardy mountain folk skilled in stonecraft, metallurgy, and enduring battle.',
      raceNameDescription: 'A dwarf\'s name is granted by a clan elder in accordance with ancient clan traditions.',
      names: {
        male: ['Adrik', 'Baern', 'Brottor', 'Darrak', 'Eberk', 'Fargrim', 'Harbek', 'Orsik', 'Thorin', 'Ulfgar'],
        female: ['Amber', 'Artin', 'Audhild', 'Diesa', 'Eldeth', 'Gunnloda', 'Helja', 'Kathra', 'Torbera', 'Vistra'],
        nonbinary: ['Barendd', 'Dagnal', 'Flint', 'Kildrak', 'Mardred', 'Rurik', 'Sannl', 'Tordek', 'Travok', 'Vondal'],
        surnames: ['Balderk', 'Battlehammer', 'Brawnanvil', 'Dankil', 'Fireforge', 'Frostbeard', 'Gorunn', 'Ironfist', 'Loderr', 'Torunn'],
      },
      traits: ['Darkvision (60 ft.)', 'Dwarven Resilience', 'Dwarven Combat Training', 'Stonecunning'],
    },
    {
      name: 'elf',
      strength: 0,
      dexterity: 2,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
      speed: 30,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Magical, long-lived people of otherworldly grace who dwell in places of ethereal beauty.',
      raceNameDescription: 'Elves claim an adult name upon reaching maturity after roughly a century of life.',
      names: {
        male: ['Adran', 'Aramil', 'Berrian', 'Carric', 'Erevan', 'Galinndan', 'Heian', 'Quarion', 'Theren', 'Varis'],
        female: ['Althaea', 'Anastrianna', 'Caelynn', 'Drusilia', 'Ielenia', 'Keyleth', 'Lia', 'Meriele', 'Sariel', 'Valanthe'],
        nonbinary: ['Aelar', 'Bryn', 'Caelum', 'Faelar', 'Laucian', 'Naivara', 'Quelenna', 'Rael', 'Soveliss', 'Sylvar'],
        surnames: ['Amakiir', 'Amastacia', 'Galanodel', 'Holimion', 'Ilphelkiir', 'Liadon', 'Meliamne', 'Naïlo', 'Siannodel', 'Xiloscient'],
      },
      traits: ['Darkvision (60 ft.)', 'Keen Senses', 'Fey Ancestry', 'Trance'],
    },
    {
      name: 'halfling',
      strength: 0,
      dexterity: 2,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
      speed: 25,
      size: 'Small',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Small, nimble, and practical folk drawn to hearth, community, and unexpected adventure.',
      raceNameDescription: 'A halfling carries a given name, a family name, and often an affectionate nickname.',
      names: {
        male: ['Alton', 'Ander', 'Cade', 'Corrin', 'Eldon', 'Errich', 'Garret', 'Merric', 'Milo', 'Wellby'],
        female: ['Andry', 'Bree', 'Callie', 'Euphemia', 'Jillian', 'Kithri', 'Lavinia', 'Nedda', 'Rosie', 'Seraphina'],
        nonbinary: ['Bram', 'Clover', 'Finnan', 'Lyle', 'Pip', 'Reed', 'Sorrel', 'Tansy', 'Verna', 'Wren'],
        surnames: ['Brushgather', 'Goodbarrel', 'Greenbottle', 'High-Hill', 'Hilltopple', 'Leagallow', 'Tealeaf', 'Thorngage', 'Tosscobble', 'Underbough'],
      },
      traits: ['Lucky', 'Brave', 'Halfling Nimbleness'],
    },
    {
      name: 'human',
      strength: 1,
      dexterity: 1,
      constitution: 1,
      intelligence: 1,
      wisdom: 1,
      charisma: 1,
      speed: 30,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Ambitious, adaptable, and widely varied across every realm and frontier.',
      raceNameDescription: 'Human naming conventions vary widely across kingdoms, regions, and cultures.',
      names: {
        male: ['Alden', 'Bram', 'Caspian', 'Cedric', 'Darian', 'Garrick', 'Lucian', 'Marcus', 'Soren', 'Tobias'],
        female: ['Brenna', 'Clara', 'Elena', 'Freya', 'Isolde', 'Linnea', 'Maren', 'Nadia', 'Sera', 'Talia'],
        nonbinary: ['Avery', 'Corin', 'Ellis', 'Hollis', 'Morgan', 'Quinn', 'Robin', 'Rowan', 'Sage', 'Tamsin'],
        surnames: ['Ashford', 'Blackwood', 'Calder', 'Dunmore', 'Fairchild', 'Hawthorne', 'Mercer', 'Sterling', 'Vance', 'Whitmore'],
      },
      traits: ['Versatile (+1 to all abilities)', 'Extra Language'],
    },
    {
      name: 'dragonborn',
      strength: 2,
      dexterity: 0,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 1,
      speed: 30,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Proud draconic kin bound to clan honor and gifted with elemental breath.',
      raceNameDescription: 'Dragonborn place their clan name first as a mark of honor, followed by a personal name.',
      names: {
        male: ['Arjhan', 'Balasar', 'Bharash', 'Donaar', 'Ghesh', 'Heskan', 'Kriv', 'Medrash', 'Rhogar', 'Torinn'],
        female: ['Akra', 'Biri', 'Daar', 'Farideh', 'Harann', 'Kava', 'Korinn', 'Mishann', 'Nala', 'Sora'],
        nonbinary: ['Cinder', 'Drax', 'Ember', 'Jheri', 'Mehen', 'Nadarr', 'Pandjed', 'Raiann', 'Shedinn', 'Verthis'],
        surnames: ['Clethtinthiallor', 'Daardendrian', 'Delmirev', 'Drachedandion', 'Fenkenkabradon', 'Kepeshkmolik', 'Kerrhylon', 'Kimbatuul', 'Myastan', 'Turnuroth'],
      },
      traits: ['Draconic Ancestry', 'Breath Weapon', 'Damage Resistance'],
    },
    {
      name: 'gnome',
      strength: 0,
      dexterity: 0,
      constitution: 0,
      intelligence: 2,
      wisdom: 0,
      charisma: 0,
      speed: 25,
      size: 'Small',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Inventive, curious folk brimming with energy for tinkering, illusion, and scholarship.',
      raceNameDescription: 'Gnomes love names and frequently collect nicknames from every friend and guild.',
      names: {
        male: ['Alston', 'Alvyn', 'Boddynock', 'Brocc', 'Dimble', 'Fonkin', 'Gimble', 'Seebo', 'Sindri', 'Zook'],
        female: ['Bimpnottin', 'Breena', 'Caramip', 'Donella', 'Ellyjobell', 'Ellywick', 'Lilli', 'Nissa', 'Oda', 'Waywocket'],
        nonbinary: ['Brix', 'Cobble', 'Fidget', 'Glim', 'Kellen', 'Nyx', 'Orla', 'Quirk', 'Tink', 'Wrenn'],
        surnames: ['Beren', 'Daergel', 'Folkor', 'Garrick', 'Nackle', 'Murnig', 'Ningel', 'Raulnor', 'Scheppen', 'Turen'],
      },
      traits: ['Darkvision (60 ft.)', 'Gnome Cunning'],
    },
    {
      name: 'half-elf',
      strength: 0,
      dexterity: 0,
      constitution: 0,
      intelligence: 0,
      wisdom: 0,
      charisma: 2,
      speed: 30,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Charismatic wanderers bridging human ambition and elven grace.',
      raceNameDescription: 'Half-elves adopt either human or elven naming traditions, often blending both.',
      names: {
        male: ['Caelum', 'Dorian', 'Evander', 'Gareth', 'Kaelen', 'Leander', 'Ronan', 'Soren', 'Theron', 'Valen'],
        female: ['Aeliana', 'Calista', 'Elara', 'Fiora', 'Gwendolyn', 'Lyra', 'Mirabel', 'Seraphina', 'Sylvi', 'Ysolde'],
        nonbinary: ['Arden', 'Briar', 'Cael', 'Elowen', 'Lark', 'Maren', 'Sable', 'Talen', 'Vesper', 'Zephyr'],
        surnames: ['Briarwood', 'Dawnstrider', 'Fairwind', 'Galanodel', 'Greymane', 'Moonbrook', 'Oakenshield', 'Silverleaf', 'Starling', 'Windrunner'],
      },
      traits: ['Darkvision (60 ft.)', 'Fey Ancestry', 'Skill Versatility (+2 skills, +1 to two abilities)'],
    },
    {
      name: 'half-orc',
      strength: 2,
      dexterity: 0,
      constitution: 1,
      intelligence: 0,
      wisdom: 0,
      charisma: 0,
      speed: 30,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Fierce, resilient warriors who channel raw endurance and determination.',
      raceNameDescription: 'Half-orcs bear guttural orcish names or adopt local names from the communities they travel.',
      names: {
        male: ['Dench', 'Feng', 'Gell', 'Henk', 'Holg', 'Imsh', 'Keth', 'Ront', 'Shump', 'Thokk'],
        female: ['Baggi', 'Emen', 'Engong', 'Kansif', 'Myev', 'Neega', 'Ovak', 'Ownka', 'Shautha', 'Vola'],
        nonbinary: ['Ashk', 'Brak', 'Ghor', 'Krag', 'Morg', 'Rask', 'Skaal', 'Tusk', 'Vex', 'Zul'],
        surnames: ['Ashfang', 'Bloodtusk', 'Cragborn', 'Duskwalker', 'Grimjaw', 'Ironhide', 'Redscar', 'Stonefist', 'Thunderbrow', 'Wolfbane'],
      },
      traits: ['Darkvision (60 ft.)', 'Menacing', 'Relentless Endurance', 'Savage Attacks'],
    },
    {
      name: 'tiefling',
      strength: 0,
      dexterity: 0,
      constitution: 0,
      intelligence: 1,
      wisdom: 0,
      charisma: 2,
      speed: 30,
      size: 'Medium',
      sourceBook: 'SRD 5.1',
      shortDescription: 'Self-reliant heirs of an infernal bloodline marked by sharp wits and presence.',
      raceNameDescription: 'Many tieflings choose "virtue" names expressing an ideal or concept they strive to embody.',
      names: {
        male: ['Akmenos', 'Amnon', 'Barakas', 'Damakos', 'Ekemon', 'Iados', 'Kairon', 'Leucis', 'Mordai', 'Therai'],
        female: ['Akta', 'Anakis', 'Bryseis', 'Criella', 'Damaia', 'Ea', 'Kallista', 'Lerissa', 'Makaria', 'Orianna'],
        nonbinary: ['Art', 'Carrion', 'Chant', 'Creed', 'Hope', 'Ideal', 'Poetry', 'Quest', 'Reverence', 'Temerity'],
        surnames: ['Ashborne', 'Brimstone', 'Cinderveil', 'Duskhollow', 'Emberlyn', 'Gloomspire', 'Nightshade', 'Pyrebrand', 'Shadowmere', 'Vespera'],
      },
      traits: ['Darkvision (60 ft.)', 'Hellish Resistance', 'Infernal Legacy'],
    },
  ];

  for (const race of races) {
    server.create('race', race);
  }
}
