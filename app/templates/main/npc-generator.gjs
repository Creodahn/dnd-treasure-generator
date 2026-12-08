import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FlexColumn,
  InputLabel,
  RadioGroup,
  SectionHeader,
  Select,
  StatBox,
  TextInput,
} from '@creodahn/ember-core-ui';
import { textFormat } from 'dnd-treasure-generator/helpers/text-format';
import {
  getGenderLabel,
  getNamePoolForRaceAndGender,
} from 'dnd-treasure-generator/services/npc-generator';

const ABILITY_FIELDS = [
  { key: 'strength', label: 'STR' },
  { key: 'dexterity', label: 'DEX' },
  { key: 'constitution', label: 'CON' },
  { key: 'intelligence', label: 'INT' },
  { key: 'wisdom', label: 'WIS' },
  { key: 'charisma', label: 'CHA' },
];

function isPositive(value) {
  return Number(value) > 0;
}

export default class MainNpcGeneratorTemplate extends Component {
  @service npcGenerator;
  @service toast;

  @tracked selectedRaceId = '';
  @tracked selectedGender = 'female';
  @tracked npcName = '';
  @tracked selectedOccupationId = '';
  @tracked selectedAlignment = '';
  @tracked currentNpc = null;

  get races() {
    return Array.isArray(this.args.model) ? this.args.model : [];
  }

  get selectedRace() {
    if (!this.selectedRaceId) return null;
    return (
      this.races.find((race) => String(race.id) === String(this.selectedRaceId)) ??
      null
    );
  }

  get genderOptions() {
    return this.npcGenerator.genders;
  }

  get occupationOptions() {
    return this.npcGenerator.occupations;
  }

  get alignmentOptions() {
    return this.npcGenerator.alignments;
  }

  get previewAbilityBonuses() {
    const race = this.selectedRace;
    if (!race) return [];
    return ABILITY_FIELDS.filter((field) => Number(race[field.key]) > 0).map(
      (field) => ({
        label: field.label,
        bonus: `+${race[field.key]}`,
      })
    );
  }

  get previewSampleNames() {
    if (!this.selectedRace) return [];
    return getNamePoolForRaceAndGender(this.selectedRace, this.selectedGender)
      .given;
  }

  get selectedGenderLabel() {
    return getGenderLabel(this.selectedGender);
  }

  get isCurrentNpcSaved() {
    if (!this.currentNpc) return false;
    return this.npcGenerator.savedNpcs.some(
      (item) => item.id === this.currentNpc.id
    );
  }

  isSelectedValue = (current, target) => {
    return String(current ?? '') === String(target ?? '');
  };

  _syncControlsToNpc(npc) {
    if (!npc) return;
    this.selectedRaceId = String(npc.race.id);
    this.selectedGender = npc.gender;
    this.npcName = npc.name;
    this.selectedOccupationId = npc.occupation.id;
    this.selectedAlignment = npc.alignment;
  }

  handleRaceChange = (event) => {
    this.selectedRaceId = event.target.value;
  };

  handleGenderChange = (nextGender) => {
    this.selectedGender = nextGender;
  };

  handleNameInput = (event) => {
    this.npcName = event.target.value;
    if (this.currentNpc && event.target.value.trim()) {
      this.currentNpc = {
        ...this.currentNpc,
        name: event.target.value.trim(),
      };
    }
  };

  handleOccupationChange = (event) => {
    this.selectedOccupationId = event.target.value;
  };

  handleAlignmentChange = (event) => {
    this.selectedAlignment = event.target.value;
  };

  handleRollName = () => {
    let race = this.selectedRace;
    if (!race && this.races.length > 0) {
      race = this.races[Math.floor(Math.random() * this.races.length)];
      this.selectedRaceId = String(race.id);
    }
    if (!race) return;

    const nextName = this.npcGenerator.pickRandomName(
      race,
      this.selectedGender,
      { excludeName: this.npcName }
    );
    this.npcName = nextName;

    if (
      this.currentNpc &&
      String(this.currentNpc.race.id) === String(race.id) &&
      this.currentNpc.gender === this.selectedGender
    ) {
      this.currentNpc = {
        ...this.currentNpc,
        name: nextName,
      };
    }
  };

