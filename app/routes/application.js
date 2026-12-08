import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { THEMES } from '@creodahn/core-ui-tokens';

const THEME_STORAGE_KEY = 'dnd-treasure-theme';

export default class ApplicationRoute extends Route {
  @service currentUser;
  @service diceBag;
  @service router;
  @service session;
  @service theme;

  beforeModel(transition) {
    let savedTheme = 'pen-and-paper';
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (stored && THEMES.some((t) => t.id === stored)) {
        savedTheme = stored;
      }
    } catch {
      // Default to pen-and-paper
    }
    this.theme.configure({ theme: savedTheme });

    const retransitionTargets = ['application', 'index', 'main', 'main.index'];
    if (retransitionTargets.includes(transition.to?.name)) {
      this.router.transitionTo('main.home');
    }
  }

  async model() {
    await this.diceBag.ensureLoaded();
    if (this.session.isAuthenticated) {
      await this.currentUser.load();
    }
  }
}
