import { createServer, Model, belongsTo, hasMany, Response } from 'miragejs';
import { seedDatabase } from './seeds';

function serializeCalc(calc) {
  return {
    id: calc.id,
    diceCount: calc.diceCount ?? 1,
    multiplier: calc.multiplier ?? 1,
    coinType: calc.coin?.name ?? null,
    dieType: calc.die?.name ?? null,
    itemTable: calc.itemTable ?? null,
    itemType: calc.itemType ?? null,
    itemValue: calc.itemValue ?? null,
  };
}

function serializeRuleSet(rs) {
  return {
    id: rs.id,
    minCr: rs.minCr,
    maxCr: rs.maxCr ?? null,
    treasureType: rs.treasureType,
    diceCalculations: rs.diceCalculations.models.map(serializeCalc),
    treasureRules: rs.treasureRules.models.map((rule) => ({
      id: rule.id,
      min: rule.min,
      max: rule.max,
      diceCalculations: rule.diceCalculations.models.map(serializeCalc),
    })),
  };
}

function serializeRollEvent(event) {
  const rolls = event.dieRolls.models
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((roll) => ({
      id: roll.id,
      order: roll.order ?? 0,
      result: roll.result,
      die: roll.die
        ? { id: roll.die.id, name: roll.die.name, floor: roll.die.floor, ceil: roll.die.ceil }
        : { id: null, name: 'd?', floor: 1, ceil: 6 },
    }));

  return {
    id: event.id,
    createdAt: event.createdAt,
    route: event.route ?? 'main.dice-roll',
    profileId: event.profileId ?? null,
    dieRolls: rolls,
  };
}

function serializeProfile(profile) {
  const events = profile.diceRollEvents.models
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(serializeRollEvent);

  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    diceRollEvents: events,
  };
}