  handleGenerateNpc = (event) => {
    event?.preventDefault();
    const generated = this.npcGenerator.generateNpc({
      races: this.races,
      race: this.selectedRace,
      gender: this.selectedGender,
      occupationId: this.selectedOccupationId || null,
      alignment: this.selectedAlignment || null,
      customName: this.npcName,
    });
    if (!generated) return;
    this.currentNpc = generated;
    this._syncControlsToNpc(generated);
  };

  handleQuickCreate = () => {
    const generated = this.npcGenerator.quickCreate(this.races);
    if (!generated) return;
    this.currentNpc = generated;
    this._syncControlsToNpc(generated);
  };

  handleRerollSheetName = () => {
    if (!this.currentNpc) return;
    const updated = this.npcGenerator.rerollName(this.currentNpc);
    this.currentNpc = updated;
    this.npcName = updated.name;
  };

  handleRerollStats = () => {
    if (!this.currentNpc) return;
    this.currentNpc = this.npcGenerator.rerollAbilities(this.currentNpc);
  };

  handleRerollPersonality = () => {
    if (!this.currentNpc) return;
    this.currentNpc = this.npcGenerator.rerollPersonality(this.currentNpc);
  };

  handleSaveNpc = () => {
    if (!this.currentNpc) return;
    this.npcGenerator.saveNpc(this.currentNpc);
    this.toast.show({
      title: 'NPC saved to roster',
      message: `${this.currentNpc.name} (${this.currentNpc.occupation.label}) added to your session roster.`,
      variant: 'success',
      icon: '📌',
      duration: 2800,
    });
  };

  handleLoadSavedNpc = (npc) => {
    this.currentNpc = npc;
    this._syncControlsToNpc(npc);
  };

  handleRemoveSavedNpc = (npc, event) => {
    event.stopPropagation();
    this.npcGenerator.removeSavedNpc(npc.id);
  };

