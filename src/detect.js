'use strict';

const fs   = require('fs');
const path = require('path');

/**
 * Detect the project framework and suggest a deployment platform.
 */
function detectProject(cwd = process.cwd()) {
  const has = (file) => fs.existsSync(path.join(cwd, file));
  const read = (file) => {
    try { return JSON.parse(fs.readFileSync(path.join(cwd, file), 'utf8')); }
    catch { return null; }
  };

  const pkg = read('package.json');
  const deps = {
    ...(pkg?.dependencies || {}),
    ...(pkg?.devDependencies || {}),
  };

  const result = {
    framework: 'unknown',
    platform:  'vercel',
    buildCmd:  null,
    outputDir: null,
    nodeVersion: pkg?.engines?.node || '20',
  };

  // ── Framework detection ──────────────────────────────────────────────────

  if (deps['next'] || has('next.config.js') || has('next.config.mjs')) {
    result.framework = 'next.js';
    result.platform  = 'vercel';
    result.buildCmd  = 'next build';
  } else if (deps['@remix-run/node'] || has('remix.config.js')) {
    result.framework = 'remix';
    result.platform  = 'vercel';
    result.buildCmd  = 'remix build';
  } else if (deps['nuxt'] || has('nuxt.config.js') || has('nuxt.config.ts')) {
    result.framework = 'nuxt';
    result.platform  = 'vercel';
    result.buildCmd  = 'nuxt build';
  } else if (deps['gatsby']) {
    result.framework = 'gatsby';
    result.platform  = 'netlify';
    result.buildCmd  = 'gatsby build';
    result.outputDir = 'public';
  } else if (deps['@sveltejs/kit']) {
    result.framework = 'sveltekit';
    result.platform  = 'vercel';
    result.buildCmd  = 'vite build';
  } else if (deps['vite'] || has('vite.config.js') || has('vite.config.ts')) {
    result.framework = 'vite';
    result.platform  = 'netlify';
    result.buildCmd  = 'vite build';
    result.outputDir = 'dist';
  } else if (deps['react-scripts']) {
    result.framework = 'create-react-app';
    result.platform  = 'netlify';
    result.buildCmd  = 'react-scripts build';
    result.outputDir = 'build';
  } else if (deps['express'] || deps['fastify'] || deps['koa']) {
    result.framework = 'node-server';
    result.platform  = 'railway';
    result.buildCmd  = pkg?.scripts?.build || null;
  } else if (has('requirements.txt') || has('Pipfile') || has('pyproject.toml')) {
    result.framework = 'python';
    result.platform  = 'railway';
  } else if (has('Dockerfile') || has('docker-compose.yml')) {
    result.framework = 'docker';
    result.platform  = 'railway';
  } else if (has('go.mod')) {
    result.framework = 'go';
    result.platform  = 'railway';
  } else if (has('Cargo.toml')) {
    result.framework = 'rust';
    result.platform  = 'railway';
  } else if (pkg) {
    result.framework = 'node';
    result.platform  = 'railway';
    result.buildCmd  = pkg.scripts?.build || null;
  }

  // Check for existing platform config files
  if (has('vercel.json')) result.platform = 'vercel';
  else if (has('netlify.toml')) result.platform = 'netlify';
  else if (has('railway.toml') || has('railway.json')) result.platform = 'railway';

  return result;
}

const PLATFORM_INFO = {
  vercel: {
    name: 'Vercel',
    color: '#000000',
    checkCmd: ['vercel', '--version'],
    deployCmd: (prod) => ['vercel', ...(prod ? ['--prod'] : [])],
    installHint: 'npm install -g vercel',
  },
  railway: {
    name: 'Railway',
    color: '#6B46C1',
    checkCmd: ['railway', 'version'],
    deployCmd: () => ['railway', 'up'],
    installHint: 'npm install -g @railway/cli',
  },
  netlify: {
    name: 'Netlify',
    color: '#00AD9F',
    checkCmd: ['netlify', '--version'],
    deployCmd: (prod, dir) => ['netlify', 'deploy', ...(prod ? ['--prod'] : []), ...(dir ? ['--dir', dir] : [])],
    installHint: 'npm install -g netlify-cli',
  },
};

module.exports = { detectProject, PLATFORM_INFO };
