export const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'nonbinary', label: 'Non-Binary' },
];

export const ALIGNMENTS = [
  'Lawful Good',
  'Neutral Good',
  'Chaotic Good',
  'Lawful Neutral',
  'True Neutral',
  'Chaotic Neutral',
  'Lawful Evil',
  'Neutral Evil',
  'Chaotic Evil',
];

export const OCCUPATIONS = [
  {
    id: 'tavern-keeper',
    label: 'Tavern Keeper',
    primaryStat: 'charisma',
    acBase: 10,
    hpBonus: 6,
    gear: ['stained linen apron', 'heavy oak cudgel', 'brass cellar keyring'],
  },
  {
    id: 'blacksmith',
    label: 'Blacksmith',
    primaryStat: 'strength',
    acBase: 12,
    hpBonus: 10,
    gear: ['thick leather apron', 'forging hammer', 'tongs & whetstone'],
  },
  {
    id: 'town-guard',
    label: 'Town Guard',
    primaryStat: 'constitution',
    acBase: 14,
    hpBonus: 10,
    gear: ['chain shirt', 'halberd', 'brass signal whistle'],
  },
  {
    id: 'herbalist',
    label: 'Herbalist',
    primaryStat: 'wisdom',
    acBase: 10,
    hpBonus: 4,
    gear: ['satchel of dried sage & moonpetal', 'silver sickle', 'mortar & pestle'],
  },
  {
    id: 'hedge-wizard',
    label: 'Hedge Wizard',
    primaryStat: 'intelligence',
    acBase: 11,
    hpBonus: 3,
    gear: ['charred spellbook', 'component pouch', 'cracked quartz focus'],
  },
  {
    id: 'guild-merchant',
    label: 'Guild Merchant',
    primaryStat: 'charisma',
    acBase: 11,
    hpBonus: 5,
    gear: ['wax seal signet', 'locked ledger', 'weighted coin pouch'],
  },
  {
    id: 'scout',
    label: 'Frontier Scout',
    primaryStat: 'dexterity',
    acBase: 13,
    hpBonus: 8,
    gear: ['studded leather', 'shortbow & quiver', 'weathered regional map'],
  },
  {
    id: 'scribe',
    label: 'Archivist Scribe',
    primaryStat: 'intelligence',
    acBase: 10,
    hpBonus: 3,
    gear: ['quill case & iron-gall ink', 'magnifying lens', 'scroll tube'],
  },
  {
    id: 'acolyte',
    label: 'Temple Acolyte',
    primaryStat: 'wisdom',
    acBase: 11,
    hpBonus: 6,
    gear: ['silver holy symbol', 'prayer censer', 'vial of holy water'],
  },
  {
    id: 'smuggler',
    label: 'Dockside Smuggler',
    primaryStat: 'dexterity',
    acBase: 12,
    hpBonus: 7,
    gear: ['concealed dagger', 'hooded lantern', 'forged harbor manifest'],
  },
  {
    id: 'bounty-hunter',
    label: 'Bounty Hunter',
    primaryStat: 'strength',
    acBase: 14,
    hpBonus: 12,
    gear: ['iron manacles', 'hand crossbow', 'folded wanted poster'],
  },
  {
    id: 'bard',
    label: 'Traveling Minstrel',
    primaryStat: 'charisma',
    acBase: 11,
    hpBonus: 5,
    gear: ['inlaid lute', 'velvet cloak', 'pocket book of local ballads'],
  },
  {
    id: 'alchemist',
    label: 'Alchemist',
    primaryStat: 'intelligence',
    acBase: 10,
    hpBonus: 4,
    gear: ['bandolier of stoppered vials', 'tinderbox', 'soot-darkened goggles'],
  },
  {
    id: 'noble',
    label: 'Minor Noble',
    primaryStat: 'charisma',
    acBase: 11,
    hpBonus: 5,
    gear: ['embroidered signet cloak', 'jeweled rapier', 'letter of credit'],
  },
  {
    id: 'caravan-master',
    label: 'Caravan Master',
    primaryStat: 'wisdom',
    acBase: 12,
    hpBonus: 8,
    gear: ['heavy travel cloak', 'compass', 'trade route manifest'],
  },
  {
    id: 'apothecary',
    label: 'Apothecary',
    primaryStat: 'wisdom',
    acBase: 10,
    hpBonus: 4,
    gear: ['tincture kit', 'herbal poultices', 'brass balance scale'],
  },
];

export const RACE_AGE_RANGES = {
  dwarf: [55, 290],
  elf: [110, 580],
  halfling: [24, 115],
  human: [19, 68],
  dragonborn: [17, 65],
  gnome: [45, 360],
  'half-elf': [22, 145],
  'half-orc': [16, 58],
  tiefling: [19, 76],
};

export const APPEARANCE_BUILDS = [
  'wiry and quick-footed',
  'broad-shouldered and sturdy',
  'tall and angular',
  'compact with calloused hands',
  'weathered and sun-bronzed',
  'lithe with poised posture',
  'stocky with a warm, hearty presence',
  'slender with sharp, watchful eyes',
];

export const APPEARANCE_FEATURES = [
  'a thin pale scar curving above the left eyebrow',
  'ink-stained fingertips and neatly rolled cuffs',
  'braided hair threaded with tarnished copper beads',
  'mismatched eyes — one amber, one slate gray',
  'a brass monocle dangling from a woven cord',
  'burnished silver rings on nearly every finger',
  'a crooked nose broken long ago and never quite set straight',
  'a faint scent of cedar smoke and crushed cloves',
  'crow\'s-feet etched deep from years of squinting in bright sun',
  'a meticulously trimmed beard or collar pinned with a wax-stamped brooch',
  'chalk dust clinging to their sleeves and boots',
  'a small tattoo of a compass rose peeking below the collarbone',
];