export function makeServer({ environment = 'development', seed = true } = {}) {
  const server = createServer({
    environment,

    models: {
      artObject: Model,
      coin: Model,
      die: Model,
      gemstone: Model,
      race: Model,
      magicItem: Model.extend({
        die: belongsTo('die'),
        parent: belongsTo('magicItem', { inverse: 'children' }),
        children: hasMany('magicItem', { inverse: 'parent' }),
      }),
      treasureRuleSet: Model.extend({
        diceCalculations: hasMany('diceCalculation'),
        treasureRules: hasMany('treasureRule'),
      }),
      treasureRule: Model.extend({
        treasureRuleSet: belongsTo('treasureRuleSet'),
        diceCalculations: hasMany('diceCalculation'),
      }),
      diceCalculation: Model.extend({
        coin: belongsTo('coin'),
        die: belongsTo('die'),
        treasureRule: belongsTo('treasureRule'),
        treasureRuleSet: belongsTo('treasureRuleSet'),
      }),
      user: Model.extend({
        profile: belongsTo('profile'),
      }),
      profile: Model.extend({
        user: belongsTo('user'),
        diceRollEvents: hasMany('diceRollEvent'),
      }),
      diceRollEvent: Model.extend({
        profile: belongsTo('profile'),
        treasureRuleSet: belongsTo('treasureRuleSet'),
        dieRolls: hasMany('dieRoll'),
      }),
      dieRoll: Model.extend({
        diceRollEvent: belongsTo('diceRollEvent'),
        die: belongsTo('die'),
      }),
    },

    seeds(srv) {
      seedDatabase(srv);
    },

    routes() {
      this.timing = environment === 'test' ? 0 : 120;

      // Auth endpoints
      this.post('/login', (schema, request) => {
        const body = JSON.parse(request.requestBody || '{}');
        const email = String(body.username || body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        const user = schema.all('user').models.find(
          (u) => String(u.email || '').toLowerCase() === email
        );

        if (!user || user.password !== password) {
          return new Response(
            401,
            { 'Content-Type': 'application/json' },
            { error: 'Could not validate provided username and password' }
          );
        }

        return {
          access_token: `mirage-token-${user.id}`,
          email: user.email,
          profileId: user.profileId,
        };
      });

      this.post('/logout', () => ({ ok: true }));

      // JSON API endpoints
      this.namespace = '/api';

      this.get('/coins', (schema) => ({
        data: schema.all('coin').models.map((c) => ({
          id: c.id,
          name: c.name,
          value: c.value,
        })),
      }));

      this.get('/dice', (schema) => ({
        data: schema.all('die').models.map((d) => ({
          id: d.id,
          name: d.name,
          floor: d.floor,
          ceil: d.ceil,
          showToUser: d.showToUser !== false,
        })),
      }));

      this.get('/art-objects', (schema) => ({
        data: schema.all('artObject').models.map((a) => ({
          id: a.id,
          name: a.name,
          value: a.value,
        })),
      }));

      this.get('/gemstones', (schema) => ({
        data: schema.all('gemstone').models.map((g) => ({
          id: g.id,
          name: g.name,
          description: g.description,
          value: g.value,
        })),
      }));

      this.get('/races', (schema) => ({
        data: schema.all('race').models.map((r) => ({
          id: r.id,
          name: r.name,
          strength: r.strength ?? 0,
          dexterity: r.dexterity ?? 0,
          constitution: r.constitution ?? 0,
          intelligence: r.intelligence ?? 0,
          wisdom: r.wisdom ?? 0,
          charisma: r.charisma ?? 0,
          speed: r.speed ?? 30,
          size: r.size ?? 'Medium',
          shortDescription: r.shortDescription ?? '',
          raceNameDescription: r.raceNameDescription ?? '',
          names: r.names ?? [],
          traits: r.traits ?? [],
          sourceBook: r.sourceBook ?? 'SRD 5.1',
        })),
      }));

      this.get('/magic-items', (schema) => ({
        data: schema.all('magicItem').models.map((m) => ({
          id: m.id,
          name: m.name,
          min: m.min,
          max: m.max,
          table: m.table,
          dieType: m.die?.name ?? m.dieType ?? null,
          children: m.children.models.map((c) => ({
            id: c.id,
            name: c.name,
            min: c.min,
            max: c.max,
          })),
        })),
      }));

      this.get('/treasure-rule-sets', (schema, request) => {
        const treasureType = request.queryParams['filter[treasure_type]'];
        let records = schema.all('treasureRuleSet').models;
        if (treasureType) {
          records = records.filter((rs) => rs.treasureType === treasureType);
        }
        return { data: records.map(serializeRuleSet) };
      });

      this.get('/profiles', (schema, request) => {
        const email = request.queryParams['filter[email]'];
        let records = schema.all('profile').models;
        if (email) {
          const target = String(email).trim().toLowerCase();
          records = records.filter(
            (p) => String(p.email || '').toLowerCase() === target
          );
        }
        return { data: records.map(serializeProfile) };
      });

      this.post('/users', (schema, request) => {
        const body = JSON.parse(request.requestBody || '{}');
        const email = String(body.email || '').trim().toLowerCase();
        const existing = schema.all('user').models.find(
          (u) => String(u.email || '').toLowerCase() === email
        );
        if (existing) {
          return new Response(
            409,
            { 'Content-Type': 'application/json' },
            { error: 'An account with this email already exists' }
          );
        }
        const profile = schema.create('profile', {
          name: body.name || 'Adventurer',
          email,
        });
        const user = schema.create('user', {
          email,
          password: body.password,
          profile,
        });
        return {
          data: {
            id: user.id,
            email: user.email,
            profile: serializeProfile(profile),
          },
        };
      });

      this.get('/dice-roll-events', (schema) => ({
        data: schema.all('diceRollEvent').models.map(serializeRollEvent),
      }));

      this.get('/dice-roll-events/:id', (schema, request) => {
        const event = schema.find('diceRollEvent', request.params.id);
        if (!event) {
          return new Response(404, {}, { error: 'Roll event not found' });
        }
        return { data: serializeRollEvent(event) };
      });

      this.post('/dice-roll-events', (schema, request) => {
        const body = JSON.parse(request.requestBody || '{}');
        const profile = body.profileId ? schema.find('profile', body.profileId) : null;
        const event = schema.create('diceRollEvent', {
          createdAt: new Date().toISOString(),
          route: body.route ?? 'main.dice-roll',
          profile,
        });

        const incomingRolls = Array.isArray(body.rolls) ? body.rolls : [];
        incomingRolls.forEach((r, idx) => {
          const die = r.dieId
            ? schema.find('die', r.dieId)
            : schema.all('die').models.find((d) => d.name === r.dieName);
          schema.create('dieRoll', {
            order: r.order ?? idx,
            result: r.result,
            die,
            diceRollEvent: event,
          });
        });

        return { data: serializeRollEvent(event) };
      });

      // Reset namespace so Vite HMR / Testem / static assets pass through cleanly
      this.namespace = '';
      this.passthrough((request) => {
        return (
          !request.url.startsWith('/api') &&
          request.url !== '/login' &&
          request.url !== '/logout'
        );
      });
    },
  });

  if (environment === 'test' && seed) {
    seedDatabase(server);
  }

  return server;
}
