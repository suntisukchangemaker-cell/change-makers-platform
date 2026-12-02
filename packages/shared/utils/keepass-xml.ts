export interface KeePassEntry {
  title: string
  username: string
  password: string
  url: string
}

export interface KeePassGroup {
  name: string
  entries: KeePassEntry[]
  groups: KeePassGroup[]
}

export interface KeePassPreview {
  groups: KeePassGroup[]
}

function getTagContent(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'gi')
  const out: string[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(xml))) out.push(m[1])
  return out
}

function getDirectChildGroups(xml: string): string[] {
  const out: string[] = []
  const openTag = '<Group'
  const closeTag = '</Group>'
  let i = 0
  while (i < xml.length) {
    const start = xml.indexOf(openTag, i)
    if (start === -1) break
    let depth = 0
    let j = start
    let found = false
    while (j < xml.length) {
      const nextOpen = xml.indexOf(openTag, j + 1)
      const nextClose = xml.indexOf(closeTag, j + 1)
      if (nextClose === -1) break
      if (nextOpen !== -1 && nextOpen < nextClose) {
        depth++
        j = nextOpen
      } else {
        if (depth === 0) {
          const end = nextClose + closeTag.length
          // skip self-wrapper
          if (start === 0 && end >= xml.length - 1) {
            i = xml.indexOf('>', start) + 1
          } else {
            out.push(xml.slice(start, end))
            i = end
          }
          found = true
          break
        }
        depth--
        j = nextClose
      }
    }
    if (!found) { i = start + 1 }
  }
  return out
}

function getDirectChildEntries(xml: string): string[] {
  // Only entries directly inside this group, not inside child groups.
  // Remove child group blocks first.
  let stripped = xml
  const childGroups = getDirectChildGroups(xml)
  for (const g of childGroups) stripped = stripped.replace(g, '')
  return getTagContent(stripped, 'Entry')
}

function parseEntry(entryXml: string): KeePassEntry {
  const strings = getTagContent(entryXml, 'String')
  const kv: Record<string, string> = {}
  for (const s of strings) {
    const k = getTagContent(s, 'Key')[0] || ''
    const v = getTagContent(s, 'Value')[0] || ''
    kv[k] = v
  }
  return {
    title: kv['Title'] || '',
    username: kv['UserName'] || '',
    password: kv['Password'] || '',
    url: kv['URL'] || '',
  }
}

function parseGroup(groupXml: string): KeePassGroup {
  const inner = groupXml.replace(/^<Group[^>]*>/, '').replace(/<\/Group>$/, '')
  const beforeChildren = inner.split(/<(Group|Entry)[ >]/)[0]
  const name = getTagContent(beforeChildren, 'Name')[0] || ''
  const entries = getDirectChildEntries(groupXml).map(parseEntry)
  const groups = getDirectChildGroups(groupXml).map(parseGroup)
  return { name, entries, groups }
}

export function parseKeePassXml(xml: string): KeePassPreview {
  const rootGroups = getTagContent(xml, 'Root')
  if (rootGroups.length === 0) return { groups: [] }
  // Root contains one top-level group (usually "Root")
  const top = getDirectChildGroups(rootGroups[0])
  const groups: KeePassGroup[] = []
  for (const g of top) {
    const parsed = parseGroup(g)
    // Skip the KeePass root wrapper group name "Root" / recycle bin; keep its children as top-level preview
    if (parsed.name === 'Root' || parsed.name === 'Recycle Bin') {
      groups.push(...parsed.groups.filter(c => c.name !== 'Recycle Bin'))
      // also keep entries directly under Root if any
      if (parsed.entries.length > 0) groups.push({ name: parsed.name, entries: parsed.entries, groups: [] })
    } else {
      groups.push(parsed)
    }
  }
  return { groups }
}

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function entryToXml(entry: KeePassEntry): string {
  const kv = (k: string, v: string) => `<String><Key>${escXml(k)}</Key><Value>${escXml(v)}</Value></String>`
  return `<Entry>${kv('Title', entry.title)}${kv('UserName', entry.username)}${kv('Password', entry.password)}${kv('URL', entry.url)}</Entry>`
}

function groupToXml(group: KeePassGroup): string {
  const entries = group.entries.map(entryToXml).join('')
  const children = group.groups.map(groupToXml).join('')
  return `<Group><Name>${escXml(group.name)}</Name>${entries}${children}</Group>`
}

export function exportKeePassXml(groups: KeePassGroup[]): string {
  const inner = groups.map(groupToXml).join('')
  return `<?xml version="1.0" encoding="utf-8"?><KeePassFile><Root><Group><Name>Root</Name>${inner}</Group></Root></KeePassFile>`
}
