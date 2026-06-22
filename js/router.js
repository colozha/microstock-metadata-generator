/**
 * router.js — Hash-based router.
 * Parses the location hash, matches against a route table, extracts params,
 * and invokes the matched page's mount(container, params) function.
 */
import { mount as mountHome } from './pages/HomePage.js';
import { mount as mountSettings } from './pages/SettingPage.js';
import { mount as mountBuilder } from './pages/MetadataBuilderPage.js';
import { mount as mountLibrary } from './pages/LibraryPage.js';

const routes = [
  { pattern: /^#\/home\/?$/, mount: mountHome },
  { pattern: /^#\/settings\/?$/, mount: mountSettings },
  { pattern: /^#\/builder\/([^/?#]+)\/?$/, mount: mountBuilder },
  { pattern: /^#\/builder\/?$/, mount: mountBuilder },
  { pattern: /^#\/library\/?$/, mount: mountLibrary },
  { pattern: /^#?\/?$/, redirect: '#/home' }
];

const container = () => document.getElementById('root');

const parseRoute = () => {
  const hash = window.location.hash || '';
  for (const route of routes) {
    const match = hash.match(route.pattern);
    if (!match) {
      continue;
    }

    if (route.redirect) {
      window.location.replace(route.redirect);
      return;
    }

    return { route, params: match.slice(1) };
  }

  window.location.replace('#/home');
};

const renderRoute = () => {
  const parsed = parseRoute();
  if (!parsed) {
    return;
  }

  const { route, params } = parsed;
  const target = container();
  target.innerHTML = '';
  route.mount(target, params);
};

export const startRouter = () => {
  window.addEventListener('hashchange', renderRoute);

  if (!window.location.hash) {
    window.location.replace('#/home');
  } else {
    renderRoute();
  }
};
