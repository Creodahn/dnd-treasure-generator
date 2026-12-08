import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  ALIGNMENTS,
  APPEARANCE_ATTIRE,
  APPEARANCE_BUILDS,
  APPEARANCE_FEATURES,
  BONDS,
  FLAWS,
  GENDERS,
  IDEALS,
  INTERACTION_TRAITS,
  MANNERISMS,
  OCCUPATIONS,
  PLOT_HOOKS,
  RACE_AGE_RANGES,
  VOICE_CUES,
} from 'dnd-treasure-generator/data/npc-tables';
import { textFormat } from 'dnd-treasure-generator/helpers/text-format';

const ABILITY_META = [
  { key: 'strength', label: 'STR', name: 'Strength' },
  { key: 'dexterity', label: 'DEX', name: 'Dexterity' },
  { key: 'constitution', label: 'CON', name: 'Constitution' },
  { key: 'intelligence', label: 'INT', name: 'Intelligence' },
  { key: 'wisdom', label: 'WIS', name: 'Wisdom' },
  { key: 'charisma', label: 'CHA', name: 'Charisma' },
];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom(list, exclude = null) {
  if (!Array.isArray(list) || list.length === 0) return null;
  if (exclude !== null && list.length > 1) {
    const filtered = list.filter((item) => item !== exclude);
    if (filtered.length > 0) {
      return filtered[randomInt(0, filtered.length - 1)];
    }
  }
  return list[randomInt(0, list.length - 1)];
}

function formatMod(mod) {
  return mod >= 0 ? `+${mod}` : String(mod);
}

function roll4d6DropLowest() {
  const rolls = [
    randomInt(1, 6),
    randomInt(1, 6),
    randomInt(1, 6),
    randomInt(1, 6),
  ].sort((a, b) => a - b);
  return rolls[1] + rolls[2] + rolls[3];
}

export function getGenderLabel(genderValue) {
  return (
    GENDERS.find((g) => g.value === genderValue)?.label ??
    textFormat(genderValue || 'Unknown', 'capitalize')
  );
}

export function getNamePoolForRaceAndGender(race, gender = 'nonbinary') {
  if (!race || !race.names) {
    return { given: [], surnames: [] };
  }

  if (Array.isArray(race.names)) {
    return { given: race.names, surnames: [] };
  }

  const normalizedGender =
    gender === 'male' || gender === 'female' || gender === 'nonbinary'
      ? gender
      : 'nonbinary';

  const given =
    Array.isArray(race.names[normalizedGender]) &&
    race.names[normalizedGender].length > 0
      ? race.names[normalizedGender]
      : [
          ...(race.names.nonbinary ?? []),
          ...(race.names.female ?? []),
          ...(race.names.male ?? []),
        ];

  const surnames = Array.isArray(race.names.surnames)
    ? race.names.surnames
    : [];

  return { given, surnames };
}

export function pickRandomNpcName(race, gender = 'nonbinary', options = {}) {
  const { excludeName = '' } = options;
  const { given, surnames } = getNamePoolForRaceAndGender(race, gender);

  if (given.length === 0) {
    return 'Unnamed Traveler';
  }

  const excludeGiven = String(excludeName).split(' ')[0] || '';
  const first = pickRandom(given, excludeGiven) ?? given[0];

  if (surnames.length === 0) {
    return first;
  }

  const excludeSurname = String(excludeName).split(' ').slice(1).join(' ') || '';
  const last = pickRandom(surnames, excludeSurname) ?? surnames[0];
  return `${first} ${last}`;
}

