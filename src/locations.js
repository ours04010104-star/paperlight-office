// Room builders use the same seat coordinates as the roster planner.
export const wingWidth = 13.8
export const booths = [
  { x: 14.5, z: 5.46 },
  { x: 20.85, z: 5.46 },
  { x: 14.5, z: 0.22 },
  { x: 20.85, z: 0.22 },
]
export const conferenceSeats = Array.from({ length: 20 }, (_, i) => ({
  x: 6.13 + Math.floor(i / 2) * 1.22,
  z: i % 2 ? -4.02 : -6.24,
  y: 0.72,
  angle: i % 2 ? Math.PI : 0,
}))

const breakSeats = []
// Fill opposite seats at each booth before using its center cushion.
for (const offset of [-1.38, 1.38, 0]) {
  for (const booth of booths) {
    for (const side of [-1, 1]) {
      breakSeats.push({
        x: booth.x + offset,
        y: 0.69,
        z: booth.z + side * 1.05,
        angle: side > 0 ? Math.PI : 0,
      })
    }
  }
}

export function assignLocations(agents) {
  const locations = new Map(),
    meetings = new Map()
  for (const agent of agents) {
    const id = agent.meetingId?.trim()
    if (!id) continue
    if (!meetings.has(id)) meetings.set(id, [])
    meetings.get(id).push(agent)
  }
  let nextMeetingSeat = 0,
    nextBreakSeat = 0
  for (const [id, group] of meetings) {
    if (group.length < 2) continue
    for (const agent of group) {
      const seat = conferenceSeats[nextMeetingSeat++]
      if (!seat) throw new Error('The conference room seats 20 agents.')
      locations.set(agent.id, { room: 'Conference room', seat, meeting: id })
    }
  }
  for (const agent of agents) {
    if (locations.has(agent.id)) continue
    if (agent.status === 'working') locations.set(agent.id, { room: 'Desk' })
    else {
      const seat = breakSeats[nextBreakSeat++]
      if (!seat) throw new Error('The break room seats 24 agents.')
      locations.set(agent.id, { room: 'Break room', seat })
    }
  }
  return locations
}
