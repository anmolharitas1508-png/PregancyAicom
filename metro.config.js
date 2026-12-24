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
const defaultGetModulesRunBeforeMainModule =
  defaultConfig.serializer.getModulesRunBeforeMainModule;

const config = {
  projectRoot,
  serializer: {
    getPolyfills: options => defaultGetPolyfills(options).map(fixDrive),
    // React Native's setup module (which defines `window` and registers
    // HMRClient) must run before the app. Metro matches it by exact path, so
    // it needs the same drive-letter fix or it is silently skipped.
    getModulesRunBeforeMainModule: entryFilePath =>
      defaultGetModulesRunBeforeMainModule(entryFilePath).map(fixDrive),
  },
  resolver: {
    // Native build output (several GB) makes Metro's file watcher time out
    // with "Failed to start watch mode". JS never lives there, so skip it.
    blockList: [
      /[\\/]android[\\/](app[\\/])?build[\\/].*/,
      /[\\/]android[\\/]\.gradle[\\/].*/,
      /[\\/]android[\\/]\.cxx[\\/].*/,
      /[\\/]android[\\/]app[\\/]\.cxx[\\/].*/,
      /[\\/]ios[\\/](build|Pods)[\\/].*/,
    ],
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
