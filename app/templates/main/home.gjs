import { LinkTo } from '@ember/routing';
import {
  Card,
  FlexColumn,
  HeroBanner,
  SectionHeader,
} from '@creodahn/ember-core-ui';

<template>
  <FlexColumn @gap="24px" data-test-home-page>
    <HeroBanner
      @title="D&D 5e Treasure Ledger"
      @description="Simulate polyhedral dice rolls and roll directly against Dungeon Master's Guide treasure tables for individual encounters, full hoards, and coin conversions."
    >
      <:topline>
        <span>✒️ DUNGEON MASTER'S FIELD TOOLKIT</span>
      </:topline>
    </HeroBanner>

    <SectionHeader
      @icon="🧭"
      @title="Quick Launch"
      @subtitle="Choose a generator or ledger table to begin."
    />

    <div class="feature-grid">
      <LinkTo @route="main.treasure.individual" class="feature-card-link" data-test-home-link="individual">
        <Card
          @variant="panel"
          @interactive={{true}}
          @icon="🪙"
          @title="Individual Treasure"
          @subtitle="Roll pocket coinage for a single creature by Challenge Rating (CR 0–30)."
        />
      </LinkTo>

      <LinkTo @route="main.treasure.hoard" class="feature-card-link" data-test-home-link="hoard">
        <Card
          @variant="panel"
          @interactive={{true}}
          @icon="👑"
          @title="Treasure Hoard"
          @subtitle="Generate bulk coins, gemstones, art objects, and DMG magic item tables A–I."
        />
      </LinkTo>

      <LinkTo @route="main.dice-roll" class="feature-card-link" data-test-home-link="dice">
        <Card
          @variant="panel"
          @interactive={{true}}
          @icon="🎲"
          @title="Polyhedral Dice Tray"
          @subtitle="Assemble custom dice pools (d2–d100), inspect individual rolls, and view totals."
        />
      </LinkTo>

      <LinkTo @route="main.dungeon" class="feature-card-link" data-test-home-link="dungeon">
        <Card
          @variant="panel"
          @interactive={{true}}
          @icon="🗺️"
          @title="Random Dungeon Generator"
          @subtitle="Generate canvas dungeon layouts with themed chamber cards, doors, traps, and room keys."
        />
      </LinkTo>

      <LinkTo @route="main.reference.coin-conversions" class="feature-card-link" data-test-home-link="reference">
        <Card
          @variant="panel"
          @interactive={{true}}
          @icon="📜"
          @title="Coin Conversion Reference"
          @subtitle="Quick-lookup exchange matrix across CP, SP, EP, GP, and PP."
        />
      </LinkTo>
    </div>
  </FlexColumn>
</template>
