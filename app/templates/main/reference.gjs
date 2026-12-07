import { LinkTo } from '@ember/routing';
import { Card, FlexColumn, SectionHeader } from '@creodahn/ember-core-ui';

<template>
  <FlexColumn @gap="20px" data-test-reference-page>
    <SectionHeader
      @icon="📜"
      @title="Reference Ledger"
      @subtitle="Quick-lookup Dungeons & Dragons 5e reference tables."
    />

    <div class="sidebar-nav-grid">
      <Card @variant="panel" @title="Tables">
        <nav aria-label="Reference tables">
          <ul class="side-nav-list">
            <li>
              <LinkTo
                @route="main.reference.coin-conversions"
                data-test-ref-link="coin-conversions"
              >
                🪙 Coin Conversion Rates
              </LinkTo>
            </li>
          </ul>
        </nav>
      </Card>

      <div>
        {{outlet}}
      </div>
    </div>
  </FlexColumn>
</template>
