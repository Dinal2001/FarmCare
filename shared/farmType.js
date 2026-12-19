// What kind of farm this is. Broiler farms raise meat chickens in batches;
// layer farms keep laying hens and collect eggs.
export const FARM_TYPES = ['broiler', 'layer']

/**
 * Farms made before types existed have batches and are broilers. A farm with
 * no type and no batches has not chosen yet (null).
 */
export const resolveFarmType = (stored, batchCount) => (FARM_TYPES.includes(stored) ? stored : batchCount > 0 ? 'broiler' : null)
