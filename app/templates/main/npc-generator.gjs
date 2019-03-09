import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { tracked } from '@glimmer/tracking';
import {
  Badge,
  Card,
  EmptyState,
  FlexColumn,
  FlexRow,
  SectionHeader,
  Select,
  StatBox,
} from '@creodahn/ember-core-ui';
import { textFormat } from 'dnd-treasure-generator/helpers/text-format';

const ABILITY_FIELDS = [
  { key: 'strength', label: 'STR' },
  { key: 'dexterity', label: 'DEX' },
  { key: 'constitution', label: 'CON' },
  { key: 'intelligence', label: 'INT' },
  { key: 'wisdom', label: 'WIS' },
  { key: 'charisma', label: 'CHA' },
];

export default class MainNpcGeneratorTemplate extends Component {
  @tracked selectedRaceId = '';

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

  get abilityBonuses() {
    const race = this.selectedRace;
    if (!race) return [];
    return ABILITY_FIELDS.filter((field) => Number(race[field.key]) > 0).map(
      (field) => ({
        label: field.label,
        bonus: `+${race[field.key]}`,
      })
    );
  }

  handleRaceChange = (event) => {
    this.selectedRaceId = event.target.value;
  };

  isSelectedRace = (raceId) => {
    return String(this.selectedRaceId) === String(raceId);
  };

  <template>
    <FlexColumn @gap="20px" data-test-npc-generator-page>
      <SectionHeader
        @icon="🎭"
        @title="NPC Generator"
        @subtitle="Select a race to inspect ability bonuses, traits, and naming traditions as the foundation for a new NPC."
      />

      <div class="split-grid">
        <Card
          @variant="panel"
          @icon="🧬"
          @title="Ancestry & Traits"
          @subtitle="Choose a race to begin crafting an NPC."
        >
          <Select
            @label="Race"
            id="race-select"
            data-test-race-select
            {{on "change" this.handleRaceChange}}
            as |s|
          >
            <s.Option value="" selected={{this.isSelectedRace ""}}>
              Select a Race
            </s.Option>
            {{#each this.races as |race|}}
              <s.Option
                value={{race.id}}
                selected={{this.isSelectedRace race.id}}
              >
                {{textFormat race.name "capitalize"}}
              </s.Option>
            {{/each}}
          </Select>
        </Card>

        {{#if this.selectedRace}}
          <Card
            @variant="panel"
            @icon="📜"
            @title={{textFormat this.selectedRace.name "capitalize"}}
            @subtitle={{this.selectedRace.shortDescription}}
            data-test-race-details
          >
            <FlexColumn @gap="16px">
              <FlexRow @gap="12px" @wrap={{true}}>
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
              </FlexRow>

              {{#if this.abilityBonuses.length}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">Ability Score Increases</span>
                  <FlexRow @gap="8px" @wrap={{true}} data-test-race-bonuses>
                    {{#each this.abilityBonuses as |item|}}
                      <Badge @variant="accent">
                        {{item.label}} {{item.bonus}}
                      </Badge>
                    {{/each}}
                  </FlexRow>
                </FlexColumn>
              {{/if}}

              {{#if this.selectedRace.traits.length}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">Racial Traits</span>
                  <FlexRow @gap="8px" @wrap={{true}} data-test-race-traits>
                    {{#each this.selectedRace.traits as |trait|}}
                      <Badge @variant="neutral">{{trait}}</Badge>
                    {{/each}}
                  </FlexRow>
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

              {{#if this.selectedRace.names.length}}
                <FlexColumn @gap="6px">
                  <span class="room-meta-label">Sample Names</span>
                  <FlexRow @gap="6px" @wrap={{true}} data-test-race-names>
                    {{#each this.selectedRace.names as |sampleName|}}
                      <Badge @variant="neutral">{{sampleName}}</Badge>
                    {{/each}}
                  </FlexRow>
                </FlexColumn>
              {{/if}}
            </FlexColumn>
          </Card>
        {{else}}
          <Card @variant="panel">
            <EmptyState
              @icon="🎭"
              @title="No Race Selected"
              @description="Pick a race from the dropdown to inspect its traits, speed, ability bonuses, and sample names."
              data-test-race-empty
            />
          </Card>
        {{/if}}
      </div>
    </FlexColumn>
  </template>
}
