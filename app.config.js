/**
 * Extends app.json.
 *
 * GitHub Pages serves a project site from /<repo>/ rather than the domain
 * root, so a static export has to bake that prefix into every asset URL it
 * emits. `baseUrl` does that, and it applies to production web exports only.
 *
 * It is read from the environment rather than hardcoded so the value stays a
 * property of wherever this happens to be hosted, not of the project: the dev
 * server, native builds and a root-domain deploy all leave it unset.
 */
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    baseUrl: process.env.BASE_URL || undefined,
  },
});
