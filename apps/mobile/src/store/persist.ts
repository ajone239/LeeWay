import { createMMKV } from 'react-native-mmkv';
import { createJSONStorage } from 'zustand/middleware';

export type Middleware = [['zustand/persist', unknown]];

const createPersistAdapter = () => {
    let storage;
    try {
        storage = createMMKV({ id: 'leeway-persist-store' });
    } catch (e) {
        console.error(`Failed to create the mmkv store due to: ${e}`);
        throw e;
    }

    return {
        getItem: (name: string) => storage.getString(name) ?? null,
        setItem: (name: string, value: string) => storage.set(name, value),
        removeItem: (name: string) => {
            storage.remove(name);
        }
    };
};

export const sharedPersist = createPersistAdapter();
export const sharedStorage = createJSONStorage(() => sharedPersist);
