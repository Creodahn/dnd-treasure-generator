/**
 * Original DMG-inspired procedural dungeon tables and thematic flavor pools.
 * Structured around recursive tabletop dungeon generation (starting area,
 * passages, doors, chamber geometry, exits, stairs, and room stocking).
 */

export const DUNGEON_SIZES = [
  {
    id: 'small',
    label: 'Small Delve',
    description: '6–9 chambers · quick one-shot or outpost',
    minRooms: 6,
    maxRooms: 9,
    gridWidth: 34,
    gridHeight: 26,
  },
  {
    id: 'medium',
    label: 'Standard Dungeon',
    description: '10–14 chambers · classic multi-room crawl',
    minRooms: 10,
    maxRooms: 14,
    gridWidth: 44,
    gridHeight: 34,
  },
  {
    id: 'large',
    label: 'Sprawling Complex',
    description: '15–20 chambers · deep multi-wing stronghold',
    minRooms: 15,
    maxRooms: 20,
    gridWidth: 56,
    gridHeight: 42,
  },
];

export const DUNGEON_THEMES = [
  {
    id: 'crypt',
    name: 'Sunken Crypt',
    icon: '⚰️',
    tagline: 'Dark, dank, and echoing with buried stillness',
    summary:
      'Low damp stone vaults, recessed burial alcoves, flickering cold drafts, and ancient funerary carvings.',
    mapStyle: {
      lightTint: 'rgba(92, 84, 112, 0.10)',
      darkTint: 'rgba(139, 126, 178, 0.14)',
      accentHex: '#6d5d8a',
      featureMarker: 'bone',
    },
    titlePrefixes: ['Sunken', 'Silent', 'Weeping', 'Ashen', 'Forgotten', 'Hollow'],
    titleNouns: ['Catacombs', 'Ossuary', 'Barrow', 'Crypts', 'Sepulcher', 'Necropolis'],
    ceilings: [
      'Low, oppressive barrel-vaulted ceiling (10 ft)',
      'Damp flagstone slabs sweating cold condensation (9 ft)',
      'Cracked mortuary arches draped in thick cobwebs (12 ft)',
      'Soot-darkened stone beams braced by rusted iron ribs (11 ft)',
    ],
    lighting: [
      'Pitch dark save for faint mineral sheen on wet masonry',
      'Dim blue-green glow from funerary phosphor moss along the plinths',
      'Cold draft threatens any open flame; unlit iron braziers stand empty',
      'Deep shadows pooled beneath carved burial niches',
    ],
    atmospheres: [
      'The air is dark and dank, heavy with wet limestone, mildew, and dried myrrh.',
      'A bone-chilling draft whispers through recessed alcoves, carrying the distant drip of groundwater.',
      'Thick dust blankets the flagstones, broken only by faint drag marks near the walls.',
      'Muffled echoes bounce off cramped funerary stonework, making every footstep sound uncomfortably loud.',
    ],
    architecturalDetails: [
      'Stacked burial niches line the masonry, several sealed with cracked plaster.',
      'A weathered stone sarcophagus rests on a low dais, its lid shifted slightly askew.',
      'Faded relief carvings depict hooded mourners bearing extinguished lanterns.',
      'Puddles of black condensation collect in the sunken mortar grooves.',
      'Tarnished bronze incense burners hang from corroded wall chains.',
      'Rows of neatly stacked femurs and skulls fill an arched recess.',
    ],
    purposes: [
      { name: 'Burial Vault', detail: 'Rows of sealed crypt niches and carved stone effigies occupy the space.' },
      { name: 'Embalming Chamber', detail: 'Stained marble slabs and shelves of brittle clay jars line one wall.' },
      { name: 'Charnel Ossuary', detail: 'Pillars of mortared bone frame the chamber in solemn symmetry.' },
      { name: 'Mourner’s Vestibule', detail: 'Shattered stone benches face a soot-stained offertory basin.' },
      { name: 'Reliquary Shrine', detail: 'An iron-barred alcove once housed sacred funerary keepsakes.' },
      { name: 'Watchman’s Crypt', detail: 'Collapsed bunks and a rusted lantern hook suggest ancient tomb-guards.' },
      { name: 'Sarcophagus Hall', detail: 'A grand raised plinth commands the center of this quiet vault.' },
      { name: 'Collapsed Catacomb', detail: 'Fallen masonry chokes one corner, revealing earth and knotted roots beyond.' },
    ],
    encounters: [
      'Restless skeletal sentinels standing motionless in recessed niches until disturbed',
      'A pack of hunched ghouls gnawing over a freshly dragged carcass',
      'Swirling wisps of cold mist coalescing into a territorial shadow',
      'A grave-robber scouting party arguing quietly over a jammed stone seal',
      'Giant pale centipedes nesting inside a cracked sarcophagus',
    ],
    hazards: [
      'Pressure-plate flagstone that triggers a volley of rusted tomb darts (DC 14 Perception / DC 13 Dex save)',
      'Sealed burial alcove venting a pocket of suffocating crypt miasma (DC 13 Con save)',
      'Weakened floor slabs above a 20-foot bone-filled pit (DC 14 Investigation to spot hairline cracks)',
      'Cursed funerary ward etched into the threshold that chills intruders to the bone (DC 14 Arcana)',
    ],
    tricks: [
      'Weeping stone angel statue whose basin fills with clear, restorative water if a silver coin is offered',
      'Rotating stone sundial carved into the floor; aligning the moon glyph clicks open a hidden compartment',
      'Whispering brass speaking-tube built into the wall that carries muffled voices from another chamber',
      'Four unlit wall sconces; lighting them in oldest-to-youngest mural order reveals an inscribed map clue',
    ],
    treasureFlavor: [
      'tucked beneath a loose floor slab behind a stone effigy',
      'sealed inside a tarnished bronze funerary urn',
      'clutched within a crumbling velvet satchel beside a fallen delver',
      'hidden inside the hollow base of a cracked marble pedestal',
    ],
  },
  {
    id: 'citadel',
    name: 'High Citadel Ruins',
    icon: '🏰',
    tagline: 'High soaring ceilings, grand arches, and wind-scoured halls',
    summary:
      'Monumental vaulted galleries, fractured marble columns, tattered war banners, and echoing stone balconies.',
    mapStyle: {
      lightTint: 'rgba(138, 106, 62, 0.11)',
      darkTint: 'rgba(205, 166, 108, 0.14)',
      accentHex: '#9a723b',
      featureMarker: 'pillar',
    },
    titlePrefixes: ['Shattered', 'High', 'Sovereign', 'Wind-Scoured', 'Ironcrown', 'Bastion'],
    titleNouns: ['Citadel', 'Keep', 'Spire', 'Stronghold', 'Halls', 'Fortress'],
    ceilings: [
      'High soaring ribbed vaults rising 40 feet into deep shadow',
      'Grand gothic arches supported by fluted marble buttresses (35 ft)',
      'Lofty coffered ceiling partially breached to a strip of overcast sky (30 ft)',
      'Monumental domed stonework ringed by an inaccessible upper gallery (45 ft)',
    ],
    lighting: [
      'Pale shafts of slanting daylight pierce narrow arrow slits high above',
      'Bright, dusty sunbeams break through fractured clerestory windows',
      'High vaulted shadows swallow the upper stonework; torches throw dramatic arcs',
      'Faint silvery drafts shimmer across polished, cracked marble tiles',
    ],
    atmospheres: [
      'High soaring ceilings amplify the howl of wind through distant broken embrasures.',
      'The vast hall feels cavernous and regal, smelling of dry limestone dust, old iron, and cold mountain air.',
      'Tattered heraldic banners sway gently overhead, dropping flakes of faded crimson thread.',
      'Footsteps ring sharply across fractured mosaic tiles beneath towering colonnades.',
    ],
    architecturalDetails: [
      'Tall fluted columns line the room, two of them sheared off halfway to the vaulted ceiling.',
      'Faded crimson and gold war-banners hang in shreds from iron crossbeams far overhead.',
      'Narrow embrasures and crumbled parapet stones overlook a sheer drop beyond the outer wall.',
      'A shattered mosaic eagle spreads across the center of the floor.',
      'Toppled weapon racks and dented tower shields lie half-buried in rubble.',
      'A dry stone hearth large enough to roast an ox dominates the far wall.',
    ],
    purposes: [
      { name: 'Grand Audience Hall', detail: 'A stepped dais and splintered throne command the length of this towering room.' },
      { name: 'Garrison Barracks', detail: 'Rotted bunk frames and iron footlockers sit in disciplined rows.' },
      { name: 'Guardroom & Gatepost', detail: 'Murder-holes pierce the ceiling above an iron winch mechanism.' },
      { name: 'Vaulted Armory', detail: 'Empty pike stands and rusted mail haulks clutter the stone benches.' },
      { name: 'War Council Chamber', detail: 'A cracked slate campaign table still bears carved wooden troop markers.' },
      { name: 'Banquet Gallery', detail: 'Overturned trestle tables and tarnished pewter goblets litter the floor.' },
      { name: 'Chapel of the Watch', detail: 'Tall lancet niches flank a broken marble altar etched with starbursts.' },
      { name: 'Commander’s Quarters', detail: 'A collapsed canopy bed and iron-bound map chest remain amid fallen plaster.' },
    ],
    encounters: [
      'Disciplined hobgoblin outriders fortifying a makeshift barricade of broken tables',
      'Stone gargoyles perched high along the vaulted capitals, watching silently',
      'A territorial griffon or manticore nesting atop fallen masonry beneath a skylight',
      'Rival treasure hunters arguing beside a half-pried bronze coffer',
      'Animated suits of tarnished plate armor guarding a ceremonial threshold',
    ],
    hazards: [
      'Counterweighted portcullis rigged to drop across the exit when a tripwire snaps (DC 14 Perception)',
      'Unstable masonry cornice poised to cascade down from 30 feet up at loud noise (DC 13 Dex save)',
      'Murder-hole oil chute hidden in the lofty ceiling arches above the choke point',
      'Rusted swinging halberd pendulum concealed inside a decorative wall pillar (DC 15 Investigation)',
    ],
    tricks: [
      'War-table relief map where sliding the lead figurine onto the keep opens a wall cache',
      'Echoing acoustic dome: whispering at the focal tile lets you hear conversations in an adjacent room',
      'Mounted heraldic shields missing one crest; placing the right sigil unlocks a concealed iron drawer',
      'Ceremonial bronze brazier that flares with bright golden light for 1 hour if fed a drop of oil',
    ],
    treasureFlavor: [
      'locked inside a dented regimental pay-chest under a collapsed table',
      'stashed behind a loose keystone beneath the ruined dais',
      'wrapped in oiled waxed canvas inside an overturned footlocker',
      'gleaming among fallen rubble beside a gilded banner finial',
    ],
  },
  {
    id: 'overgrown',
    name: 'Overgrown Sanctuary',
    icon: '🌿',
    tagline: 'Dense foliage, knotted roots, and moss-draped stone',
    summary:
      'Wild vines splitting ancient masonry, thick carpets of damp moss, hanging canopies, and humid earthy air.',
    mapStyle: {
      lightTint: 'rgba(56, 128, 76, 0.12)',
      darkTint: 'rgba(84, 178, 112, 0.15)',
      accentHex: '#3f8a57',
      featureMarker: 'foliage',
    },
    titlePrefixes: ['Verdant', 'Root-Bound', 'Thorn-Choked', 'Mossy', 'Bramble', 'Wild'],
    titleNouns: ['Sanctuary', 'Arboretum', 'Ruins', 'Cloister', 'Conservatory', 'Grove-Vault'],
    ceilings: [
      'Fractured stone roof woven thick with dense hanging vines and fern canopies (18 ft)',
      'Collapsed vaulted dome open to tangled boughs and dappled canopy light (25 ft)',
      'Low mossy stonework buckled downward by immense gnarled tree roots (12 ft)',
      'Trellised stone ribs completely swallowed in curtain-like ivy (20 ft)',
    ],
    lighting: [
      'Dappled emerald light filters down through thick overhead foliage',
      'Soft chartreuse glow from clusters of bioluminescent shelf fungi',
      'Murky, shaded green twilight beneath a dense ceiling tangle of creepers',
      'Shafts of humid sunlight illuminate drifting pollen motes',
    ],
    atmospheres: [
      'Dense foliage spills across the chamber, and the warm, humid air smells of crushed leaves, wet loam, and sweet blossoms.',
      'Thick vines twine around every column while cicadas and dripping dew fill the quiet.',
      'Springy cushions of emerald moss muffle every footstep across the buckled flagstones.',
      'Gnarled roots pry apart the ancient stonework, turning the chamber into a living greenhouse.',
    ],
    architecturalDetails: [
      'Arm-thick roots erupt through the floor tiles, creating natural ridges and alcoves.',
      'A cracked stone fountain overflows into a mossy basin choked with water lilies.',
      'Curtains of flowering creepers drape over weathered dryad and stag reliefs.',
      'Clusters of oversized bracket fungi form natural steps up one damp wall.',
      'Overgrown stone planters burst with wild ferns and thorny briars.',
      'Shattered glass-and-iron skylight frames lie tangled in creeping ivy.',
    ],
    purposes: [
      { name: 'Sunken Conservatory', detail: 'Shattered terracotta pots and stone seed-beds overflow with wild greenery.' },
      { name: 'Mossy Cloister', detail: 'A colonnaded walkway surrounds a dense central thicket of ferns and roots.' },
      { name: 'Druidic Shrine', detail: 'A vine-wrapped standing stone leans at the center of a mossy ring.' },
      { name: 'Overgrown Atrium', detail: 'A collapsed skylight pours rain and sun onto a miniature indoor jungle.' },
      { name: 'Root-Split Scriptorium', detail: 'Rotted shelving cradles mildewed scrolls intertwined with creeping tendrils.' },
      { name: 'Spring Basin Room', detail: 'Clear spring water bubbles from a carved lion’s mouth into lush reeds.' },
      { name: 'Briar-Choked Hall', detail: 'Dense bramble thickets narrow the walkable paths between carved pillars.' },
      { name: 'Herbalist’s Cellar', detail: 'Cracked glass vials and overgrown drying racks smell of sage and bitterroot.' },
    ],
    encounters: [
      'Camouflaged twig blights and vine creatures blending seamlessly into the dense foliage',
      'Giant wolf spiders anchored in silk funnels high among the hanging roots',
      'Territorial fey sprites pelting trespassers with sleep-pollen darts from the canopy',
      'A shambling mound curled like a heap of wet compost beside the mossy fountain',
      'Feral stirges roosting beneath the tangled ceiling rafters',
    ],
    hazards: [
      'Patch of crimson-spotted puffball fungi that bursts into choking spore clouds when stepped near (DC 13 Con save)',
      'Razor-thorned briar snares hidden beneath soft moss (DC 14 Survival / Dex save)',
      'Slick algae-coated flagstones sloping into a sunken root-tangled cistern (DC 12 Acrobatics)',
      'Grasping assassin-vine tendril draped across the doorway like harmless ivy (DC 15 Nature / Perception)',
    ],
    tricks: [
      'Glowing moon-blossom bud that opens when sung to or watered, yielding nectar that restores 1d8 HP',
      'Hollow ironwood tree trunk containing a dry cache of preserved travelers’ notes and a silver key',
      'Sun-dial plinth overgrown with moss; clearing the leaves redirects a beam of light toward a secret seam',
      'Chattering carved stone owl whose eyes turn toward the nearest hidden passage when fed a nut or berry',
    ],
    treasureFlavor: [
      'nestled inside the gnarled hollow of an encroaching oak root',
      'half-submerged at the bottom of a crystal-clear mossy basin',
      'tangled inside a bird’s nest high in the ruined stone trellis',
      'wrapped in preserved waxed leather beneath a fallen stone planter',
    ],
  },
  {
    id: 'cavern',
    name: 'Deep Cavern Warrens',
    icon: '🪨',
    tagline: 'Rough-hewn rock, dripping stalactites, and subterranean depths',
    summary:
      'Natural limestone caverns bridged by rough dwarven stonework, mineral veins, narrow fissures, and echoing drips.',
    mapStyle: {
      lightTint: 'rgba(116, 102, 88, 0.12)',
      darkTint: 'rgba(168, 146, 124, 0.14)',
      accentHex: '#87725e',
      featureMarker: 'stalagmite',
    },
    titlePrefixes: ['Deep', 'Echoing', 'Blackstone', 'Shattered', 'Hollow', 'Subterranean'],
    titleNouns: ['Warrens', 'Caverns', 'Delve', 'Grotto', 'Chasm-Halls', 'Underways'],
    ceilings: [
      'Jagged natural limestone cavern bristling with wet stalactites (22 ft)',
      'Low pick-scarred rock tunnel braced with heavy timber beams (9 ft)',
      'Vaulted mineral grotto disappearing into a dark chimney fissure (35 ft)',
      'Uneven stratified slate shelf dripping cold underground runoff (14 ft)',
    ],
    lighting: [
      'Absolute subterranean darkness; even dim light stops short at jagged outcrops',
      'Faint pale shimmer from veins of quartz and luminous cave lichen',
      'Smoke-stained iron torch sconces hammered into rough rock walls',
      'Glimmering reflections dance on shallow subterranean rivulets',
    ],
    atmospheres: [
      'Cool underground air carries the sharp tang of wet slate, iron ore, and distant bat guano.',
      'A steady rhythmic plink of water droplets echoes across rough-hewn stone walls and shadowed stalagmites.',
      'Loose scree crunches underfoot along uneven bedrock ledges.',
      'A low subterranean rumble vibrates faintly through the soles of your boots.',
    ],
    architecturalDetails: [
      'Jagged stalagmites cluster near the walls, forming natural cover and narrow sightlines.',
      'A trickle of icy groundwater cuts a winding channel across the uneven stone floor.',
      'Pickaxe marks and abandoned iron pitons trace a glittering seam of fool’s gold.',
      'Splintered minecart rails terminate abruptly at a heap of collapsed shale.',
      'Stacks of rough-cut supply crates sit beside a cold charcoal firepit.',
      'A narrow vertical fissure vents a cool breeze from somewhere far below.',
    ],
    purposes: [
      { name: 'Stalagmite Grotto', detail: 'Calcified stone columns and glistening flowstone drapes crowd the cavern.' },
      { name: 'Abandoned Mine Heading', detail: 'Timber cribbing and rusty iron ore carts mark a halted excavation.' },
      { name: 'Subterranean Camp', detail: 'A cold ring of stones, chewed bones, and crude bedrolls suggest recent habitation.' },
      { name: 'Underground Spring', detail: 'A deep, still pool of freezing mineral water mirrors the jagged ceiling.' },
      { name: 'Smuggler’s Cache', detail: 'Stacked barrels and waxed tarps rest dry atop a raised stone ledge.' },
      { name: 'Crystal Vein Pocket', detail: 'Clusters of cloudy amethyst and quartz jut from a fractured wall.' },
      { name: 'Fissure Crossing', detail: 'Stout wooden planks span a narrow, echoing crack in the bedrock.' },
      { name: 'Fungus Terraces', detail: 'Pale, rubbery cave mushrooms grow in stepped rings across damp loam.' },
    ],
    encounters: [
      'A scouting band of goblin or kobold tunnel-fighters crouched behind stalagmites',
      'Burrowing giant badgers or an ankheg erupting from loose gravel',
      'A cluster of piercers clinging silently among the ceiling stalactites',
      'Troglodyte scavengers guarding a pile of shiny subterranean trinkets',
      'A grumpy earth elemental or animated boulder blocking the central path',
    ],
    hazards: [
      'Loose ceiling shale primed to drop a rockslide at heavy vibrations (DC 14 Survival / DC 13 Dex save)',
      'Pocket of odorless subterranean chokedamp collecting in a low floor depression (DC 13 Con save)',
      'Rotted mine-bridge planks spanning a 15-foot crevice (DC 12 Perception to spot dry rot)',
      'Tripwire-rigged tumbling boulder snare set by clever tunnel denizens (DC 14 Investigation)',
    ],
    tricks: [
      'Resonant hollow stalagmites that chime pure musical notes; striking ascending tones reveals a hidden alcove',
      'Mineral-rich spring that coats nonmagical blades in temporary silvered sheen for 1 hour',
      'Chalk trail arrows left by a previous dwarven survey team pointing safely past a trap',
      'Natural steam vent that can quickly warm chilled travelers or obscure vision in a thick mist',
    ],
    treasureFlavor: [
      'wedged inside a glittering quartz fissure high on the rock wall',
      'buried beneath a loose cairn of flat river stones',
      'stuffed inside a waterlogged leather miner’s pack behind a timber brace',
      'piled neatly atop a flat stalagmite like a magpie’s hoard',
    ],
  },
  {
    id: 'arcane',
    name: 'Arcane Sanctum',
    icon: '🔮',
    tagline: 'Etched runic floors, crystalline light, and humming aether',
    summary:
      'Polished obsidian geometry, floating dust motes, shattered astrolabes, and corridors buzzing with lingering spellcraft.',
    mapStyle: {
      lightTint: 'rgba(72, 108, 178, 0.12)',
      darkTint: 'rgba(110, 158, 240, 0.16)',
      accentHex: '#4b73c2',
      featureMarker: 'rune',
    },
    titlePrefixes: ['Astral', 'Gilded', 'Runic', 'Shattered', 'Aetheric', 'Obsidian'],
    titleNouns: ['Sanctum', 'Orrery', 'Observatory', 'Athenaeum', 'Vault', 'Conduit'],
    ceilings: [
      'Smooth obsidian dome inlaid with tarnished brass constellations (28 ft)',
      'Precision-cut geometric vaults crossed by floating wisps of pale violet light (24 ft)',
      'Tall faceted stone prisms converging toward an inactive crystal focus (32 ft)',
      'Mirrored slate coffered ceiling reflecting distorted shadows below (18 ft)',
    ],
    lighting: [
      'Steady pale azure glow radiates from faceted crystal sconces along the walls',
      'Flickering arcane sigils on the floor pulse in slow, rhythmic waves',
      'Dim silvery starlight seems to seep from inlaid ceiling constellations',
      'Unnatural twilight where shadows occasionally lean away from torchlight',
    ],
    atmospheres: [
      'The dry air crackles with faint static, smelling of ozone, old parchment, and melted sealing wax.',
      'Fine silver dust motes hang suspended midair as if gravity only half-applies here.',
      'A low, crystalline hum vibrates from the inlaid floor runes.',
      'Every spoken word carries a crisp, glassy resonance across the polished stonework.',
    ],
    architecturalDetails: [
      'Concentric brass circles and faded chalk glyphs cover the central flagstones.',
      'Tall obsidian shelves hold cracked glass alembics and petrified scroll tubes.',
      'A frozen brass astrolabe hangs from a silver chain, its rings slowly ticking.',
      'Scorched arcane blast marks radiate outward from a shattered marble lectern.',
      'Hovering pebbles drift lazily inches above a cracked crystal plinth.',
      'Geometric tapestries woven with metallic thread depict planar alignments.',
    ],
    purposes: [
      { name: 'Summoning Rotunda', detail: 'Inlaid silver circles surround a scorched central containment sigil.' },
      { name: 'Alchemical Laboratory', detail: 'Slate benches bear tangled copper coils and stained glass retorts.' },
      { name: 'Arcane Scriptorium', detail: 'Slanted brass desks and wards against moisture once safeguarded spellbooks.' },
      { name: 'Planar Orrery', detail: 'Suspended spheres of hammered copper and lapis represent distant worlds.' },
      { name: 'Golem Workshop', detail: 'An unfinished clay-and-iron chassis rests beneath heavy brass hoists.' },
      { name: 'Divination Chamber', detail: 'A shallow pool of dark mercury reflects stars that are not on the ceiling.' },
      { name: 'Relic Containment Vault', detail: 'Empty glass display cylinders stand ringed by dormant containment runes.' },
      { name: 'Apprentice Gallery', detail: 'Chalk-covered slate boards display half-finished geometric equations.' },
    ],
    encounters: [
      'Erratic arcane constructs (animated armor or flying swords) executing outdated guard protocols',
      'A mischievous pack of mephits escaped from shattered elemental containment jars',
      'A curious nothic or spectral scholar obsessed with quizzing intruders for secrets',
      'Living spell remnants crackling like miniature lightning storms across the runes',
      'A rogue wizard’s homunculus and clockwork familiar defending a locked lectern',
    ],
    hazards: [
      'Triggered repulsion glyph inlaid along the central ring (DC 15 Arcana / DC 14 Str save or pushed 15 ft)',
      'Leaking alchemical containment vat releasing shimmering hallucinogenic vapor (DC 13 Wis save)',
      'Arcing static conduit between two copper pillars discharging every 6 seconds (DC 14 Dex save)',
      'Gravity-inversion tile that briefly flings careless steps toward the vaulted ceiling (DC 15 Investigation)',
    ],
    tricks: [
      'Brass astrolabe: aligning the three planetary rings grants advantage on the next Arcana or History check',
      'Speaking mirror that answers one yes-or-no question about the dungeon layout before frosting over',
      'Crystal recharging plinth that restores a spent torch or lights a nonmagical weapon with dim blue glow',
      'Teleportation chalk pad paired with a matching pad elsewhere in the sanctum',
    ],
    treasureFlavor: [
      'suspended inside a fragile, fading stasis bubble atop a brass lectern',
      'locked inside a warded rosewood scroll-case with a bent clasp',
      'tucked behind a false panel inside an obsidian shelving alcove',
      'resting on a velvet-lined brass scale amid shattered crystal lenses',
    ],
  },
  {
    id: 'flooded',
    name: 'Drowned Vaults',
    icon: '🌊',
    tagline: 'Ankle-deep brackish water, slick stone, and tidal echoes',
    summary:
      'Half-submerged sluice halls, barnacle-crusted arches, rusted iron grates, and the rhythmic slosh of subterranean tides.',
    mapStyle: {
      lightTint: 'rgba(42, 124, 146, 0.13)',
      darkTint: 'rgba(72, 174, 198, 0.16)',
      accentHex: '#2f8299',
      featureMarker: 'water',
    },
    titlePrefixes: ['Drowned', 'Sunken', 'Tidal', 'Brine-Soaked', 'Barnacle', 'Submerged'],
    titleNouns: ['Vaults', 'Cisterns', 'Sluiceways', 'Under-Temple', 'Baths', 'Reservoir'],
    ceilings: [
      'Water-stained Romanesque arches streaked with white salt deposits (16 ft)',
      'Low damp brick vaults dripping steady ribbons of brackish water (11 ft)',
      'High cistern dome echoing with every splash and distant surge (28 ft)',
      'Cracked stone lintels draped with slick dark kelp and dangling iron chains (14 ft)',
    ],
    lighting: [
      'Rippling caustic reflections dance across the damp ceiling from any light source',
      'Murky gloom illuminated faintly by pale sea-moss clinging near the waterline',
      'Dark, glassy water conceals the uneven depth of the submerged flagstones',
      'Rusted wall lanterns hang crookedly above the high-tide stain line',
    ],
    atmospheres: [
      'Ankle-deep brackish water sloshes around your boots, carrying the cold scent of salt, wet iron, and sea-kelp.',
      'Every splash sends long, hollow ripples echoing down half-flooded stone corridors.',
      'Barnacle-crusted masonry and slick green algae coat the lower walls up to waist height.',
      'A muffled rhythmic surge suggests these vaults still breathe with a distant tide.',
    ],
    architecturalDetails: [
      'Rusted iron sluice grates divide flooded drainage channels beneath raised walkways.',
      'A high-water tide mark rings the room four feet up the weathered stonework.',
      'Barnacles and pale mussels encrust the bases of toppled stone amphorae.',
      'Slick stone causeways sit just inches above the dark, murmuring water.',
      'Corroded bronze valve wheels jut from the wet wall beside stone culverts.',
      'Floating driftwood and wax-sealed corks bob lazily in a flooded corner.',
    ],
    purposes: [
      { name: 'Flooded Cistern', detail: 'Raised masonry piers cross a wide reservoir of dark, echoing water.' },
      { name: 'Sluice Control Room', detail: 'Seized iron gears and heavy bronze floodgate wheels line the upper ledge.' },
      { name: 'Sunken Bathhouse', detail: 'Mosaic dolphins and tiled steps vanish beneath murky green water.' },
      { name: 'Drowned Reliquary', detail: 'Stone plinths rise like tiny islands above the ankle-deep tide.' },
      { name: 'Smuggler’s Boat-Lock', detail: 'Rotted mooring rings and a half-sunk skiff rest beside a stone quay.' },
      { name: 'Aqueduct Junction', detail: 'Twin arched channels pour steady curtains of runoff into a grated drain.' },
      { name: 'Salt-Stained Storeroom', detail: 'Waterlogged crates and barnacle-spotted ceramic jars huddle on high shelves.' },
      { name: 'Tidal Shrine', detail: 'A weathered sea-deity statue stands waist-deep in swirling foam.' },
    ],
    encounters: [
      'Giant crabs or reef sharks prowling the deeper submerged channels',
      'Kuo-toa or sahuagin scouts emerging silently from a flooded floor grate',
      'A pack of waterlogged zombies tangled in rotting fishing nets',
      'Swarms of quippers darting between submerged masonry steps',
      'A territorial water weird coiled invisibly inside the central cistern basin',
    ],
    hazards: [
      'Submerged 10-foot sump hidden beneath opaque murky water (DC 13 Survival / Perception)',
      'Sudden tidal surge rushing through a broken sluice gate (DC 13 Str save or knocked prone)',
      'Algae-slick causeway stones risking a clumsy spill into deep water (DC 12 Acrobatics)',
      'Rusted iron grate concealing a suction vortex toward a lower drain pipe (DC 14 Athletics)',
    ],
    tricks: [
      'Turning the bronze sluice wheel lowers the water level across the wing, revealing a dry floor compartment',
      'Barnacle-covered diving bell still holding a pocket of fresh air and a dry waterproof ledger',
      'Carved tide-gauge pillar predicting the exact minute the submerged northern archway drains clear',
      'Echoing stone conch mounted in the wall that calms agitated aquatic beasts when blown',
    ],
    treasureFlavor: [
      'sealed inside a pitch-caulked sea chest wedged under a stone pier',
      'glinting through three feet of clear water inside a tiled bathing basin',
      'stashed inside a waxed-canvas mariner’s tube hooked high above the tide line',
      'tucked inside a salt-crusted ceramic amphora behind a bronze sluice wheel',
    ],
  },
];

