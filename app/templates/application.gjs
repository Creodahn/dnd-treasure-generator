import Component from '@glimmer/component';
import { on } from '@ember/modifier';
import { LinkTo } from '@ember/routing';
import { service } from '@ember/service';
import { THEMES } from '@creodahn/core-ui-tokens';
import {
  AppShell,
  Button,
  Navbar,
  ToastRegion,
} from '@creodahn/ember-core-ui';
import DiceCup from 'dnd-treasure-generator/components/dice-cup';

const THEME_STORAGE_KEY = 'dnd-treasure-theme';

export default class ApplicationTemplate extends Component {
  @service currentUser;
  @service diceBag;
  @service router;
  @service session;
  @service theme;

  get currentThemeMeta() {
    return (
      THEMES.find((t) => t.id === this.theme.theme) ??
      THEMES.find((t) => t.id === 'pen-and-paper') ??
      THEMES[0]
    );
  }

  get diceCupCount() {
    return this.diceBag.cupDice.length;
  }

  cycleTheme = () => {
    const idx = THEMES.findIndex((t) => t.id === this.theme.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    this.theme.configure({ theme: next.id });
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next.id);
    } catch {
      // Ignore storage errors
    }
  };

  logOut = async (event) => {
    event.preventDefault();
    await this.session.invalidate();
    this.currentUser.clear();
    this.router.transitionTo('main.home');
  };

  <template>
    <AppShell @wide={{true}} data-test-app-shell>
      <:header>
        <Navbar @label="Primary Navigation" data-test-app-nav>
          <:brand>
            <LinkTo
              @route="main.home"
              class="brand-mark"
              data-test-app-nav-branding
            >
              <span aria-hidden="true">🐉</span>
              <span>D&amp;D Treasure Ledger</span>
            </LinkTo>
          </:brand>

          <:nav>
            <LinkTo
              @route="main.treasure.individual"
              class="nav-link"
              data-test-app-nav-link="treasure"
            >
              💰 Generate Treasure
            </LinkTo>
            <LinkTo
              @route="main.dungeon"
              class="nav-link"
              data-test-app-nav-link="dungeon"
            >
              🗺️ Dungeon Map
            </LinkTo>
            <LinkTo
              @route="main.npc-generator"
              class="nav-link"
              data-test-app-nav-link="npc-generator"
            >
              🎭 Make an NPC
            </LinkTo>
            <LinkTo
              @route="main.reference.coin-conversions"
              class="nav-link"
              data-test-app-nav-link="reference"
            >
              📜 Reference
            </LinkTo>
            {{#if this.session.isAuthenticated}}
              <LinkTo
                @route="profile.index"
                class="nav-link"
                data-test-app-nav-link="profile"
              >
                🧙 Profile
              </LinkTo>
            {{/if}}
          </:nav>

          <:actions>
            <Button
              @variant={{if this.diceBag.isCupOpen "primary" "secondary"}}
              @size="sm"
              aria-expanded={{if this.diceBag.isCupOpen "true" "false"}}
              aria-haspopup="dialog"
              data-test-dice-cup-toggle
              {{on "click" this.diceBag.toggleCup}}
            >
              🎲 Dice Cup{{#if this.diceCupCount}} ({{this.diceCupCount}}){{/if}}
            </Button>

            <Button
              @variant="secondary"
              @size="sm"
              data-test-theme-cycle
              {{on "click" this.cycleTheme}}
            >
              {{this.currentThemeMeta.icon}} {{this.currentThemeMeta.shortLabel}}
            </Button>

            {{#if this.session.isAuthenticated}}
              <Button
                @variant="ghost"
                @size="sm"
                data-test-app-nav-link="logout"
                {{on "click" this.logOut}}
              >
                Log out
              </Button>
            {{else}}
              <LinkTo
                @route="login"
                class="nav-link"
                data-test-app-nav-link="login"
              >
                Log in
              </LinkTo>
              <LinkTo
                @route="signup"
                class="nav-link"
                data-test-app-nav-link="signup"
              >
                Sign up
              </LinkTo>
            {{/if}}
          </:actions>
        </Navbar>
      </:header>

      <:main>
        {{outlet}}
      </:main>
    </AppShell>

    <DiceCup />
    <ToastRegion />
  </template>
}
