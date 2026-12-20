// react-native-mmkv imports react-native-nitro-modules at load time, and that
// module looks up a native TurboModule that doesn't exist under Jest. MMKV's own
// Jest path (createMockMMKV) never calls NitroModules, so an inert stub is enough.
jest.mock('react-native-nitro-modules', () => ({
    NitroModules: {
        createHybridObject: (name: string) => {
            throw new Error(`NitroModules.createHybridObject('${name}') called under Jest`);
        }
    }
}));
