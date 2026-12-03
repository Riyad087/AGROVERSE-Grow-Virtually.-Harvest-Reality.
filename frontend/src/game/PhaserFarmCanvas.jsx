import { useEffect, useRef } from 'react'
import Phaser from 'phaser'

const CROP_STYLES = {
  tomato: { leaf: 0x15803d, leafLight: 0x22c55e, fruit: 0xef4444, blossom: 0xfef08a, style: 'vine' },
  potato: { leaf: 0x16a34a, leafLight: 0x4ade80, fruit: 0xd69e2e, blossom: 0xf8fafc, style: 'mound' },
  cucumber: { leaf: 0x15803d, leafLight: 0x22c55e, fruit: 0x16a34a, blossom: 0xfacc15, style: 'creeper' },
  eggplant: { leaf: 0x166534, leafLight: 0x22c55e, fruit: 0x7e22ce, blossom: 0xe9d5ff, style: 'bush' },
  chili: { leaf: 0x15803d, leafLight: 0x4ade80, fruit: 0xdc2626, blossom: 0xffffff, style: 'chili' },
  spinach: { leaf: 0x15803d, leafLight: 0x22c55e, fruit: 0x4ade80, blossom: 0x86efac, style: 'leafy' },
  cauliflower: { leaf: 0x22c55e, leafLight: 0x86efac, fruit: 0xf8fafc, blossom: 0xf8fafc, style: 'head' },
  cabbage: { leaf: 0x16a34a, leafLight: 0x86efac, fruit: 0x4ade80, blossom: 0xbbf7d0, style: 'head' },
  carrot: { leaf: 0x16a34a, leafLight: 0x4ade80, fruit: 0xf97316, blossom: 0xfef3c7, style: 'root' },
  radish: { leaf: 0x16a34a, leafLight: 0x4ade80, fruit: 0xf43f5e, blossom: 0xf8fafc, style: 'root' },
  pumpkin: { leaf: 0x15803d, leafLight: 0x22c55e, fruit: 0xea580c, blossom: 0xfacc15, style: 'pumpkin' },
  rice: { leaf: 0x65a30d, leafLight: 0xa3e635, fruit: 0xeab308, blossom: 0xfef08a, style: 'grain' },
}

const ATMOSPHERES = {
  morning: {
    skyTop: 0xbae6fd,
    skyMid: 0xdcfce7,
    grassTop: 0x7bc96f,
    grassBot: 0x4d9e4f,
    hillFar: 0x3b8a47,
    hillNear: 0x52a655,
    sunColor: 0xfde047,
    sunGlow: 0xfef08a,
    sunY: 74,
    tintOverlay: 0xfef9c3,
    tintAlpha: 0.06,
    rain: false,
  },
  daylight: {
    skyTop: 0x7dd3fc,
    skyMid: 0xcbeed6,
    grassTop: 0x6dc265,
    grassBot: 0x3f8f47,
    hillFar: 0x2f7a3e,
    hillNear: 0x489a4e,
    sunColor: 0xfacc15,
    sunGlow: 0xfef08a,
    sunY: 54,
    tintOverlay: 0xffffff,
    tintAlpha: 0.0,
    rain: false,
  },
  golden: {
    skyTop: 0xfdba74,
    skyMid: 0xfde68a,
    grassTop: 0x77b255,
    grassBot: 0x3f7a38,
    hillFar: 0x3c6e3b,
    hillNear: 0x4f8740,
    sunColor: 0xf97316,
    sunGlow: 0xfdba74,
    sunY: 96,
    tintOverlay: 0xfb923c,
    tintAlpha: 0.14,
    rain: false,
  },
  monsoon: {
    skyTop: 0x64748b,
    skyMid: 0x94a3b8,
    grassTop: 0x4d8f56,
    grassBot: 0x2d6639,
    hillFar: 0x265934,
    hillNear: 0x357343,
    sunColor: 0xcbd5e1,
    sunGlow: 0x94a3b8,
    sunY: 66,
    tintOverlay: 0x0f172a,
    tintAlpha: 0.16,
    rain: true,
  },
}

