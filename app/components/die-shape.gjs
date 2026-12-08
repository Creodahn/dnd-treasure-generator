import Component from '@glimmer/component';
import { modifier } from 'ember-modifier';

const STANDARD_SHAPES = new Set([2, 3, 4, 6, 8, 10, 12, 20, 100]);

export default class DieShape extends Component {
  get numericSides() {
    const raw = this.args.sides;
    if (typeof raw === 'number') return raw;
    const parsed = Number.parseInt(String(raw ?? '').replace(/^d/i, ''), 10);
    return Number.isNaN(parsed) ? 6 : parsed;
  }

  get shapeKey() {
    return STANDARD_SHAPES.has(this.numericSides)
      ? String(this.numericSides)
      : 'custom';
  }

  get hasResult() {
    return this.args.result !== undefined && this.args.result !== null;
  }

  get displayText() {
    return this.hasResult ? String(this.args.result) : `d${this.numericSides}`;
  }

  get colorAttr() {
    if (
      this.args.colorIndex === undefined ||
      this.args.colorIndex === null ||
      this.args.colorIndex === ''
    ) {
      return undefined;
    }
    const idx = Number.parseInt(this.args.colorIndex, 10);
    return Number.isNaN(idx) ? undefined : String(((idx % 10) + 10) % 10);
  }

  applySize = modifier((element, [size]) => {
    if (size) {
      element.style.setProperty('--die-size', size);
    } else {
      element.style.removeProperty('--die-size');
    }
  });

  <template>
    <span
      class="die-shape {{if this.hasResult 'is-result'}}"
      data-sides={{this.shapeKey}}
      data-color={{this.colorAttr}}
      {{this.applySize @size}}
      ...attributes
    >
      <span class="die-shape-inner">
        <span class="die-shape-text">{{this.displayText}}</span>
      </span>
    </span>
  </template>
}