/**
 * DMG-inspired Starting Area Table (d10)
 */
export const STARTING_AREA_TABLE = [
  { min: 1, max: 2, label: 'Square Entry Chamber (20 × 20 ft)', shape: 'square', w: 4, h: 4, exits: 3 },
  { min: 3, max: 4, label: 'Broad Vestibule (30 × 20 ft)', shape: 'rectangle', w: 6, h: 4, exits: 3 },
  { min: 5, max: 6, label: 'Pillared Entry Hall (30 × 30 ft)', shape: 'pillared', w: 6, h: 6, exits: 4 },
  { min: 7, max: 8, label: 'Octagonal Rotunda (25 × 25 ft)', shape: 'octagon', w: 5, h: 5, exits: 3 },
  { min: 9, max: 10, label: 'Grand Stairwell Landing (30 × 25 ft)', shape: 'rectangle', w: 6, h: 5, exits: 3, hasStairs: true },
];

/**
 * DMG-inspired Passage Table (d20)
 */
export const PASSAGE_TABLE = [
  { min: 1, max: 4, lengthTiles: 3, kind: 'straight', label: 'Straight passage (15 ft)' },
  { min: 5, max: 8, lengthTiles: 4, kind: 'straight', label: 'Straight passage (20 ft)' },
  { min: 9, max: 11, lengthTiles: 5, kind: 'straight', label: 'Long straight passage (25 ft)' },
  { min: 12, max: 14, lengthTiles: 4, kind: 'bend-left', label: 'Passage bends left (20 ft)' },
  { min: 15, max: 17, lengthTiles: 4, kind: 'bend-right', label: 'Passage bends right (20 ft)' },
  { min: 18, max: 20, lengthTiles: 6, kind: 'straight', label: 'Extended gallery corridor (30 ft)' },
];

