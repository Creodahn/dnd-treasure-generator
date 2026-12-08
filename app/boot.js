import Application from './app';
import environment from './config/environment';
import { makeServer } from './mirage/server';

if (environment.environment !== 'test') {
  makeServer({ environment: environment.environment });
}

Application.create(environment.APP);
