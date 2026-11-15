import { useEffect, useRef, useState } from 'react'
import { Application, Graphics } from 'pixi.js'
import type { ColorSource } from 'pixi.js'
import type { Territory as GameTerritory } from '@territoria/shared'
import './App.css'

// Mock territory until the board renders server state (MVP_PLAN.md M3)
type Territory = GameTerritory & {
  q: number
  r: number
}

const GRID_COLS = 10
const GRID_ROWS = 8
const HEX_RADIUS = 28

const PLAYER_COLORS: Record<string, ColorSource> = {
  p1: 0x59c173,
  p2: 0xff7f50,
  p3: 0x6a8dff,
  neutral: 0x7a7f8a,
}

function buildTerritories(): Territory[] {
  const owners = ['p1', 'p2', 'p3', 'neutral']
  const territories: Territory[] = []
  let index = 0

  for (let r = 0; r < GRID_ROWS; r += 1) {
    for (let q = 0; q < GRID_COLS; q += 1) {
      territories.push({
        id: `T-${index + 1}`,
        q,
        r,
        ownerId: owners[(q + r) % owners.length],
        troops: ((q * 3 + r * 5) % 9) + 1,
      })
      index += 1
    }
  }

  return territories
}

function hexCenter(q: number, r: number) {
  const x = HEX_RADIUS * Math.sqrt(3) * (q + 0.5 * (r % 2))
  const y = HEX_RADIUS * 1.5 * r
  return { x, y }
}

function drawHex(graphics: Graphics, x: number, y: number, radius: number) {
  const points: number[] = []
  for (let i = 0; i < 6; i += 1) {
    const angle = (Math.PI / 180) * (60 * i - 30)
    points.push(x + radius * Math.cos(angle), y + radius * Math.sin(angle))
  }
  graphics.poly(points)
  graphics.closePath()
}

function App() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const [selectedTerritory, setSelectedTerritory] = useState<Territory | null>(null)
  const [territoryCount] = useState(GRID_COLS * GRID_ROWS)

  useEffect(() => {
    const container = mapContainerRef.current
    if (!container) return

    const app = new Application()
    const territories = buildTerritories()
    let destroyed = false
    let initialized = false

    const setup = async () => {
      const width = Math.max(980, container.clientWidth || 980)
      const height = 620

      await app.init({
        width,
        height,
        background: '#1f2430',
        antialias: true,
      })
      initialized = true

      if (destroyed) {
        app.destroy()
        return
      }

      container.appendChild(app.canvas)

      const offsetX = 70
      const offsetY = 50

      territories.forEach((territory) => {
        const { x, y } = hexCenter(territory.q, territory.r)
        const shape = new Graphics()

        shape
          .setStrokeStyle({ width: 2, color: 0x222733, alpha: 1 })
          .beginFill(PLAYER_COLORS[territory.ownerId ?? 'neutral'] ?? PLAYER_COLORS.neutral, 0.92)
        drawHex(shape, x + offsetX, y + offsetY, HEX_RADIUS)
        shape.endFill()

        shape.eventMode = 'static'
        shape.cursor = 'pointer'
        shape.on('pointertap', () => {
          setSelectedTerritory(territory)
        })

        app.stage.addChild(shape)

        const label = new Graphics()
          .circle(x + offsetX, y + offsetY, 8)
          .fill(0x0f1117)
          .stroke({ width: 1, color: 0x9ca3af, alpha: 0.9 })
        label.eventMode = 'none'
        app.stage.addChild(label)
      })
    }

    void setup()

    return () => {
      destroyed = true
      if (!initialized) {
        return
      }

      if (container.contains(app.canvas)) {
        container.removeChild(app.canvas)
      }

      app.destroy()
    }
  }, [])

  return (
    <main className="layout">
      <header className="topBar">
        <h1>Territoria Hex Map (PixiJS)</h1>
        <p>{territoryCount} territories generated</p>
      </header>

      <section className="content">
        <div className="mapCard">
          <div ref={mapContainerRef} className="mapCanvasContainer" />
        </div>

        <aside className="sidePanel">
          <h2>Selected Territory</h2>
          {selectedTerritory ? (
            <dl>
              <div>
                <dt>ID</dt>
                <dd>{selectedTerritory.id}</dd>
              </div>
              <div>
                <dt>Owner</dt>
                <dd>{selectedTerritory.ownerId ?? 'none'}</dd>
              </div>
              <div>
                <dt>Troops</dt>
                <dd>{selectedTerritory.troops}</dd>
              </div>
              <div>
                <dt>Grid</dt>
                <dd>
                  q={selectedTerritory.q}, r={selectedTerritory.r}
                </dd>
              </div>
            </dl>
          ) : (
            <p>Click a hex to inspect a territory.</p>
          )}
        </aside>
      </section>
    </main>
  )
}

export default App
