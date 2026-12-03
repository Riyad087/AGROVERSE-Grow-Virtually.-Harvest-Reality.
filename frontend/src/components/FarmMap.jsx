import { useEffect, useRef } from 'react'
import L from 'leaflet'

// Leaflet interactive Bangladesh Farm Locations Map
export default function FarmMap({ farms = [], selectedFarmId, onSelectFarm }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [23.95, 89.85],
      zoom: 7,
      scrollWheelZoom: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    farms.forEach((farm) => {
      const isSelected = farm.id === selectedFarmId
      const icon = L.divIcon({
        className: 'agro-map-pin',
        html: `<div style="background:${isSelected ? '#eab308' : '#15803d'};color:${
          isSelected ? '#0b331b' : '#ffffff'
        };padding:4px 10px;border-radius:999px;font-weight:700;font-size:12px;border:2px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.25);white-space:nowrap;">${
          farm.name.split(' ')[0]
        } (${farm.available_plots || 0})</div>`,
        iconSize: [110, 28],
        iconAnchor: [55, 14],
      })

      const marker = L.marker([Number(farm.latitude), Number(farm.longitude)], { icon })
        .addTo(map)
        .bindPopup(
          `<div style="font-family:sans-serif;min-width:170px">
            <strong>${farm.name}</strong><br/>
            <span style="font-size:12px;color:#57534e">${farm.location}</span><br/>
            <span style="font-size:12px;color:#15803d;font-weight:600">${farm.available_plots || 0} available plots</span>
          </div>`
        )

      marker.on('click', () => onSelectFarm?.(farm))
      markersRef.current.push(marker)
    })

    if (selectedFarmId) {
      const target = farms.find((f) => f.id === selectedFarmId)
      if (target) {
        map.flyTo([Number(target.latitude), Number(target.longitude)], 10, { duration: 0.7 })
      }
    }
  }, [farms, selectedFarmId, onSelectFarm])

  return (
    <div
      ref={containerRef}
      className="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-stone-200 shadow-sm z-0"
    />
  )
}