/**
 * DMG-inspired Passage Width Table (d12)
 */
export const PASSAGE_WIDTH_TABLE = [
  { min: 1, max: 3, widthTiles: 1, widthFt: 5, label: '5 ft narrow passage' },
  { min: 4, max: 10, widthTiles: 2, widthFt: 10, label: '10 ft standard corridor' },
  { min: 11, max: 12, widthTiles: 2, widthFt: 10, label: '10 ft vaulted gallery' },
];

/**
 * DMG-inspired Door Type Table (d20)
 */
export const DOOR_TYPE_TABLE = [
  { min: 1, max: 7, type: 'wooden', label: 'Wooden Door', isLocked: false, isSecret: false, dc: null },
  { min: 8, max: 10, type: 'wooden-barred', label: 'Barred Wooden Door', isLocked: true, isSecret: false, dc: 14 },
  { min: 11, max: 13, type: 'iron', label: 'Ironbound Door (Locked)', isLocked: true, isSecret: false, dc: 15 },
  { min: 14, max: 15, type: 'stone', label: 'Heavy Stone Slab', isLocked: false, isSecret: false, dc: 13 },
  { min: 16, max: 17, type: 'portcullis', label: 'Iron Portcullis', isLocked: true, isSecret: false, dc: 16 },
  { min: 18, max: 19, type: 'archway', label: 'Open Stone Archway', isLocked: false, isSecret: false, dc: null },
  { min: 20, max: 20, type: 'secret', label: 'Secret Door', isLocked: false, isSecret: true, dc: 15 },
];