export function rollNpcAbilityScores(race, occupation = null) {
  const rawScores = Array.from({ length: 6 }, () => roll4d6DropLowest());

  // Assign highest score to the occupation's primary ability when available
  const primaryKey = occupation?.primaryStat ?? null;
  if (primaryKey) {
    const primaryIndex = ABILITY_META.findIndex((a) => a.key === primaryKey);
    if (primaryIndex >= 0) {
      let maxIdx = 0;
      for (let i = 1; i < rawScores.length; i++) {
        if (rawScores[i] > rawScores[maxIdx]) maxIdx = i;
      }
      const tmp = rawScores[primaryIndex];
      rawScores[primaryIndex] = rawScores[maxIdx];
      rawScores[maxIdx] = tmp;
    }
  }

  // Half-Elf gets +1 to two other distinct abilities beyond CHA +2
  const extraBonuses = {};
  if (race?.name === 'half-elf') {
    const candidates = ABILITY_META.map((a) => a.key).filter(
      (k) => k !== 'charisma'
    );
    const firstKey = pickRandom(candidates);
    const secondKey = pickRandom(candidates, firstKey);
    if (firstKey) extraBonuses[firstKey] = 1;
    if (secondKey) extraBonuses[secondKey] = 1;
  }

  return ABILITY_META.map((meta, idx) => {
    const base = rawScores[idx];
    const racialBonus = Number(race?.[meta.key] ?? 0) + (extraBonuses[meta.key] ?? 0);
    const total = base + racialBonus;
    const modifier = Math.floor((total - 10) / 2);

    return {
      key: meta.key,
      label: meta.label,
      name: meta.name,
      base,
      racialBonus,
      total,
      modifier,
      modifierLabel: formatMod(modifier),
    };
  });
}

export function computeNpcCombatStats(abilities, race, occupation) {
  const byKey = Object.fromEntries(abilities.map((a) => [a.key, a]));
  const dexMod = byKey.dexterity?.modifier ?? 0;
  const conMod = byKey.constitution?.modifier ?? 0;
  const wisMod = byKey.wisdom?.modifier ?? 0;

  const ac = Math.max(8, (occupation?.acBase ?? 10) + dexMod);
  const hp = Math.max(4, (occupation?.hpBonus ?? 6) + conMod + randomInt(1, 6));
  const speed = race?.speed ?? 30;
  const passivePerception = 10 + wisMod;

  return {
    ac,
    hp,
    speed,
    initiative: formatMod(dexMod),
    passivePerception,
  };
}

export function buildAppearance() {
  const build = pickRandom(APPEARANCE_BUILDS);
  const feature = pickRandom(APPEARANCE_FEATURES);
  const attire = pickRandom(APPEARANCE_ATTIRE);
  return `Build is ${build}, marked by ${feature}, and dressed in ${attire}.`;
}

export function rollAgeForRace(race) {
  const [minAge, maxAge] = RACE_AGE_RANGES[race?.name] ?? [20, 65];
  return randomInt(minAge, maxAge);
}

export default class NpcGeneratorService extends Service {
  @tracked savedNpcs = [];

  _nextNpcId = 1;

  get genders() {
    return GENDERS;
  }

  get alignments() {
    return ALIGNMENTS;
  }

  get occupations() {
    return OCCUPATIONS;
  }

  pickRandomName(race, gender, options = {}) {
    return pickRandomNpcName(race, gender, options);
  }

  generateNpc({
    races = [],
    race = null,
    gender = null,
    occupationId = null,
    alignment = null,
    customName = '',
  } = {}) {
    const resolvedRace = race ?? pickRandom(races);
    if (!resolvedRace) return null;

    const resolvedGender = gender || pickRandom(GENDERS).value;
    const resolvedOccupation =
      OCCUPATIONS.find((o) => o.id === occupationId) ?? pickRandom(OCCUPATIONS);
    const resolvedAlignment = alignment || pickRandom(ALIGNMENTS);

    const trimmedName = String(customName ?? '').trim();
    const name =
      trimmedName || pickRandomNpcName(resolvedRace, resolvedGender);

    const abilities = rollNpcAbilityScores(resolvedRace, resolvedOccupation);
    const combatStats = computeNpcCombatStats(
      abilities,
      resolvedRace,
      resolvedOccupation
    );

    return {
      id: `npc-${this._nextNpcId++}`,
      name,
      race: resolvedRace,
      gender: resolvedGender,
      genderLabel: getGenderLabel(resolvedGender),
      age: rollAgeForRace(resolvedRace),
      occupation: resolvedOccupation,
      alignment: resolvedAlignment,
      abilities,
      combatStats,
      appearance: buildAppearance(),
      mannerism: pickRandom(MANNERISMS),
      interactionTrait: pickRandom(INTERACTION_TRAITS),
      voiceCue: pickRandom(VOICE_CUES),
      ideal: pickRandom(IDEALS),
      bond: pickRandom(BONDS),
      flaw: pickRandom(FLAWS),
      plotHook: pickRandom(PLOT_HOOKS),
      pocketGear: resolvedOccupation.gear ?? [],
      createdAt: new Date().toISOString(),
    };
  }

