/* eslint-env mocha */

const assert = require('assert')
const path = require('path')

const root = path.join(__dirname, '../../../data/pc')
const read = (version, name) => require(path.join(root, version, name + '.json'))

describe('Minecraft Java 26.4 and 26.4.1 data integrity', () => {
  it('registers both releases and keeps their protocol and data versions distinct', () => {
    const dataPaths = require('../../../data/dataPaths.json').pc
    const versions = require('../../../data/pc/common/versions.json')
    const protocolVersions = require('../../../data/pc/common/protocolVersions.json')

    assert.strictEqual(dataPaths['26.4'].version, 'pc/26.4')
    assert.strictEqual(dataPaths['26.4'].protocol, 'pc/26.4')
    assert.strictEqual(dataPaths['26.4'].proto, 'pc/26.4')
    assert.strictEqual(dataPaths['26.4.1'].version, 'pc/26.4.1')
    assert.strictEqual(dataPaths['26.4.1'].protocol, 'pc/26.4.1')
    assert.strictEqual(dataPaths['26.4.1'].proto, 'pc/latest')
    for (const family of ['attributes', 'biomes', 'blocks', 'blockCollisionShapes', 'entities', 'items', 'recipes', 'registries', 'vanillaRecipes']) {
      assert.strictEqual(dataPaths['26.4'][family], 'pc/26.4', `26.4 ${family}`)
      assert.strictEqual(dataPaths['26.4.1'][family], 'pc/26.4', `26.4.1 ${family}`)
    }
    assert.deepStrictEqual(read('26.4', 'version'), {
      version: 778,
      minecraftVersion: '26.4',
      majorVersion: '26.4',
      releaseType: 'release'
    })
    assert.deepStrictEqual(read('26.4.1', 'version'), {
      version: 779,
      minecraftVersion: '26.4.1',
      majorVersion: '26.4',
      releaseType: 'release'
    })
    assert.ok(versions.indexOf('26.4') >= 0)
    assert.strictEqual(versions.indexOf('26.4.1'), versions.indexOf('26.4') + 1)
    for (const [minecraftVersion, version, dataVersion] of [['26.4', 778, 5136], ['26.4.1', 779, 5141]]) {
      assert.ok(protocolVersions.some(entry => entry.minecraftVersion === minecraftVersion && entry.version === version && entry.dataVersion === dataVersion))
    }
  })

  it('contains the full generated registry data and internally consistent IDs', () => {
    assert.strictEqual(read('26.4', 'blocks').length, 1311)
    assert.strictEqual(read('26.4', 'items').length, 1686)
    assert.strictEqual(read('26.4', 'entities').length, 163)
    assert.strictEqual(read('26.4', 'biomes').length, 68)
    assert.strictEqual(read('26.4', 'sounds').length, 2049)
    assert.strictEqual(read('26.4', 'particles').length, 128)

    for (const family of ['blocks', 'items', 'entities']) {
      const entries = read('26.4', family)
      assert.strictEqual(new Set(entries.map(({ id }) => id)).size, entries.length, `${family} IDs`)
      assert.strictEqual(new Set(entries.map(({ name }) => name)).size, entries.length, `${family} names`)
    }
  })

  it('uses the corrected entity-look order and 26.4 interaction and team schemas', () => {
    for (const version of ['26.4', '26.4.1']) {
      const protocol = read(version, 'protocol')
      assert.deepStrictEqual(
        protocol.play.toClient.types.packet_entity_look[1].map(({ name }) => name),
        ['entityId', 'onGround', 'yaw', 'pitch']
      )
      assert.deepStrictEqual(
        protocol.play.toClient.types.packet_teams[1][2].type[1].fields.add[1].map(({ name }) => name),
        ['name', 'prefix', 'suffix', 'nameTagVisibility', 'collisionRule', 'formatting', 'flags']
      )
      assert.deepStrictEqual(
        protocol.play.toServer.types.packet_use_entity[1].map(({ name }) => name),
        ['target', 'hand', 'location', 'sneaking']
      )
    }

    const setGameRule = read('26.4.1', 'protocol').play.toServer.types.packet_set_game_rule[1]
    const entries = setGameRule.find(({ name }) => name === 'entries').type
    assert.deepStrictEqual(entries, ['array', {
      countType: 'varint',
      type: ['container', [
        { name: 'ruleId', type: 'varint' },
        { name: 'value', type: 'string' }
      ]]
    }])
  })

  it('keeps 26.2 and 26.3 fork-specific mappings and protocol features', () => {
    const paths = require('../../../data/dataPaths.json').pc
    const features = require('../../../data/pc/common/features.json')
    for (const version of ['26.2', '26.3']) {
      assert.strictEqual(paths[version].protocol, `pc/${version}`)
      assert.strictEqual(paths[version].version, `pc/${version}`)
    }
    assert.ok(features.find(({ name }) => name === 'teamPacketUsesOptionalColor').versions.includes('26.3'))
    assert.ok(features.find(({ name }) => name === 'useEntityUsesSecondaryAction').versions.includes('26.3'))
    for (const name of ['animateWithoutSwings', 'clientTickEndPacket', 'playerActionHasChangeDestroyDirection', 'useEntityHasLocation']) {
      assert.ok(features.some(feature => feature.name === name), `missing ${name}`)
    }
  })
})
