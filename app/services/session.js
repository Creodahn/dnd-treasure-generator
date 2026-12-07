import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { waitFor } from '@ember/test-waiters';

const STORAGE_KEY = 'dnd-treasure-session';

export default class SessionService extends Service {
  @service router;

  @tracked isAuthenticated = false;
  @tracked data = {};

  constructor() {
    super(...arguments);
    this._restore();
  }

  _restore() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.access_token && parsed?.login) {
        this.data = parsed;
        this.isAuthenticated = true;
      }
    } catch {
      // Ignore storage errors
    }
  }

  _persist() {
    try {
      if (this.isAuthenticated) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }

  @waitFor
  async authenticate(username, password) {
    const res = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        payload.error || 'Could not validate provided username and password'
      );
    }

    this.data = {
      access_token: payload.access_token,
      login: payload.email || username,
      profileId: payload.profileId,
    };
    this.isAuthenticated = true;
    this._persist();
    return this.data;
  }

  @waitFor
  async invalidate() {
    try {
      await fetch('/logout', { method: 'POST' });
    } catch {
      // Ignore logout network error
    }
    this.data = {};
    this.isAuthenticated = false;
    this._persist();
  }

  requireAuthentication(transition, routeName = 'login') {
    if (!this.isAuthenticated) {
      transition?.abort();
      this.router.transitionTo(routeName);
      return false;
    }
    return true;
  }

  prohibitAuthentication(routeName = 'main.home') {
    if (this.isAuthenticated) {
      this.router.transitionTo(routeName);
      return false;
    }
    return true;
  }
}
