import { describe, it, expect } from 'vitest'
import { parseKeePassXml, exportKeePassXml } from '../../../../packages/shared/utils/keepass-xml'

const sampleXml = `<?xml version="1.0" encoding="utf-8"?>
<KeePassFile>
  <Root>
    <Group>
      <Name>Root</Name>
      <Group>
        <Name>Team</Name>
        <Entry>
          <String><Key>Title</Key><Value>GitHub</Value></String>
          <String><Key>UserName</Key><Value>admin</Value></String>
          <String><Key>Password</Key><Value>secret</Value></String>
          <String><Key>URL</Key><Value>https://github.com</Value></String>
        </Entry>
      </Group>
    </Group>
  </Root>
</KeePassFile>`

describe('KeePass XML import preview (W3-6)', () => {
  it('parses groups and entries for preview mapping', () => {
    const result = parseKeePassXml(sampleXml)
    expect(result.groups).toHaveLength(1)
    expect(result.groups[0].name).toBe('Team')
    expect(result.groups[0].entries).toHaveLength(1)
    expect(result.groups[0].entries[0]).toMatchObject({
      title: 'GitHub',
      username: 'admin',
      password: 'secret',
      url: 'https://github.com',
    })
  })
})

describe('KeePass XML export (W3-7)', () => {
  it('serializes folders/items to KeePass XML format', () => {
    const xml = exportKeePassXml([
      {
        name: 'Team',
        entries: [{ title: 'GitHub', username: 'admin', password: 'secret', url: 'https://github.com' }],
        groups: [],
      },
    ])
    expect(xml).toContain('<KeePassFile>')
    expect(xml).toContain('<Name>Team</Name>')
    expect(xml).toContain('<Key>Title</Key><Value>GitHub</Value>')
    expect(xml).toContain('<Key>UserName</Key><Value>admin</Value>')
    expect(xml).toContain('<Key>Password</Key><Value>secret</Value>')
    expect(xml).toContain('<Key>URL</Key><Value>https://github.com</Value>')
  })
})
