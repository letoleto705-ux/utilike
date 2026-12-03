'use strict';

async function runStartup({safeMode, reconcile, listen}) {
  if (!safeMode) await reconcile();
  return listen();
}

module.exports = {runStartup};