  handleCopyMarkdown = async () => {
    if (!this.currentNpc) return;
    const markdown = this.npcGenerator.formatMarkdown(this.currentNpc);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
      }
      this.toast.show({
        title: 'NPC sheet copied',
        message: `${this.currentNpc.name} copied to clipboard as Markdown.`,
        variant: 'success',
        icon: '📋',
        duration: 2800,
      });
    } catch {
      this.toast.show({
        title: 'Could not access clipboard',
        message: 'Your browser blocked automatic clipboard copy.',
        variant: 'warning',
        icon: '⚠️',
        duration: 2800,
      });
    }
  };

  <template>
    <FlexColumn @gap="20px" data-test-npc-generator-page>
      <div class="npc-page-header">
        <SectionHeader
          @icon="🎭"
          @title="NPC Generator"
          @subtitle="Craft ready-to-run D&D 5e NPCs with race & gender naming, ability scores, mannerisms, and plot hooks."
        />
        <Button
          @variant="primary"
          data-test-npc-quick-create
          {{on "click" this.handleQuickCreate}}
        >
          ⚡ Quick Create NPC
        </Button>
      </div>

      <div class="split-grid">
        {{! Left Column: NPC Builder Controls }}
        <Card
          @variant="panel"
          @icon="🧬"
          @title="NPC Builder"
          @subtitle="Customize ancestry, gender, and name — or roll a full character instantly."
        >
          <form {{on "submit" this.handleGenerateNpc}}>
            <FlexColumn @gap="14px">
              <Select
                @label="Race"
                id="race-select"
                data-test-race-select
                {{on "change" this.handleRaceChange}}
                as |s|
              >
                <s.Option
                  value=""
                  selected={{this.isSelectedValue this.selectedRaceId ""}}
                >
                  Select a Race (or Random)
                </s.Option>
                {{#each this.races as |race|}}
                  <s.Option
                    value={{race.id}}
                    selected={{this.isSelectedValue this.selectedRaceId race.id}}
                  >
                    {{textFormat race.name "capitalize"}}
                  </s.Option>
                {{/each}}
              </Select>

              <FlexColumn @gap="6px">
                <InputLabel>Gender</InputLabel>
                <RadioGroup
                  @variant="segmented"
                  @label="NPC gender"
                  @options={{this.genderOptions}}
                  @value={{this.selectedGender}}
                  @onChange={{this.handleGenderChange}}
                  data-test-gender-picker
                />
              </FlexColumn>

              <FlexColumn @gap="6px">
                <InputLabel for="npc-name-input">Name</InputLabel>
                <div class="npc-name-row">
                  <TextInput
                    id="npc-name-input"
                    @placeholder="Leave blank or roll a name..."
                    value={{this.npcName}}
                    data-test-npc-name-input
                    {{on "input" this.handleNameInput}}
                  />
                  <Button
                    @variant="secondary"
                    @size="sm"
                    title="Pick a randomized name based on race and gender"
                    data-test-roll-name
                    {{on "click" this.handleRollName}}
                  >
                    🎲 Name
                  </Button>
                </div>
              </FlexColumn>

              <Select
                @label="Occupation"
                id="occupation-select"
                data-test-occupation-select
                {{on "change" this.handleOccupationChange}}
                as |s|
              >
                <s.Option
                  value=""
                  selected={{this.isSelectedValue this.selectedOccupationId ""}}
                >
                  Any Occupation (Random)
                </s.Option>
                {{#each this.occupationOptions as |occ|}}
                  <s.Option
                    value={{occ.id}}
                    selected={{this.isSelectedValue this.selectedOccupationId occ.id}}
                  >
                    {{occ.label}}
                  </s.Option>
                {{/each}}
              </Select>

              <Select
                @label="Alignment"
                id="alignment-select"
                data-test-alignment-select
                {{on "change" this.handleAlignmentChange}}
                as |s|
              >
                <s.Option
                  value=""
                  selected={{this.isSelectedValue this.selectedAlignment ""}}
                >
                  Any Alignment (Random)
                </s.Option>
                {{#each this.alignmentOptions as |align|}}
                  <s.Option
                    value={{align}}
                    selected={{this.isSelectedValue this.selectedAlignment align}}
                  >
                    {{align}}
                  </s.Option>
                {{/each}}
              </Select>

              <Button
                @type="submit"
                @variant="primary"
                data-test-generate-npc
              >
                🎭 Generate NPC
              </Button>
            </FlexColumn>
          </form>
        </Card>

        {{! Right Column: Full NPC Sheet or Race Preview / Empty State }}
        {{#if this.currentNpc}}
          <Card
            @variant="panel"
            data-test-npc-sheet
          >
            <FlexColumn @gap="16px">
              <div class="npc-sheet-head">
                <div class="npc-sheet-identity">
                  <h2 class="npc-sheet-name" data-test-npc-sheet-name>
                    {{this.currentNpc.name}}
                  </h2>
                  <p class="npc-sheet-tagline" data-test-npc-sheet-tagline>
                    {{this.currentNpc.genderLabel}}
                    {{textFormat this.currentNpc.race.name "capitalize"}}
                    ({{this.currentNpc.race.size}}) ·
                    {{this.currentNpc.occupation.label}} ·
                    {{this.currentNpc.alignment}} ·
                    Age {{this.currentNpc.age}}
                  </p>
                </div>

                <div class="npc-sheet-actions">
                  <Button
                    @variant="secondary"
                    @size="sm"
                    title="Re-roll name for this race & gender"
                    data-test-reroll-name
                    {{on "click" this.handleRerollSheetName}}
                  >
                    🎲 Name
                  </Button>
                  <Button
                    @variant="secondary"
                    @size="sm"
                    title="Re-roll ability scores & combat stats"
                    data-test-reroll-stats
                    {{on "click" this.handleRerollStats}}
                  >
                    🎲 Stats
                  </Button>
                  <Button
                    @variant="secondary"
                    @size="sm"
                    title="Re-roll appearance, mannerisms, and plot hook"
                    data-test-reroll-personality
                    {{on "click" this.handleRerollPersonality}}
                  >
                    🎲 Traits
                  </Button>
                  <Button
                    @variant="secondary"
                    @size="sm"
                    data-test-copy-npc-markdown
                    {{on "click" this.handleCopyMarkdown}}
                  >
                    📋 Copy
                  </Button>
                  <Button
                    @variant={{if this.isCurrentNpcSaved "secondary" "primary"}}
                    @size="sm"
                    data-test-save-npc
                    {{on "click" this.handleSaveNpc}}
                  >
                    {{#if this.isCurrentNpcSaved}}
                      ✓ Saved
                    {{else}}
                      📌 Save
                    {{/if}}
                  </Button>
                </div>
              </div>

              {{! Combat & Derived Stat Strip }}
              <div class="npc-combat-grid" data-test-npc-combat-stats>
                <StatBox
                  @label="Armor Class"
                  @value={{this.currentNpc.combatStats.ac}}
                  @icon="🛡️"
                />
                <StatBox
                  @label="Hit Points"
                  @value={{this.currentNpc.combatStats.hp}}
                  @icon="❤️"
                />
                <StatBox
                  @label="Speed"
                  @value="{{this.currentNpc.combatStats.speed}} ft."
                  @icon="🥾"
                />
                <StatBox
                  @label="Initiative"
                  @value={{this.currentNpc.combatStats.initiative}}
                  @icon="⚡"
                />
                <StatBox
                  @label="Passive Per."
                  @value={{this.currentNpc.combatStats.passivePerception}}
                  @icon="👁️"
                />
              </div>

              {{! 6 Ability Score Boxes }}
              <div class="npc-abilities-grid" data-test-npc-abilities>
                {{#each this.currentNpc.abilities as |ability|}}
                  <div class="npc-ability-box" data-test-ability={{ability.key}}>
                    <span class="npc-ability-label">{{ability.label}}</span>
                    <span class="npc-ability-mod">{{ability.modifierLabel}}</span>
                    <span class="npc-ability-score">{{ability.total}}</span>
                    {{#if (isPositive ability.racialBonus)}}
                      <span class="npc-ability-bonus">
                        +{{ability.racialBonus}} racial
                      </span>
                    {{/if}}
                  </div>
                {{/each}}
              </div>

              {{! Appearance & Roleplay Cues }}
              <div class="npc-detail-grid">
                <div class="room-meta-item">
                  <span class="room-meta-label">Appearance</span>
                  <span class="room-meta-value" data-test-npc-appearance>
                    {{this.currentNpc.appearance}}
                  </span>
                </div>
                <div class="room-meta-item">
                  <span class="room-meta-label">Voice &amp; Cadence</span>
                  <span class="room-meta-value" data-test-npc-voice>
                    {{this.currentNpc.voiceCue}}
                  </span>
                </div>
                <div class="room-meta-item">
                  <span class="room-meta-label">Mannerism</span>
                  <span class="room-meta-value" data-test-npc-mannerism>
                    {{this.currentNpc.mannerism}}
                  </span>
                </div>
                <div class="room-meta-item">
                  <span class="room-meta-label">Interaction Style</span>
                  <span class="room-meta-value" data-test-npc-interaction>
                    {{this.currentNpc.interactionTrait}}
                  </span>
                </div>
              </div>

              {{! Character Depth (Ideal, Bond, Flaw, Hook) }}
              <div class="npc-depth-list">
                <div class="room-contents-box">
                  <span class="room-meta-label">Ideal</span>
                  <p class="room-contents-text" data-test-npc-ideal>
                    {{this.currentNpc.ideal}}
                  </p>
                </div>
                <div class="room-contents-box">
                  <span class="room-meta-label">Bond</span>
                  <p class="room-contents-text" data-test-npc-bond>
                    {{this.currentNpc.bond}}
                  </p>
                </div>
                <div class="room-contents-box">
                  <span class="room-meta-label">Flaw</span>
                  <p class="room-contents-text" data-test-npc-flaw>
                    {{this.currentNpc.flaw}}
                  </p>
                </div>
                <div class="room-contents-box npc-hook-box">
                  <span class="room-meta-label">Plot Hook / Rumor</span>
                  <p class="room-contents-text" data-test-npc-hook>
                    {{this.currentNpc.plotHook}}
                  </p>
                </div>
              </div>

              {{! Pocket Gear & Racial Traits }}
              <div class="npc-detail-grid">
                <div class="room-meta-item npc-tag-section">
                  <span class="room-meta-label">Pocket Gear</span>
                  <div class="npc-badge-list" data-test-npc-gear>
                    {{#each this.currentNpc.pocketGear as |item|}}
                      <Badge @variant="neutral">{{item}}</Badge>
                    {{/each}}
                  </div>
                </div>

                <div class="room-meta-item npc-tag-section">
                  <span class="room-meta-label">Racial Traits</span>
                  <div class="npc-badge-list" data-test-npc-traits>
                    {{#each this.currentNpc.race.traits as |trait|}}
                      <Badge @variant="accent">{{trait}}</Badge>
                    {{/each}}
                  </div>
                </div>
              </div>
            </FlexColumn>
          </Card>
        {{else if this.selectedRace}}
          <Card
            @variant="panel"
            @icon="📜"
            @title={{textFormat this.selectedRace.name "capitalize"}}
            @subtitle={{this.selectedRace.shortDescription}}
            data-test-race-details
          >
            <FlexColumn @gap="16px">
              <div class="npc-combat-grid">
                <StatBox
                  @label="Size"
                  @value={{this.selectedRace.size}}
                  @icon="📏"
                />
                <StatBox
                  @label="Base Speed"
                  @value="{{this.selectedRace.speed}} ft."
                  @icon="🥾"
                />
                <StatBox
                  @label="Source"
                  @value={{this.selectedRace.sourceBook}}
                  @icon="📚"
                />
              </div>

              {{#if this.previewAbilityBonuses.length}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">Ability Score Increases</span>
                  <div class="npc-badge-list" data-test-race-bonuses>
                    {{#each this.previewAbilityBonuses as |item|}}
                      <Badge @variant="accent">
                        {{item.label}} {{item.bonus}}
                      </Badge>
                    {{/each}}
                  </div>
                </FlexColumn>
              {{/if}}

              {{#if this.selectedRace.traits.length}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">Racial Traits</span>
                  <div class="npc-badge-list" data-test-race-traits>
                    {{#each this.selectedRace.traits as |trait|}}
                      <Badge @variant="neutral">{{trait}}</Badge>
                    {{/each}}
                  </div>
                </FlexColumn>
              {{/if}}

              {{#if this.selectedRace.raceNameDescription}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">Naming Traditions</span>
                  <p class="room-contents-text">
                    {{this.selectedRace.raceNameDescription}}
                  </p>
                </FlexColumn>
              {{/if}}

              {{#if this.previewSampleNames.length}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">
                    Sample {{this.selectedGenderLabel}} Names
                  </span>
                  <div class="npc-badge-list" data-test-race-names>
                    {{#each this.previewSampleNames as |sampleName|}}
                      <Badge @variant="neutral">{{sampleName}}</Badge>
                    {{/each}}
                  </div>
                </FlexColumn>
              {{/if}}
            </FlexColumn>
          </Card>
        {{else}}
          <Card @variant="panel">
            <EmptyState
              @variant="full"
              @icon="🎭"
              @title="Ready to Roll an NPC"
              @description="Pick a race and gender to browse names and craft a custom character, or use Quick Create above for a fully randomized NPC."
              data-test-race-empty
            />
          </Card>
        {{/if}}
      </div>

      {{! Session Saved NPC Roster }}
      {{#if this.npcGenerator.savedNpcs.length}}
        <Card
          @variant="panel"
          @icon="📌"
          @title="Session NPC Roster"
          @subtitle="Click any saved character to pull their sheet back up."
          data-test-npc-roster
        >
          <div class="npc-roster-grid">
            {{#each this.npcGenerator.savedNpcs as |saved|}}
              <div
                class="npc-roster-card {{if (this.isSelectedValue this.currentNpc.id saved.id) 'is-active'}}"
                role="button"
                tabindex="0"
                data-test-roster-item={{saved.id}}
                {{on "click" (fn this.handleLoadSavedNpc saved)}}
              >
                <div class="npc-roster-info">
                  <strong class="npc-roster-name">{{saved.name}}</strong>
                  <span class="npc-roster-meta">
                    {{saved.genderLabel}}
                    {{textFormat saved.race.name "capitalize"}} ·
                    {{saved.occupation.label}}
                  </span>
                </div>
                <button
                  type="button"
                  class="npc-roster-remove"
                  aria-label="Remove {{saved.name}} from roster"
                  data-test-roster-remove={{saved.id}}
                  {{on "click" (fn this.handleRemoveSavedNpc saved)}}
                >
                  ×
                </button>
              </div>
            {{/each}}
          </div>
        </Card>
      {{/if}}
    </FlexColumn>
  </template>
}
