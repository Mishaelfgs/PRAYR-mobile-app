const workletsResolver = require('react-native-worklets/jest/resolver.js');

/**
 * Reanimated 4.7.1's native initialiser calls setCSSEventHandler, which its Jest
 * module does not support. Use its non-native initialiser in tests. Retry
 * without this file when upgrading Reanimated.
 */
module.exports = (request, options) => {
  if (request === './initializers' && /[\\/]react-native-reanimated[\\/]/.test(options.basedir)) {
    const extensions = options.extensions?.filter((ext) => !ext.includes('native'));
    return options.defaultResolver(request, { ...options, extensions });
  }
  return workletsResolver(request, options);
};