// Upgraded Phaser.js 2.5D Isometric Virtual Farm synchronized strictly to verified real-world crop stages
export default function PhaserFarmCanvas({
  plots = [],
  selectedCycleId,
  onSelectCycle,
  effectTrigger,
  atmosphere = 'daylight',
  zoomLevel = 1,
}) {
  const hostRef = useRef(null)
  const gameRef = useRef(null)
  const sceneRef = useRef(null)
  const onSelectRef = useRef(onSelectCycle)
  onSelectRef.current = onSelectCycle

  useEffect(() => {
    if (!hostRef.current) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    class AgroFarmScene extends Phaser.Scene {
      constructor() {
        super('AgroFarmScene')
        this.plotsData = plots
        this.selectedId = selectedCycleId
        this.atmosphereKey = atmosphere
        this.currentZoom = zoomLevel
        this.envGroup = null
        this.plotGroup = null
        this.fxGroup = null
        this.rainGroup = null
        this.tooltipContainer = null
        this.farmerNpc = null
        this.windmillBlades = null
        this.waterShimmer = []
        this.rainDrops = []
        this.butterflies = []
      }

      create() {
        sceneRef.current = this
        this.envGroup = this.add.group()
        this.plotGroup = this.add.group()
        this.fxGroup = this.add.group()
        this.rainGroup = this.add.group()

        this.buildEnvironment(this.atmosphereKey)
        this.createFarmerNpc()
        this.renderPlots(this.plotsData, this.selectedId)
        this.createTooltip()
        this.applyZoom(this.currentZoom)
      }

      update(_, delta) {
        const dt = Math.min(delta, 50) / 1000
        if (!prefersReducedMotion) {
          if (this.windmillBlades) {
            this.windmillBlades.rotation += dt * 1.45
          }
          // Gentle flowing irrigation canal shimmer
          this.waterShimmer.forEach((s) => {
            s.x += dt * s.speed
            if (s.x > this.scale.width + 60) s.x = -60
          })
          // Monsoon rain streaks
          if (this.rainDrops.length) {
            const W = this.scale.width
            const H = this.scale.height
            this.rainDrops.forEach((r) => {
              r.x -= dt * 110
              r.y += dt * 430
              if (r.y > H + 20 || r.x < -20) {
                r.x = Phaser.Math.Between(-20, W + 120)
                r.y = Phaser.Math.Between(-80, -10)
              }
            })
          }
          // Butterflies hovering near blooming plots
          this.butterflies.forEach((b) => {
            b.phase += dt * b.speed
            b.obj.x = b.cx + Math.cos(b.phase) * b.rx
            b.obj.y = b.cy + Math.sin(b.phase * 1.7) * b.ry
            b.obj.scaleX = 0.65 + Math.abs(Math.sin(b.phase * 7)) * 0.45
          })
        }
      }

      applyZoom(z) {
        this.currentZoom = z
        if (!this.cameras?.main) return
        this.tweens.add({
          targets: this.cameras.main,
          zoom: Phaser.Math.Clamp(z, 0.85, 1.35),
          duration: 280,
          ease: 'Sine.easeOut',
        })
      }

      buildEnvironment(atmoKey) {
        this.atmosphereKey = atmoKey
        this.envGroup.clear(true, true)
        this.rainGroup.clear(true, true)
        this.waterShimmer = []
        this.rainDrops = []
        this.windmillBlades = null

        const W = this.scale.width
        const H = this.scale.height
        const cfg = ATMOSPHERES[atmoKey] || ATMOSPHERES.daylight

        // 1. Sky & Lush Bangladesh Delta Meadow
        const bg = this.add.graphics()
        bg.fillGradientStyle(cfg.skyTop, cfg.skyTop, cfg.skyMid, cfg.skyMid, 1)
        bg.fillRect(0, 0, W, 148)
        bg.fillGradientStyle(cfg.grassTop, cfg.grassTop, cfg.grassBot, cfg.grassBot, 1)
        bg.fillRect(0, 136, W, H - 136)
        this.envGroup.add(bg)

        // Subtle sunlit meadow contours
        const meadow = this.add.graphics()
        meadow.fillStyle(cfg.hillFar, 0.48)
        meadow.fillEllipse(W * 0.18, 138, 440, 96)
        meadow.fillEllipse(W * 0.78, 142, 520, 110)
        meadow.fillStyle(cfg.hillNear, 0.52)
        meadow.fillEllipse(W * 0.5, 152, 680, 92)
        // Dirt farm footpath weaving past the barn
        meadow.fillStyle(0xd6b88d, 0.52)
        meadow.fillEllipse(142, 186, 170, 44)
        meadow.fillEllipse(W * 0.5, 168, 520, 26)
        this.envGroup.add(meadow)

        // 2. Radiant Sun + Halo
        const sunGlow = this.add.circle(W - 92, cfg.sunY, 44, cfg.sunGlow, cfg.rain ? 0.14 : 0.34)
        const sun = this.add.circle(W - 92, cfg.sunY, 24, cfg.sunColor, cfg.rain ? 0.55 : 0.96)
        this.envGroup.add(sunGlow)
        this.envGroup.add(sun)
        if (!prefersReducedMotion) {
          this.tweens.add({
            targets: sunGlow,
            scale: { from: 0.92, to: 1.15 },
            alpha: { from: 0.22, to: 0.42 },
            duration: 2600,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        }

        // 3. Layered Floating Clouds
        const cloudColor = cfg.rain ? 0x475569 : 0xffffff
        const cloudAlpha = cfg.rain ? 0.72 : 0.78
        for (let i = 0; i < 4; i++) {
          const cx = 130 + i * 210
          const cy = 36 + (i % 2) * 24
          const c = this.add.container(cx, cy)
          const cg = this.add.graphics()
          cg.fillStyle(cloudColor, cloudAlpha)
          cg.fillEllipse(0, 0, 76, 26)
          cg.fillEllipse(-22, 4, 44, 18)
          cg.fillEllipse(24, 5, 48, 20)
          c.add(cg)
          this.envGroup.add(c)
          if (!prefersReducedMotion) {
            this.tweens.add({
              targets: c,
              x: cx + 65,
              duration: 11000 + i * 2400,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            })
          }
        }

        // 4. Distant Bangladesh Palm Trees & Foliage Silhouettes
        const palms = [
          { x: 240, y: 126, s: 0.9 },
          { x: 274, y: 132, s: 0.72 },
          { x: W - 210, y: 130, s: 0.95 },
          { x: W - 172, y: 136, s: 0.76 },
          { x: W - 52, y: 144, s: 0.85 },
        ]
        palms.forEach((p) => {
          const pg = this.add.graphics()
          pg.lineStyle(4 * p.s, 0x5c3a21, 0.92)
          pg.lineBetween(p.x, p.y, p.x + 5 * p.s, p.y - 34 * p.s)
          pg.fillStyle(0x15803d, 0.95)
          const topX = p.x + 5 * p.s
          const topY = p.y - 34 * p.s
          pg.fillEllipse(topX - 13 * p.s, topY + 2, 24 * p.s, 8 * p.s)
          pg.fillEllipse(topX + 13 * p.s, topY + 2, 24 * p.s, 8 * p.s)
          pg.fillEllipse(topX - 8 * p.s, topY - 7 * p.s, 20 * p.s, 7 * p.s)
          pg.fillEllipse(topX + 9 * p.s, topY - 7 * p.s, 20 * p.s, 7 * p.s)
          this.envGroup.add(pg)
        })

        // 5. Detailed AgroVerse Barn & Solar Water Tower (Top Left)
        const barn = this.add.graphics()
        // Shadow
        barn.fillStyle(0x14532d, 0.35)
        barn.fillEllipse(94, 134, 118, 28)
        // Barn body
        barn.fillStyle(0x991b1b, 1)
        barn.fillRoundedRect(46, 76, 86, 54, 4)
        // Side wall darker
        barn.fillStyle(0x7f1d1d, 1)
        barn.fillRect(114, 76, 18, 54)
        // Corrugated roof
        barn.fillStyle(0x78350f, 1)
        barn.fillTriangle(36, 80, 89, 44, 142, 80)
        barn.lineStyle(2, 0xfef3c7, 0.85)
        barn.strokeTriangle(36, 80, 89, 44, 142, 80)
        // Wooden barn door with X cross
        barn.fillStyle(0xfef3c7, 1)
        barn.fillRect(72, 96, 30, 34)
        barn.lineStyle(2, 0x92400e, 1)
        barn.strokeRect(72, 96, 30, 34)
        barn.lineBetween(72, 96, 102, 130)
        barn.lineBetween(102, 96, 72, 130)
        // Loft window
        barn.fillStyle(0xfde047, 0.9)
        barn.fillRect(81, 66, 12, 12)
        // Wooden fence posts along upper field edge
        barn.lineStyle(2, 0x92400e, 0.85)
        for (let fx = 152; fx <= 220; fx += 18) {
          barn.lineBetween(fx, 118, fx, 132)
        }
        barn.lineBetween(150, 123, 224, 123)
        barn.lineBetween(150, 129, 224, 129)
        this.envGroup.add(barn)

        // 6. Spinning Irrigation Windmill (Top Right)
        const millX = W - 126
        const millY = 128
        const tower = this.add.graphics()
        tower.lineStyle(3, 0x475569, 0.95)
        tower.lineBetween(millX - 11, millY, millX - 3, millY - 52)
        tower.lineBetween(millX + 11, millY, millX + 3, millY - 52)
        tower.lineStyle(1.5, 0x64748b, 0.9)
        tower.lineBetween(millX - 8, millY - 14, millX + 8, millY - 14)
        tower.lineBetween(millX - 6, millY - 30, millX + 6, millY - 30)
        this.envGroup.add(tower)

        const blades = this.add.container(millX, millY - 52)
        const bgBlades = this.add.graphics()
        bgBlades.fillStyle(0xf8fafc, 0.95)
        for (let b = 0; b < 4; b++) {
          const ang = (b * Math.PI) / 2
          const tx = Math.cos(ang) * 24
          const ty = Math.sin(ang) * 24
          bgBlades.lineStyle(3.5, 0xf8fafc, 0.95)
          bgBlades.lineBetween(0, 0, tx, ty)
        }
        bgBlades.fillStyle(0xfacc15, 1)
        bgBlades.fillCircle(0, 0, 4.5)
        blades.add(bgBlades)
        this.envGroup.add(blades)
        this.windmillBlades = blades

        // 7. Shimmering Irrigation Canal & Wooden Footbridge (Bottom)
        const canal = this.add.graphics()
        // Bank shadow
        canal.fillStyle(0x365314, 0.55)
        canal.fillPoints(
          [
            { x: 0, y: H - 64 },
            { x: W, y: H - 102 },
            { x: W, y: H - 34 },
            { x: 0, y: H - 2 },
          ],
          true
        )
        // Water body
        canal.fillStyle(cfg.rain ? 0x0284c7 : 0x38bdf8, 0.78)
        canal.fillPoints(
          [
            { x: 0, y: H - 56 },
            { x: W, y: H - 94 },
            { x: W, y: H - 44 },
            { x: 0, y: H - 12 },
          ],
          true
        )
        this.envGroup.add(canal)

        // Flowing water highlight streaks
        for (let i = 0; i < 8; i++) {
          const sx = Phaser.Math.Between(0, W)
          const ratio = sx / W
          const sy = H - 35 - ratio * 34 + Phaser.Math.Between(-8, 8)
          const line = this.add.rectangle(sx, sy, Phaser.Math.Between(28, 54), 2.5, 0xe0f2fe, 0.65)
          line.angle = -2.6
          line.speed = Phaser.Math.Between(18, 34)
          this.envGroup.add(line)
          this.waterShimmer.push(line)
        }

        // Small wooden bridge over the canal
        const bridge = this.add.graphics()
        bridge.fillStyle(0x92400e, 1)
        bridge.fillPoints(
          [
            { x: W - 210, y: H - 96 },
            { x: W - 146, y: H - 98 },
            { x: W - 128, y: H - 36 },
            { x: W - 196, y: H - 34 },
          ],
          true
        )
        bridge.lineStyle(2, 0xfef3c7, 0.55)
        for (let step = 0; step < 6; step++) {
          const by = H - 88 + step * 9
          bridge.lineBetween(W - 204 + step * 2, by, W - 142 + step * 2, by - 1)
        }
        this.envGroup.add(bridge)

        // 8. Atmospheric Tint Overlay
        if (cfg.tintAlpha > 0) {
          const tint = this.add.rectangle(W / 2, H / 2, W, H, cfg.tintOverlay, cfg.tintAlpha).setDepth(40)
          this.envGroup.add(tint)
        }

        // 9. Monsoon Rain Streaks
        if (cfg.rain && !prefersReducedMotion) {
          for (let i = 0; i < 65; i++) {
            const drop = this.add
              .rectangle(
                Phaser.Math.Between(0, W),
                Phaser.Math.Between(0, H),
                1.8,
                16,
                0xe0f2fe,
                0.48
              )
              .setDepth(45)
            drop.angle = 14
            this.rainGroup.add(drop)
            this.rainDrops.push(drop)
          }
        }
      }

      createFarmerNpc() {
        const npc = this.add.container(140, 195).setDepth(30)
        const g = this.add.graphics()
        // Shadow
        g.fillStyle(0x000000, 0.25)
        g.fillEllipse(0, 14, 24, 9)
        // Lungi / lower body
        g.fillStyle(0x1e3a8a, 1)
        g.fillRoundedRect(-7, 0, 14, 13, 3)
        // Shirt
        g.fillStyle(0xfef3c7, 1)
        g.fillRoundedRect(-8, -12, 16, 13, 4)
        // Head
        g.fillStyle(0xc68642, 1)
        g.fillCircle(0, -18, 6.5)
        // Traditional Bangladeshi woven farmer hat (Mathal)
        g.fillStyle(0xeab308, 1)
        g.fillTriangle(-14, -20, 0, -31, 14, -20)
        g.lineStyle(1.5, 0x92400e, 1)
        g.strokeTriangle(-14, -20, 0, -31, 14, -20)
        npc.add(g)

        const tag = this.add
          .text(0, -40, 'Field Farmer', {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '10px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: 'rgba(11,51,27,0.82)',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5)
        npc.add(tag)

        if (!prefersReducedMotion) {
          this.tweens.add({
            targets: g,
            y: -2.5,
            duration: 950,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        }
        this.farmerNpc = npc
      }

      moveFarmerTo(cx, cy) {
        if (!this.farmerNpc) return
        this.tweens.killTweensOf(this.farmerNpc)
        this.tweens.add({
          targets: this.farmerNpc,
          x: cx - 82,
          y: cy + 8,
          duration: prefersReducedMotion ? 150 : 750,
          ease: 'Cubic.easeOut',
        })
      }

      createTooltip() {
        const cont = this.add.container(0, 0).setDepth(60).setVisible(false)
        const bg = this.add.graphics()
        bg.fillStyle(0x0b331b, 0.94)
        bg.lineStyle(1.5, 0xfacc15, 0.9)
        bg.fillRoundedRect(-110, -42, 220, 56, 10)
        bg.strokeRoundedRect(-110, -42, 220, 56, 10)
        const title = this.add
          .text(0, -29, '', {
            fontFamily: 'Outfit, sans-serif',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fde047',
          })
          .setOrigin(0.5)
        const sub = this.add
          .text(0, -10, '', {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '11px',
            color: '#dcfce7',
          })
          .setOrigin(0.5)
        cont.add([bg, title, sub])
        cont._title = title
        cont._sub = sub
        this.tooltipContainer = cont
      }

      showTooltip(cycle, cx, cy) {
        if (!this.tooltipContainer) return
        this.tooltipContainer._title.setText(`${cycle.plot_code} · ${cycle.crop_name} (${cycle.progress_percent}%)`)
        this.tooltipContainer._sub.setText(
          `Stage ${cycle.current_stage_order}/9: ${cycle.current_stage_name} · ${cycle.farmer_name || 'Field Team'}`
        )
        const clampedX = Phaser.Math.Clamp(cx, 120, this.scale.width - 120)
        const clampedY = Math.max(76, cy - 68)
        this.tooltipContainer.setPosition(clampedX, clampedY).setVisible(true)
      }

      hideTooltip() {
        this.tooltipContainer?.setVisible(false)
      }

      drawExtrudedIsoBed(g, cx, cy, w, h, depth, topColor, strokeColor, lineWidth = 2) {
        const halfW = w / 2
        const halfH = h / 2
        // Soft ground shadow
        g.fillStyle(0x14532d, 0.34)
        g.beginPath()
        g.moveTo(cx, cy - halfH + depth + 6)
        g.lineTo(cx + halfW + 8, cy + depth + 6)
        g.lineTo(cx, cy + halfH + depth + 8)
        g.lineTo(cx - halfW - 8, cy + depth + 6)
        g.closePath()
        g.fillPath()

        // Left extruded earth wall
        g.fillStyle(0x4a2f1b, 1)
        g.beginPath()
        g.moveTo(cx - halfW, cy)
        g.lineTo(cx, cy + halfH)
        g.lineTo(cx, cy + halfH + depth)
        g.lineTo(cx - halfW, cy + depth)
        g.closePath()
        g.fillPath()

        // Right extruded earth wall (darker)
        g.fillStyle(0x362010, 1)
        g.beginPath()
        g.moveTo(cx + halfW, cy)
        g.lineTo(cx, cy + halfH)
        g.lineTo(cx, cy + halfH + depth)
        g.lineTo(cx + halfW, cy + depth)
        g.closePath()
        g.fillPath()

        // Top rich alluvial soil surface
        g.fillStyle(topColor, 1)
        g.lineStyle(lineWidth, strokeColor, 1)
        g.beginPath()
        g.moveTo(cx, cy - halfH)
        g.lineTo(cx + halfW, cy)
        g.lineTo(cx, cy + halfH)
        g.lineTo(cx - halfW, cy)
        g.closePath()
        g.fillPath()
        g.strokePath()

        // Corner wooden boundary stakes
        const corners = [
          { x: cx, y: cy - halfH - 4 },
          { x: cx + halfW, y: cy - 4 },
          { x: cx, y: cy + halfH - 4 },
          { x: cx - halfW, y: cy - 4 },
        ]
        g.fillStyle(0xa16207, 1)
        corners.forEach((pt) => {
          g.fillRect(pt.x - 2, pt.y - 6, 4, 10)
        })
      }

      drawCropAtStage(cx, cy, stageOrder, slug) {
        const st = CROP_STYLES[slug] || CROP_STYLES.tomato
        const cropContainer = this.add.container(cx, cy).setDepth(18)
        const g = this.add.graphics()
        cropContainer.add(g)
        this.plotGroup.add(cropContainer)

        // Soil furrows along isometric diagonal
        g.lineStyle(2.2, 0x52321b, 0.72)
        for (let row = -2; row <= 2; row++) {
          const inset = Math.abs(row) * 11
          g.lineBetween(-56 + inset, row * 10 - 3, 56 - inset, row * 10 + 3)
        }

        if (stageOrder <= 1) {
          // Stage 1: Land Preparation — freshly tilled clods + rake marks
          g.fillStyle(0x4a2f1b, 0.95)
          for (let i = -3; i <= 3; i++) {
            g.fillCircle(i * 15, (i % 2) * 9, 4.5)
          }
          return
        }

        const positions = [
          { x: -34, y: -9 },
          { x: 0, y: -20 },
          { x: 34, y: -9 },
          { x: -24, y: 12 },
          { x: 24, y: 12 },
          { x: 0, y: 2 },
        ]

        if (stageOrder >= 9) {
          // Stage 9: Harvested — overflowing woven produce baskets
          const baskets = [
            { x: -22, y: -2 },
            { x: 18, y: 4 },
          ]
          baskets.forEach((bk) => {
            g.fillStyle(0xb45309, 1)
            g.fillRoundedRect(bk.x - 18, bk.y - 12, 36, 20, 6)
            g.lineStyle(1.5, 0xfde68a, 0.7)
            g.strokeRoundedRect(bk.x - 18, bk.y - 12, 36, 20, 6)
            g.fillStyle(st.fruit, 1)
            g.fillCircle(bk.x - 9, bk.y - 12, 6)
            g.fillCircle(bk.x, bk.y - 15, 6.5)
            g.fillCircle(bk.x + 9, bk.y - 12, 6)
          })
          return
        }

        positions.forEach((pos) => {
          if (stageOrder === 2) {
            // Stage 2: Seed Planting
            g.fillStyle(0xfef08a, 1)
            g.fillCircle(pos.x, pos.y, 3.5)
            g.fillStyle(0x4a2f1b, 0.5)
            g.fillCircle(pos.x, pos.y + 3, 5)
          } else if (stageOrder === 3 || stageOrder === 4) {
            // Stage 3 & 4: Germination / Seedling
            const stemH = stageOrder === 3 ? 11 : 19
            g.lineStyle(2.6, 0x16a34a, 1)
            g.lineBetween(pos.x, pos.y, pos.x, pos.y - stemH)
            g.fillStyle(0x4ade80, 1)
            g.fillEllipse(pos.x - 6, pos.y - stemH, 10, 5.5)
            g.fillEllipse(pos.x + 6, pos.y - stemH, 10, 5.5)
            if (stageOrder === 4) {
              g.fillStyle(st.leaf, 1)
              g.fillEllipse(pos.x, pos.y - stemH - 5, 8, 5)
            }
          } else {
            // Stages 5..8: Crop-Specific Botanical Art
            const mature = stageOrder >= 7
            const ready = stageOrder === 8
            const scaleR = stageOrder === 5 ? 11 : stageOrder === 6 ? 13 : 15

            if (st.style === 'vine') {
              // Bamboo trellis stake for Tomato
              g.lineStyle(2, 0xa16207, 0.9)
              g.lineBetween(pos.x, pos.y + 2, pos.x, pos.y - 30)
            }

            if (st.style === 'grain') {
              // Swaying golden-green rice stalks
              for (let s = -2; s <= 2; s++) {
                g.lineStyle(2.2, mature ? 0xeab308 : st.leaf, 1)
                g.lineBetween(pos.x + s * 3, pos.y, pos.x + s * 5, pos.y - (mature ? 26 : 19))
              }
            } else if (st.style === 'leafy') {
              // Lush spinach rosette leaves
              g.fillStyle(st.leaf, 1)
              g.fillEllipse(pos.x - 8, pos.y - 7, 15, 9)
              g.fillEllipse(pos.x + 8, pos.y - 7, 15, 9)
              g.fillStyle(st.leafLight, 1)
              g.fillEllipse(pos.x, pos.y - 12, 16, 10)
              g.fillEllipse(pos.x, pos.y - 4, 13, 8)
            } else if (st.style === 'head') {
              // Cabbage / Cauliflower outer leaves + center head
              g.fillStyle(st.leaf, 1)
              g.fillCircle(pos.x - 7, pos.y - 7, 10)
              g.fillCircle(pos.x + 7, pos.y - 7, 10)
              g.fillCircle(pos.x, pos.y - 12, 10)
              if (mature) {
                g.fillStyle(st.fruit, 1)
                g.fillCircle(pos.x, pos.y - 9, ready ? 8.5 : 7)
              }
            } else {
              // Bush / Vine / Mound / Chili / Pumpkin / Root canopy
              g.fillStyle(st.leaf, 1)
              g.fillCircle(pos.x, pos.y - 14, scaleR)
              g.fillCircle(pos.x - 8, pos.y - 9, scaleR - 4)
              g.fillCircle(pos.x + 8, pos.y - 9, scaleR - 4)
              g.fillStyle(st.leafLight, 0.85)
              g.fillCircle(pos.x - 2, pos.y - 18, scaleR - 6)
            }

            if (stageOrder === 6) {
              // Flowering blossoms
              g.fillStyle(st.blossom, 1)
              g.fillCircle(pos.x - 5, pos.y - 17, 3.6)
              g.fillCircle(pos.x + 6, pos.y - 14, 3.6)
              g.fillCircle(pos.x, pos.y - 9, 3.2)
            }

            if (mature && st.style !== 'leafy' && st.style !== 'head' && st.style !== 'grain') {
              g.fillStyle(st.fruit, 1)
              const fr = ready ? 5.2 : 4.2
              if (st.style === 'chili' || st.style === 'creeper') {
                g.fillEllipse(pos.x - 6, pos.y - 10, fr * 1.1, fr * 2.2)
                g.fillEllipse(pos.x + 6, pos.y - 13, fr * 1.1, fr * 2.2)
              } else if (st.style === 'root') {
                g.fillTriangle(pos.x - 5, pos.y - 2, pos.x + 5, pos.y - 2, pos.x, pos.y + 8)
              } else if (st.style === 'pumpkin') {
                g.fillEllipse(pos.x, pos.y - 4, 15, 11)
              } else {
                g.fillCircle(pos.x - 6, pos.y - 12, fr)
                g.fillCircle(pos.x + 6, pos.y - 15, fr)
                g.fillCircle(pos.x, pos.y - 7, fr - 0.5)
              }
            }
          }
        })

        // Gentle wind sway on growing crops
        if (!prefersReducedMotion && stageOrder >= 3 && stageOrder <= 8) {
          this.tweens.add({
            targets: cropContainer,
            angle: { from: -1.6, to: 1.6 },
            duration: 2100 + Phaser.Math.Between(0, 500),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        }

        // Butterflies near flowering/fruiting crops
        if (!prefersReducedMotion && stageOrder >= 6 && stageOrder <= 8) {
          const bf = this.add.ellipse(cx, cy - 30, 8, 5, stageOrder === 8 ? 0xfacc15 : 0xf472b6, 0.92).setDepth(28)
          this.plotGroup.add(bf)
          this.butterflies.push({
            obj: bf,
            cx,
            cy: cy - 32,
            rx: 38,
            ry: 14,
            phase: Phaser.Math.FloatBetween(0, 6.28),
            speed: Phaser.Math.FloatBetween(1.4, 2.2),
          })
        }

        // Harvest-Ready golden radiance ring
        if (stageOrder === 8) {
          const glow = this.add.circle(cx, cy - 10, 54, 0xfacc15, 0.16).setDepth(16)
          this.plotGroup.add(glow)
          if (!prefersReducedMotion) {
            this.tweens.add({
              targets: glow,
              alpha: { from: 0.08, to: 0.34 },
              scale: { from: 0.92, to: 1.1 },
              duration: 1150,
              yoyo: true,
              repeat: -1,
            })
          }
        }
      }

      playVerifiedEffect(type, cx, cy) {
        this.moveFarmerTo(cx, cy)

        if (type === 'scan') {
          // Verified health/evidence radar pulse
          const ring = this.add.ellipse(cx, cy, 34, 18, 0x22c55e, 0.0).setDepth(35)
          ring.setStrokeStyle(3, 0x4ade80, 0.95)
          this.fxGroup.add(ring)
          this.tweens.add({
            targets: ring,
            scaleX: 5.2,
            scaleY: 5.2,
            alpha: 0,
            duration: 950,
            ease: 'Cubic.easeOut',
            onComplete: () => ring.destroy(),
          })
          const badge = this.add
            .text(cx, cy - 46, '✓ Crop Health Verified', {
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              fontSize: '12px',
              fontStyle: 'bold',
              color: '#052e16',
              backgroundColor: '#86efac',
              padding: { x: 8, y: 4 },
            })
            .setOrigin(0.5)
            .setDepth(38)
          this.fxGroup.add(badge)
          this.tweens.add({
            targets: badge,
            y: cy - 78,
            alpha: 0,
            duration: 1400,
            ease: 'Cubic.easeOut',
            onComplete: () => badge.destroy(),
          })
          return
        }

        if (type === 'harvest') {
          // Golden harvest sparkle burst
          for (let i = 0; i < 20; i++) {
            const ang = (i / 20) * Math.PI * 2
            const star = this.add.circle(cx, cy - 12, Phaser.Math.Between(3, 5), 0xfacc15, 0.95).setDepth(36)
            this.fxGroup.add(star)
            this.tweens.add({
              targets: star,
              x: cx + Math.cos(ang) * Phaser.Math.Between(35, 75),
              y: cy - 18 + Math.sin(ang) * Phaser.Math.Between(22, 48),
              alpha: 0,
              scale: 0.2,
              duration: Phaser.Math.Between(700, 1150),
              ease: 'Cubic.easeOut',
              onComplete: () => star.destroy(),
            })
          }
          return
        }

        // Watering or Organic Nutrient burst
        const isFert = type === 'fertilize'
        const color = isFert ? 0xfacc15 : 0x38bdf8
        for (let i = 0; i < 22; i++) {
          const startX = cx + Phaser.Math.Between(-56, 56)
          const startY = cy - (isFert ? 45 : 68) + Phaser.Math.Between(-14, 14)
          const p = this.add
            .circle(startX, startY, isFert ? 3.8 : 3.2, color, 0.92)
            .setDepth(36)
          this.fxGroup.add(p)
          this.tweens.add({
            targets: p,
            y: cy + Phaser.Math.Between(-8, 22),
            x: startX + Phaser.Math.Between(-10, 10),
            alpha: 0,
            duration: Phaser.Math.Between(550, 1050),
            delay: Phaser.Math.Between(0, 220),
            onComplete: () => p.destroy(),
          })
        }

        // Moisture / Nutrient soil ripple
        const ripple = this.add.ellipse(cx, cy, 46, 24, color, 0.24).setDepth(17)
        this.fxGroup.add(ripple)
        this.tweens.add({
          targets: ripple,
          scaleX: 3.1,
          scaleY: 3.1,
          alpha: 0,
          duration: 850,
          ease: 'Sine.easeOut',
          onComplete: () => ripple.destroy(),
        })
      }

      renderPlots(items, selectedId) {
        if (!this.plotGroup) return
        this.plotGroup.clear(true, true)
        this.butterflies = []

        const W = this.scale.width
        const H = this.scale.height
        const list = items.length ? items.slice(0, 6) : []

        if (!list.length) {
          const txt = this.add
            .text(W / 2, H / 2, 'Reserve a real physical plot to unlock your 2D Virtual Farm!', {
              fontFamily: 'Outfit, sans-serif',
              fontSize: '19px',
              fontStyle: 'bold',
              color: '#0b331b',
              backgroundColor: '#fefce8',
              padding: { x: 20, y: 12 },
            })
            .setOrigin(0.5)
            .setDepth(20)
          this.plotGroup.add(txt)
          return
        }

        const cols = Math.min(3, list.length)
        const spacingX = cols === 3 ? 236 : 250
        const startX = W / 2 - ((cols - 1) * spacingX) / 2
        const startY = list.length > 3 ? 228 : 284

        list.forEach((cycle, idx) => {
          const col = idx % cols
          const row = Math.floor(idx / cols)
          const cx = startX + col * spacingX + (row % 2 === 1 ? 26 : 0)
          const cy = startY + row * 144
          const isSelected = cycle.id === selectedId

          const tile = this.add.graphics().setDepth(12)
          this.plotGroup.add(tile)
          this.drawExtrudedIsoBed(
            tile,
            cx,
            cy,
            188,
            102,
            14,
            cycle.current_stage_order >= 8 ? 0x6b4423 : 0x7c4d28,
            isSelected ? 0xfacc15 : 0xd9f99d,
            isSelected ? 4 : 2
          )

          // Animated selection beacon above selected plot
          if (isSelected) {
            const pointer = this.add.triangle(cx, cy - 76, 0, 0, 14, 0, 7, 11, 0xfacc15).setDepth(26)
            this.plotGroup.add(pointer)
            if (!prefersReducedMotion) {
              this.tweens.add({
                targets: pointer,
                y: cy - 68,
                duration: 650,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              })
            }
            this.moveFarmerTo(cx, cy)
          }

          this.drawCropAtStage(cx, cy, cycle.current_stage_order || 1, cycle.crop_slug)

          // Plot Label Pill + Embedded Mini Progress Bar
          const label = this.add
            .text(cx, cy + 66, `${cycle.plot_code} · ${cycle.crop_name} (${cycle.progress_percent}%)`, {
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              fontSize: '12px',
              fontStyle: 'bold',
              color: isSelected ? '#0b331b' : '#ffffff',
              backgroundColor: isSelected ? '#facc15' : '#14532d',
              padding: { x: 9, y: 4 },
            })
            .setOrigin(0.5)
            .setDepth(24)
          this.plotGroup.add(label)

          // Stage Sub-badge
          const isReady = cycle.current_stage_order === 8
          const stageTag = this.add
            .text(
              cx,
              cy - 56,
              isReady
                ? '★ Harvest Ready!'
                : `Stage ${cycle.current_stage_order}/9 · ${cycle.current_stage_name}`,
              {
                fontFamily: 'Plus Jakarta Sans, sans-serif',
                fontSize: '11px',
                fontStyle: 'bold',
                color: isReady ? '#0b331b' : '#14532d',
                backgroundColor: isReady ? '#fde047' : 'rgba(255,255,255,0.92)',
                padding: { x: 7, y: 3 },
              }
            )
            .setOrigin(0.5)
            .setDepth(24)
          this.plotGroup.add(stageTag)

          // Interactive hit zone with hover tooltip + click selection
          const hit = this.add.zone(cx, cy, 186, 112).setInteractive({ useHandCursor: true }).setDepth(25)
          hit.on('pointerover', () => this.showTooltip(cycle, cx, cy))
          hit.on('pointerout', () => this.hideTooltip())
          hit.on('pointerdown', () => {
            this.hideTooltip()
            onSelectRef.current?.(cycle)
          })
          this.plotGroup.add(hit)

          cycle._isoPos = { cx, cy }
        })
      }
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      width: 900,
      height: 500,
      backgroundColor: '#cbeed6',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [AgroFarmScene],
    })

    gameRef.current = game
    return () => {
      sceneRef.current = null
      game.destroy(true)
      gameRef.current = null
    }
    // Recreate cleanly only on mount; dynamic updates flow through sceneRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.plotsData = plots
      sceneRef.current.selectedId = selectedCycleId
      sceneRef.current.renderPlots(plots, selectedCycleId)
    }
  }, [plots, selectedCycleId])

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.buildEnvironment(atmosphere)
    }
  }, [atmosphere])

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.applyZoom(zoomLevel)
    }
  }, [zoomLevel])

  useEffect(() => {
    if (!effectTrigger || !sceneRef.current) return
    const target = plots.find((p) => p.id === selectedCycleId) || plots[0]
    if (target?._isoPos) {
      sceneRef.current.playVerifiedEffect(effectTrigger.type, target._isoPos.cx, target._isoPos.cy)
    }
  }, [effectTrigger, plots, selectedCycleId])

  return (
    <div
      className="rounded-2xl overflow-hidden border-2 border-forest-200 shadow-lg bg-[#cbeed6]"
      role="region"
      aria-label="Interactive 2D Isometric Virtual Farm Canvas"
    >
      <div ref={hostRef} className="w-full min-h-[380px] sm:min-h-[440px]" />
    </div>
  )
}