/**
 * DMG-inspired Chamber Shape & Dimension Table (d20)
 */
export const CHAMBER_SHAPE_TABLE = [
  { min: 1, max: 3, shape: 'square', w: 4, h: 4, label: 'Square (20 × 20 ft)' },
  { min: 4, max: 6, shape: 'square', w: 5, h: 5, label: 'Square (25 × 25 ft)' },
  { min: 7, max: 9, shape: 'rectangle', w: 6, h: 4, label: 'Rectangular (30 × 20 ft)' },
  { min: 10, max: 12, shape: 'rectangle', w: 4, h: 6, label: 'Rectangular (20 × 30 ft)' },
  { min: 13, max: 14, shape: 'rectangle', w: 7, h: 5, label: 'Grand Hall (35 × 25 ft)' },
  { min: 15, max: 16, shape: 'octagon', w: 5, h: 5, label: 'Octagonal Chamber (25 × 25 ft)' },
  { min: 17, max: 18, shape: 'circle', w: 6, h: 6, label: 'Circular Rotunda (30 ft dia.)' },
  { min: 19, max: 20, shape: 'pillared', w: 7, h: 6, label: 'Pillared Hall (35 × 30 ft)' },
];

/**
 * DMG-inspired Chamber Contents / Stocking Table (d100)
 */
