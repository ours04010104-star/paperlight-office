# Paperlight · The bullpen

Paperlight is a small, explorable office for a 19-agent AI team. The evening-lit cutaway has eight department pods, a raised executive office, a 24-seat cafe break room and a glass conference room with 20 chairs. The scene and interface use original office branding. All bot identities, roles and tasks come from a local JSON roster.

## Run locally

Use Node.js 22.12 or newer and npm. Open a terminal in the directory containing `package.json`.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite in a WebGL 2 browser with hardware acceleration enabled. The initial npm install downloads dependencies. The running office serves its modules, model textures and roster locally and uses system fonts. The production app makes no third-party requests and uses no analytics, cookies or browser storage.

## Production build

```sh
npm run build
npm run preview
```

Serve the resulting `dist/` directory over HTTP. It includes all JavaScript, CSS, GLBs and roster data. Relative asset paths support deployment in a subdirectory. Opening `index.html` through a file URL prevents browser module and model loading.

For Cloudflare Pages Direct Upload, upload the built `dist/` folder. For a Git-connected Pages project, use `npm run build` as the build command and `dist` as the output directory. [Cloudflare Direct Upload guide](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## Explore the office

- Drag to orbit and use the scroll wheel, pinch gesture or zoom buttons to move closer. Reset camera returns to the whole floor. Expand enlarges the floor view, and Escape restores its size.
- Floating badges show each agent's status. Working badges are green, paused badges are gray, and idle badges are amber. Lit monitors swivel toward the camera as you orbit.
- Hover over a person or desk to see the agent’s name and status. Select it to open their profile. Select **Find agent** to move the camera to their current location. Use **Go to room** to jump to the break room, conference room or whole floor.
- Use **Directory** to search by name or role and filter by department or status. The directory and **Working now** cards also provide keyboard access to each profile.
- Turn on **Coffee run** to send a resting teammate (or an available desk worker) along the front promenade, across the full inner aisle and up to the executive steps with a terracotta mug. **Follow runner** tracks them as they walk. You can still orbit and zoom. Turning Coffee run off returns them to their seat. The roster’s operational status stays intact.
- The intro and automatic camera transitions respect the browser’s reduced-motion preference. The coffee walk starts only when switched on.

## Change the roster

Edit `public/data/agents.json` and reload the page. Each entry requires a unique ID and the five other fields shown below.

```json
{
  "id": "jarvis",
  "name": "Jarvis",
  "role": "CEO, AI Orchestrator",
  "department": "Executive",
  "status": "working",
  "currentTask": "Coordinating the afternoon handoff across departments."
}
```

| Status | In the office |
| --- | --- |
| `working` | The agent types at a lit monitor displaying the current task. |
| `idle` | The agent leans back in a break-room booth. |
| `paused` | The agent sits in the break room. Their assigned desk has a dark monitor and a Paused placard. |

The sample starts Jarvis, Editor in Chief and Freight News Scout as working. The remaining 16 agents are paused. Reloading reads the current roster. To update an existing static deployment, replace `data/agents.json` in the deployed files or rebuild from source. The roster is a snapshot and contains no connections to live agent processes.

## Seat agents in a meeting

Give two or more roster entries the same optional `meetingId` string, for example `"meetingId": "Evening editorial review"` on Editor in Chief and Freight News Scout. Reload the office. The participants sit together at the conference table with dark monitors and Meeting signs at their empty desks. Their profiles show the meeting name and teammates. Badges continue to show each participant's roster status.

A shared meeting takes priority over desk or break-room seating. Omit or clear the field when the meeting ends. A lone entry with a meeting ID uses its ordinary location until a second participant joins. Meeting participants stay seated during coffee runs. The room assignment tests run with `npm test`.

## Customize the scene

| File | Responsibility |
| --- | --- |
| `src/main.js` | Roster validation, counts, directory, profile drawer and view controls |
| `src/office.js` | Renderer, lighting, orbit limits, camera transitions, picking and frame loop |
| `src/room.js` | Architecture, conference room, windows, furniture accents and planting |
| `src/team.js` | Department floor zones, workstation layout, status poses and monitor displays |
| `src/coffeeRun.js` | Aisle route, walk cycle and carried mug |
| `src/statusBadge.js` | Camera-facing badges shared by status |
| `src/locations.js` | Shared booth and conference seat coordinates and room assignment by meeting or status |
| `src/breakRoom.js` | Cafe booths, tiled floor, refrigerator and espresso counter |
| `src/models.js` | GLB manifest, shared loading, grounded placement, material overrides and skeleton cloning |
| `src/geometry.js` | Shared primitives, procedural textures, signs and static mesh batching |

Department names in the roster match the zone definitions in `src/team.js`. Within a zone, roster order determines the seats. To grow a pod, adjust its origin, number of columns and spacing so the aisles remain clear. Add a zone before introducing a new department.

Place replacement GLBs in `public/models/` and update the manifest in `src/models.js`. The loader normalizes the source bounding box and preserves embedded textures. Station placements specify target dimensions and rotation. Map the monitor’s display material in the loader when replacing its mesh. Custom avatars need compatible sit and walk clips, or equivalent clip and joint mappings in `src/team.js`. The typing pose uses shoulder joints and the carried mug attaches to the left arm. Record the source and license of new assets in `CREDITS.md`.

## Rendering

Vite loads the office scene after the roster interface. The production build emits separate Three.js core, WebGL renderer and add-on chunks.

The floor uses ACES filmic tone mapping, PCF soft shadows, baked-in procedural wood grain and translucent contact shadows. Static meshes sharing materials are batched. Model assets load once and instances reuse geometry. The renderer caps pixel density and refreshes its shadow map when the coffee walker moves. The scene skips drawing while the tab or floor view is hidden. Frame rate depends on viewport size, browser and GPU.

[Read the model credits](CREDITS.md)

