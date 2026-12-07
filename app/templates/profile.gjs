import { LinkTo } from '@ember/routing';
import { Card, FlexColumn, SectionHeader } from '@creodahn/ember-core-ui';

<template>
  <FlexColumn @gap="20px" data-test-profile-page>
    <SectionHeader
      @icon="🧙"
      @title="Adventurer Profile"
      @subtitle="Account details and recorded dice roll ledger."
    />

    <div class="sidebar-nav-grid">
      <Card @variant="panel" @title="Sections">
        <nav aria-label="Profile sections">
          <ul class="side-nav-list">
            <li>
              <LinkTo @route="profile.index" data-test-profile-nav="info">
                📋 Info
              </LinkTo>
            </li>
            <li>
              <LinkTo @route="profile.roll-history" data-test-profile-nav="roll-history">
                🎲 Roll History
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