export const CHAMBER_CONTENTS_TABLE = [
  { min: 1, max: 28, category: 'empty', label: 'Empty Chamber', badgeVariant: 'neutral', icon: '🕯️' },
  { min: 29, max: 52, category: 'encounter', label: 'Inhabitants / Encounter', badgeVariant: 'error', icon: '⚔️' },
  { min: 53, max: 64, category: 'encounter-treasure', label: 'Guarded Treasure', badgeVariant: 'warning', icon: '🐉' },
  { min: 65, max: 78, category: 'hazard', label: 'Trap or Hazard', badgeVariant: 'warning', icon: '⚠️' },
  { min: 79, max: 90, category: 'trick', label: 'Trick or Interactive Feature', badgeVariant: 'accent', icon: '✨' },
  { min: 91, max: 100, category: 'treasure', label: 'Hidden Treasure Cache', badgeVariant: 'success', icon: '💰' },
];

/**
 * DMG-inspired Stairs Table (d10)
 */
export const STAIRS_TABLE = [
  { min: 1, max: 3, direction: 'down', label: 'Spiral staircase descending to a lower level' },
  { min: 4, max: 6, direction: 'down', label: 'Broad stone steps leading deeper underground' },
  { min: 7, max: 8, direction: 'up', label: 'Narrow stone staircase ascending to an upper gallery' },
  { min: 9, max: 10, direction: 'down', label: 'Rusted iron ladder descending a vertical shaft' },
];

