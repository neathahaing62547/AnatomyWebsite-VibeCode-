/**
 * Fast client-side ranked search over a loaded Anatria-3D atlas manifest.
 * Searches English name, TA2 Latin term, organ_id, system, and path hierarchy.
 * Pure module with no DOM/Three.js dependency.
 */

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function createAnatomySearchIndex(manifest) {
  const entries = (manifest?.organs || []).map((organ) => {
    const nameEn = normalize(organ.name_en)
    const latin = normalize(organ.ta2_latin)
    const organId = normalize(organ.organ_id.replaceAll('_', ' '))
    const pathText = normalize((organ.path || []).join(' '))
    const layer = normalize(organ.layerKey)
    return {
      organ,
      nameEn,
      latin,
      organId,
      pathText,
      layer,
      combined: `${nameEn} ${latin} ${organId} ${pathText} ${layer}`,
    }
  })

  function scoreEntry(entry, q, tokens) {
    if (!entry.combined.includes(q)) {
      if (!tokens.every((tok) => entry.combined.includes(tok))) return 0
    }
    let score = 0
    if (entry.nameEn === q || entry.latin === q || entry.organId === q) score += 1000
    else if (entry.nameEn.startsWith(q) || entry.latin.startsWith(q)) score += 600
    else if (entry.nameEn.includes(q)) score += 360
    else if (entry.latin.includes(q)) score += 300
    else if (entry.organId.includes(q)) score += 240
    else if (entry.pathText.includes(q)) score += 140
    else score += 90

    for (const tok of tokens) {
      if (entry.nameEn.startsWith(tok)) score += 35
      else if (entry.nameEn.includes(tok)) score += 20
      else if (entry.latin.includes(tok)) score += 14
    }

    // Prefer shorter, more direct matches at equal tier
    score -= Math.min(entry.nameEn.length * 0.2, 20)
    return score
  }

  return {
    search(query, options = {}) {
      const { limit = 40, layerKey = '' } = options
      const q = normalize(query)
      if (!q) return []
      const tokens = q.split(' ').filter(Boolean)
      const ranked = []

      for (const entry of entries) {
        if (layerKey && entry.organ.layerKey !== layerKey && entry.organ.systemKey !== layerKey) continue
        const score = scoreEntry(entry, q, tokens)
        if (score > 0) ranked.push({ organ: entry.organ, score })
      }

      ranked.sort((a, b) => b.score - a.score || a.organ.name_en.localeCompare(b.organ.name_en))
      return ranked.slice(0, limit).map((item) => item.organ)
    },
  }
}