  quickCreate(races = []) {
    return this.generateNpc({ races });
  }

  rerollName(npc) {
    if (!npc) return null;
    return {
      ...npc,
      name: pickRandomNpcName(npc.race, npc.gender, {
        excludeName: npc.name,
      }),
    };
  }

  rerollAbilities(npc) {
    if (!npc) return null;
    const abilities = rollNpcAbilityScores(npc.race, npc.occupation);
    const combatStats = computeNpcCombatStats(
      abilities,
      npc.race,
      npc.occupation
    );
    return {
      ...npc,
      abilities,
      combatStats,
    };
  }

  rerollPersonality(npc) {
    if (!npc) return null;
    return {
      ...npc,
      appearance: buildAppearance(),
      mannerism: pickRandom(MANNERISMS, npc.mannerism),
      interactionTrait: pickRandom(INTERACTION_TRAITS, npc.interactionTrait),
      voiceCue: pickRandom(VOICE_CUES, npc.voiceCue),
      ideal: pickRandom(IDEALS, npc.ideal),
      bond: pickRandom(BONDS, npc.bond),
      flaw: pickRandom(FLAWS, npc.flaw),
      plotHook: pickRandom(PLOT_HOOKS, npc.plotHook),
    };
  }

  saveNpc(npc) {
    if (!npc) return;
    const existingIdx = this.savedNpcs.findIndex((item) => item.id === npc.id);
    if (existingIdx >= 0) {
      const next = this.savedNpcs.slice();
      next[existingIdx] = npc;
      this.savedNpcs = next;
    } else {
      this.savedNpcs = [npc, ...this.savedNpcs];
    }
  }

  removeSavedNpc(npcId) {
    this.savedNpcs = this.savedNpcs.filter((item) => item.id !== npcId);
  }

  formatMarkdown(npc) {
    if (!npc) return '';
    const raceName = textFormat(npc.race?.name, 'capitalize');
    const abilityLine = npc.abilities
      .map((a) => `**${a.label}** ${a.total} (${a.modifierLabel})`)
      .join(' | ');

    const lines = [
      `# ${npc.name}`,
      `*${npc.genderLabel} ${raceName} (${npc.race?.size ?? 'Medium'}) · ${npc.occupation.label} · ${npc.alignment} · Age ${npc.age}*`,
      '',
      `- **AC:** ${npc.combatStats.ac} | **HP:** ${npc.combatStats.hp} | **Speed:** ${npc.combatStats.speed} ft. | **Init:** ${npc.combatStats.initiative} | **Passive Perception:** ${npc.combatStats.passivePerception}`,
      `- ${abilityLine}`,
      '',
      '## Appearance & Roleplay',
      `- **Appearance:** ${npc.appearance}`,
      `- **Voice:** ${npc.voiceCue}`,
      `- **Mannerism:** ${npc.mannerism}`,
      `- **Interaction:** ${npc.interactionTrait}`,
      '',
      '## Personality & Hooks',
      `- **Ideal:** ${npc.ideal}`,
      `- **Bond:** ${npc.bond}`,
      `- **Flaw:** ${npc.flaw}`,
      `- **Plot Hook:** ${npc.plotHook}`,
      `- **Pocket Gear:** ${npc.pocketGear.join(', ')}`,
    ];

    if (npc.race?.traits?.length) {
      lines.push(`- **Racial Traits:** ${npc.race.traits.join(', ')}`);
    }

    return lines.join('\n');
  }
}
