import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assignLocations } from '../src/locations.js'

const sample = JSON.parse(
  readFileSync(new URL('../public/data/agents.json', import.meta.url)),
)

test('the original roster puts only the three working agents at desks', () => {
  const assignments = assignLocations(sample)
  const resting = [...assignments.values()].filter(
    (a) => a.room === 'Break room',
  )
  assert.equal(resting.length, 16)
  assert.equal(new Set(resting.map((a) => a.seat)).size, 16)
  for (const agent of sample.filter((a) => a.status === 'working'))
    assert.equal(assignments.get(agent.id).room, 'Desk')
})

test('a shared meeting takes priority and ending it restores status-based seating', () => {
  const pair = [
    { id: 'a', status: 'working', meetingId: ' Editorial ' },
    { id: 'b', status: 'idle', meetingId: 'Editorial' },
  ]
  const room = assignLocations(pair)
  const a = room.get('a'),
    b = room.get('b')
  assert.equal(a.room, 'Conference room')
  assert.equal(a.meeting, b.meeting)
  assert.equal(a.seat.x, b.seat.x)
  assert.notEqual(a.seat.angle, b.seat.angle)
  const ended = assignLocations([pair[0], { ...pair[1], meetingId: null }])
  assert.equal(ended.get('a').room, 'Desk')
  assert.equal(ended.get('b').room, 'Break room')
})

test('the entire team can meet or rest without sharing a seat', () => {
  for (const meetingId of ['All hands', null]) {
    const allocations = [
      ...assignLocations(
        sample.map((a) => ({ ...a, status: 'paused', meetingId })),
      ).values(),
    ]
    assert.equal(
      new Set(allocations.map((a) => a.seat.x + ',' + a.seat.z)).size,
      19,
    )
    assert.ok(
      allocations.every(
        (a) => a.room === (meetingId ? 'Conference room' : 'Break room'),
      ),
    )
  }
})
