const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */

// On Windows, a terminal opened as "c:\..." (lowercase, common in VS Code)
// produces a mix of "c:\" and "C:\" paths, and Metro fails with
// "Failed to get the SHA-1 for ...". Normalise every path to an uppercase
// drive letter so they all match the watched project root.
const fixDrive = p =>
  typeof p === 'string' ? p.replace(/^[a-z]:/, d => d.toUpperCase()) : p;

const projectRoot = fixDrive(__dirname);
const defaultConfig = getDefaultConfig(projectRoot);
const defaultGetPolyfills = defaultConfig.serializer.getPolyfills;

const config = {
  projectRoot,
  serializer: {
    getPolyfills: options => defaultGetPolyfills(options).map(fixDrive),
  },
  resolver: {
    resolveRequest: (context, moduleName, platform) => {
      const result = context.resolveRequest(
        context,
        fixDrive(moduleName),
        platform,
      );
      if (result && result.filePath) {
        return { ...result, filePath: fixDrive(result.filePath) };
      }
      return result;
    },
  },
};

module.exports = mergeConfig(defaultConfig, config);
