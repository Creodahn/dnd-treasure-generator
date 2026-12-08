import Component from '@glimmer/component';
import { Card, FlexColumn } from '@creodahn/ember-core-ui';
import { numberToWord } from 'dnd-treasure-generator/helpers/number-to-word';

export default class CoinConversionsTemplate extends Component {
  get coins() {
    return this.args.model || [];
  }

  get matrixRows() {
    return this.coins.map((rowCoin) => ({
      name: rowCoin.name,
      cells: this.coins.map((colCoin) => {
        const ratio = rowCoin.value / colCoin.value;
        const formatted =
          ratio >= 1
            ? ratio.toLocaleString('en-US')
            : `1/${Math.round(1 / ratio).toLocaleString('en-US')}`;
        return {
          coin: colCoin.name,
          formatted,
        };
      }),
    }));
  }

  get proseConversions() {
    const out = [];
    for (const first of this.coins) {
      for (const second of this.coins) {
        const rate = second.value / first.value;
        if (rate > 1) {
          out.push({
            firstCoin: first.name,
            secondCoin: second.name,
            rate: Math.round(rate),
          });
        }
      }
    }
    return out;
  }

  <template>
    <FlexColumn @gap="16px">
      <Card
        @variant="panel"
        @title="Coin Conversion Matrix"
        @subtitle="Standard 5e exchange rates across Copper (CP), Silver (SP), Electrum (EP), Gold (GP), and Platinum (PP)."
        data-test-coin-conversions
      >
        <div class="ledger-table-wrap">
          <table class="ledger-table">
            <thead>
              <tr>
                <th>1 Coin</th>
                {{#each this.coins as |coin|}}
                  <th>{{coin.name}}</th>
                {{/each}}
              </tr>
            </thead>
            <tbody>
              {{#each this.matrixRows as |row|}}
                <tr>
                  <td><strong>1 {{row.name}}</strong></td>
                  {{#each row.cells as |cell|}}
                    <td class="mono">{{cell.formatted}}</td>
                  {{/each}}
                </tr>
              {{/each}}
            </tbody>
          </table>
        </div>
      </Card>

      <Card @variant="panel" @title="Plain-Text Equivalencies">
        <ul class="ledger-prose-list" data-test-coin-prose-list>
          {{#each this.proseConversions as |item|}}
            <li>
              One {{item.secondCoin}} is {{numberToWord item.rate}} {{item.firstCoin}}
            </li>
          {{/each}}
        </ul>
      </Card>
    </FlexColumn>
  </template>
}
