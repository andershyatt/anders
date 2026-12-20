/** Let node:test load the app's extensionless TypeScript imports. */
export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context)
  } catch (error) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !specifier.endsWith('.ts') &&
      !specifier.endsWith('.tsx') &&
      !specifier.endsWith('.js') &&
      !specifier.endsWith('.mjs') &&
      !specifier.endsWith('.json')
    ) {
      try {
        return await nextResolve(`${specifier}.ts`, context)
      } catch {
        try {
          return await nextResolve(`${specifier}.tsx`, context)
        } catch {
          throw error
        }
      }
    }
    throw error
  }
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('.json')) {
    return nextLoad(url, { ...context, importAttributes: { type: 'json' } })
  }
  return nextLoad(url, context)
}