/**
 * 3D Multi-Elevation Chamber Architecture Table (d20)
 * Rolled when 3D multi-elevation dungeon generation is enabled.
 */
export const CHAMBER_3D_ARCHITECTURE_TABLE = [
  {
    min: 1,
    max: 4,
    type: 'flat',
    label: 'Level Chamber',
    icon: '▬',
    summary: 'Uniform stone floor aligned with its corridor level.',
    tacticalNote: null,
  },
  {
    min: 5,
    max: 8,
    type: 'raised-dais',
    label: 'Raised Dais',
    icon: '🏛️',
    summary: 'A central stone dais rises 5 feet above the surrounding floor.',
    tacticalNote: 'Elevated central dais (+5 ft) offers commanding high ground and clear sightlines.',
  },
  {
    min: 9,
    max: 11,
    type: 'sunken-pit',
    label: 'Sunken Basin',
    icon: '🕳️',
    summary: 'An outer stone walkway rings a recessed floor sunk 5–10 feet below.',
    tacticalNote: 'Recessed central floor (−5 to −10 ft) creates a natural depression surrounded by elevated ledges.',
  },
  {
    min: 12,
    max: 14,
    type: 'tiered-gallery',
    label: 'Tiered Gallery',
    icon: '🪜',
    summary: 'Wide stone steps ascend in progressive tiers from one side of the hall to the other.',
    tacticalNote: 'Three stepped elevation tiers (+0 / +5 / +10 ft) create staggered cover and vertical staging.',
  },
  {
    min: 15,
    max: 17,
    type: 'bridge-chasm',
    label: 'Bridge Over Chasm',
    icon: '🌉',
    summary: 'A narrow stone bridge spans a 10-foot-deep cleft cutting straight across the chamber.',
    tacticalNote: 'Narrow bridge spans a −10 ft chasm; shoving or falling off risks a hard drop into the cleft.',
  },
  {
    min: 18,
    max: 20,
    type: 'mezzanine',
    label: 'Overlook Mezzanine',
    icon: '🏗️',
    summary: 'A split-level stone balcony overlooks the lower half of the chamber from 10 feet up.',
    tacticalNote: 'Split-level balcony (+10 ft) provides an elevated perch overlooking the lower floor.',
  },
];

export function getThemeById(themeId) {
  return DUNGEON_THEMES.find((t) => t.id === themeId) ?? DUNGEON_THEMES[0];
}

export function getSizeById(sizeId) {
  return DUNGEON_SIZES.find((s) => s.id === sizeId) ?? DUNGEON_SIZES[1];
}
