/**
 * A shallow copy of `obj` without `keys`. Components use it to drop the props
 * they handle themselves (an id moved to the inner control, react-markdown's
 * `node`) before spreading the rest onto an element. It replaces
 * `const { id: _id, ...rest } = props`, whose throwaway names lint as unused
 * variables in apps that copy the components.
 */
export function omit<T extends object, K extends keyof T>(obj: T, keys: readonly K[]): Omit<T, K> {
  const out: Partial<T> = { ...obj };
  for (const key of keys) delete out[key];
  return out as Omit<T, K>;
}
