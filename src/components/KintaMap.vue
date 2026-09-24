<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as maptilersdk from '@maptiler/sdk'
import '@maptiler/sdk/dist/maptiler-sdk.css'

maptilersdk.config.apiKey = import.meta.env.VITE_MAPTILER_KEY

export interface MapMarker {
  lng: number
  lat: number
  label?: string
  color?: string   // hex or css color
  popup?: string   // HTML content
}

const props = withDefaults(defineProps<{
  markers?: MapMarker[]
  center?: [number, number]  // [lng, lat]
  zoom?: number
  height?: string
  style?: string
  interactive?: boolean
}>(), {
  markers:     () => [],
  center:      () => [-0.187, 5.603],  // Accra, Ghana
  zoom:        11,
  height:      '100%',
  style:       'streets-v2',
  interactive: true,
})

const mapEl  = ref<HTMLDivElement>()
let map: maptilersdk.Map | null = null
let markerInstances: maptilersdk.Marker[] = []

function buildMarkers() {
  markerInstances.forEach(m => m.remove())
  markerInstances = []

  for (const m of props.markers) {
    const el = document.createElement('div')
    el.className = 'kinta-marker'
    el.style.cssText = `
      width:28px;height:28px;border-radius:50%;
      background:${m.color ?? '#16a34a'};
      border:3px solid #fff;
      box-shadow:0 2px 8px rgba(0,0,0,.25);
      cursor:pointer;
      display:flex;align-items:center;justify-content:center;
    `
    if (m.label) {
      el.title = m.label
      const dot = document.createElement('div')
      dot.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#fff;'
      el.appendChild(dot)
    }

    const marker = new maptilersdk.Marker({ element: el })
      .setLngLat([m.lng, m.lat])

    if (m.popup) {
      const popup = new maptilersdk.Popup({ offset: 18, closeButton: false })
        .setHTML(`<div style="font-family:inherit;font-size:13px;font-weight:600;color:#0f172a;padding:2px 0">${m.popup}</div>`)
      marker.setPopup(popup)
      el.addEventListener('mouseenter', () => popup.addTo(map!))
      el.addEventListener('mouseleave', () => popup.remove())
    }

    if (map) marker.addTo(map)
    markerInstances.push(marker)
  }
}

onMounted(() => {
  if (!mapEl.value) return

  map = new maptilersdk.Map({
    container: mapEl.value,
    style:     props.style as any,
    center:    props.center,
    zoom:      props.zoom,
    interactive: props.interactive,
    forceNoAttributionControl: true,
  })

  map.addControl(new maptilersdk.AttributionControl({ compact: true }), 'bottom-right')
  if (props.interactive) {
    map.addControl(new maptilersdk.NavigationControl({ showCompass: false }), 'top-right')
  }

  map.on('load', buildMarkers)
})

watch(() => props.markers, buildMarkers, { deep: true })

onBeforeUnmount(() => {
  markerInstances.forEach(m => m.remove())
  map?.remove()
  map = null
})
</script>

<template>
  <div ref="mapEl" class="kinta-map-root" :style="{ height }" />
</template>

<style>
/* Global: MapTiler popup override to match KINTA design */
.maplibregl-popup-content {
  border-radius: 10px !important;
  box-shadow: 0 4px 20px rgba(0,0,0,.14) !important;
  padding: 8px 14px !important;
  font-family: inherit !important;
}
.maplibregl-popup-tip { display: none !important; }
.maplibregl-ctrl-group {
  border-radius: 10px !important;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,.12) !important;
}
</style>

<style scoped>
.kinta-map-root { width: 100%; border-radius: inherit; }
</style>
