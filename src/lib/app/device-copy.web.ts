import type { forDevice as appForDevice, forDeviceDeep as appForDeviceDeep } from "./device-copy";

// Website build: the copy stays as written ("in your browser"). See
// device-copy.ts and turbopack.resolveExtensions in next.config.ts.
export const forDevice: typeof appForDevice = (text) => text;
export const forDeviceDeep: typeof appForDeviceDeep = (value) => value;