export const APPEARANCE_ATTIRE = [
  'a patched wool greatcoat with oversized horn buttons',
  'practical traveler\'s leathers dusted with road grit',
  'layered linen tunics stitched with muted guild trim',
  'a dark hooded cloak fastened by an iron clasp',
  'finely tailored vest and boots polished to a mirror sheen',
  'a heavy canvas work coat with pockets bulging with tools',
  'faded ceremonial vestments repurposed for daily wear',
  'a weathered oilskin mantle built for coastal storms',
];

export const MANNERISMS = [
  'Flips a worn silver coin across their knuckles while thinking',
  'Speaks in measured, hushed tones as though walls might listen',
  'Punctuates advice with obscure regional proverbs',
  'Squints skeptically before breaking into a sudden grin',
  'Drums a steady rhythm on the nearest table or hilt',
  'Constantly adjusts spectacles, straps, or collar seams',
  'Pauses mid-sentence to jot notes in a tiny pocket ledger',
  'Uses grandiose theatrical gestures even for mundane stories',
  'Clears their throat softly before delivering bad news',
  'Always sits with their back to a solid wall and eyes on the door',
  'Hums fragments of an old tavern tune under their breath',
  'Refers to strangers by affectionate titles like "friend" or "traveler"',
];

export const INTERACTION_TRAITS = [
  'Warm and garrulous, eager to trade gossip over a mug',
  'Brusque and businesslike, yet scrupulously fair',
  'Guarded at first, thawing quickly once respect is earned',
  'Dryly sarcastic with an unexpected streak of generosity',
  'Overly polite and formal, hiding sharp curiosity',
  'Impatient with excuses, deeply admiring of decisive action',
  'Nervous and apologetic, though surprisingly observant',
  'Boisterous and competitive, turning small tasks into wagers',
  'Calm and methodical, rarely rattled by chaos',
  'Wry and world-weary, speaking like someone who has seen it all',
];

export const VOICE_CUES = [
  'Gravelly baritone with clipped, economical phrasing',
  'Bright, rapid-fire cadence that speeds up when excited',
  'Low, velvety drawl with deliberate pauses between thoughts',
  'Crisp, clipped diction with an aristocratic undertone',
  'Warm, smoky rasp punctuated by quiet chuckles',
  'Gentle, melodic lilt that drops to a whisper on secrets',
  'Booming, theatrical projection suited to crowded halls',
  'Flat, deadpan delivery that makes jokes hard to spot',
];

export const IDEALS = [
  'Community — A town survives only when neighbors watch out for one another.',
  'Knowledge — Every forgotten ledger or ruin holds a truth worth preserving.',
  'Freedom — No crown, guild, or debt should chain a person\'s fate.',
  'Craft — Work done honestly and well outlasts kings and empires.',
  'Honor — A spoken word is a contract heavier than gold.',
  'Ambition — Fortune favors those bold enough to claim it first.',
  'Redemption — Past mistakes can be balanced by courageous choices today.',
  'Order — Clear laws and steady hands keep the wild dark at bay.',
  'Curiosity — The stranger the rumor, the sooner it deserves investigating.',
  'Survival — Principles are lovely, provided you live to see tomorrow.',
];

export const BONDS = [
  'Sworn to protect an heirloom map passed down through three generations.',
  'Quietly paying off a sibling\'s staggering debt to a local syndicate.',
  'Deeply loyal to the tavern, shrine, or guildhall that took them in.',
  'Searching for a childhood friend who vanished on the northern trade road.',
  'Keeps a locked strongbox belonging to an adventurer who never returned.',
  'Owes their life to a wandering healer and looks for chances to repay the favor.',
  'Determined to restore their family name after a public scandal.',
  'Tends a hidden shrine or cairn outside town every full moon.',
  'Mentors a promising apprentice who is far too reckless for their own good.',
  'Holds a grudge against the bandit captain who raided their first caravan.',
];

export const FLAWS = [
  'Cannot resist a wager, even when the odds are visibly stacked against them.',
  'Harbors an intense, poorly hidden dread of underground spaces or open water.',
  'Exaggerates past exploits and struggles to admit when out of their depth.',
  'Holds onto petty slights far longer than is healthy or wise.',
  'Too trusting of anyone wearing fine clothes or bearing an official seal.',
  'Secretly skims a small cut from high-value transactions to fund an obsession.',
  'Panics and over-explains whenever caught in even a minor white lie.',
  'Stubbornly refuses help until a problem has already spiraled out of control.',
  'Prone to sharing sensitive rumors after a second cup of spiced wine.',
  'Convinced a rival in town is plotting their ruin — possibly without proof.',
];

export const PLOT_HOOKS = [
  'Spotted strange lantern signals coming from the abandoned watchtower at midnight.',
  'Needs discreet escorts to deliver a sealed iron casket before the next new moon.',
  'Found a silver signet ring bearing an unknown crest wedged in a supply crate.',
  'Heard rumors of fresh sinkholes opening beneath the old market cellar.',
  'Was recently offered double coin by a cloaked buyer asking odd questions about local ruins.',
  'Knows a forgotten smuggler\'s culvert that bypasses the main city gate.',
  'Suspects a traveling peddler has been selling cursed trinkets to townsfolk.',
  'Has half of a torn parchment chart and will trade it for help settling a dangerous dispute.',
  'Witnessed a courier fleeing town on a lathered horse just before dawn.',
  'Is looking for reliable hands to inspect a newly unearthed vault outside the walls.',
];
