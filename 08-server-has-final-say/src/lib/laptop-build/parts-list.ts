export const togglePartId = (parts: string[], partId: string): string[] =>
  parts.includes(partId) ? parts.filter((id) => id !== partId) : [...parts, partId]

export const hasSameParts = (a: string[], b: string[]): boolean => {
  const partsInB = new Set(b)

  return new Set(a).size === partsInB.size && a.every((id) => partsInB.has(id))
}
