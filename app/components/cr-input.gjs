import Component from '@glimmer/component';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { tracked } from '@glimmer/tracking';
import {
  Button,
  Card,
  Chip,
  FlexColumn,
  TextInput,
} from '@creodahn/ember-core-ui';

const CR_TIERS = [
  { label: 'CR 0–4', value: '2' },
  { label: 'CR 5–10', value: '7' },
  { label: 'CR 11–16', value: '13' },
  { label: 'CR 17+', value: '18' },
];

export default class CrInput extends Component {
  @tracked cr = '';
  @tracked error = null;

  tiers = CR_TIERS;

  handleInput = (event) => {
    this.cr = event.target.value;
    this.error = null;
  };

  pickPreset = (value) => {
    this.cr = value;
    this.error = null;
    this.args.selectCR?.(value);
  };

  handleSubmit = (event) => {
    event.preventDefault();
    const cleaned = String(this.cr || '').replace(/[^0-9]/g, '');
    if (!cleaned) {
      this.error = 'Enter a Challenge Rating (0–30)';
      return;
    }
    this.error = null;
    this.args.selectCR?.(cleaned);
  };

  <template>
    <Card
      @variant="panel"
      @title={{if @title @title "Challenge Rating"}}
      @subtitle="Enter a monster CR or select a tier preset to roll on the DMG tables."
      ...attributes
    >
      <form novalidate {{on "submit" this.handleSubmit}}>
        <FlexColumn @gap="12px">
          <TextInput
            @label="Challenge Rating"
            @required={{true}}
            @error={{this.error}}
            @hint="Accepts 0–30 (e.g. 4, 9, 17)"
            @onInput={{this.handleInput}}
            type="number"
            min="0"
            max="30"
            placeholder="e.g. 5"
            value={{this.cr}}
            data-test-cr-field
          />

          <div class="cr-presets" role="group" aria-label="CR tier presets">
            {{#each this.tiers as |tier|}}
              <Chip
                @variant="subtle"
                data-test-cr-preset={{tier.value}}
                {{on "click" (fn this.pickPreset tier.value)}}
              >
                {{tier.label}}
              </Chip>
            {{/each}}
          </div>

          <Button
            @type="submit"
            @variant="primary"
            data-test-cr-trigger
          >
            🎲 Roll Dice
          </Button>
        </FlexColumn>
      </form>
    </Card>
  </template>
}
