import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { MapPin, Plus, Minus, LocateFixed, Navigation, Clock, ArrowUpRight, X, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import { categoryTone, type Notice } from "@/lib/rutas";

const iconPaths: Record<string, string> = {
  vineyard: '<circle cx="10" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="7" cy="13" r="3"/><circle cx="13" cy="13" r="3"/><circle cx="10" cy="18" r="3"/><path d="M13 5V2m0 1c3-2 6-1 6-1"/>',
  market: '<path d="m5 10 4-7m10 7-4-7M3 10h18l-2 10H5L3 10ZM9 13v4m6-4v4"/>',
  coastal: '<path d="M5 3h14v18H5zM8 7h8m-8 4h8m-8 4h3m3 0h2m-8 3h8"/>',
  gastronomy: '<path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18M19 3c-4 2-4 8 0 8V3Zm0 8v10"/>',
};
function LocationControl({ setUserLocation }: { setUserLocation: (pos: [number, number]) => void }) {
  const map = useMap();
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      alert("Tu navegador no soporta geolocalización.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setUserLocation([lat, lng]);
        map.flyTo([lat, lng], 15, { duration: 1.5 });
      },
      () => {
        alert("No se pudo obtener tu ubicación. Por favor, asegúrate de permitir el acceso a tu ubicación.");
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="map-tools">
      <Button variant="outline" size="icon" className="map-tool" title="Mi ubicación actual" aria-label="Mi ubicación actual" onClick={handleLocateUser}><Navigation size={18} /></Button>
      <Button variant="outline" size="icon" className="map-tool" title="Acercar" aria-label="Acercar" onClick={() => map.zoomIn()}><Plus size={18} /></Button>
      <Button variant="outline" size="icon" className="map-tool" title="Alejar" aria-label="Alejar" onClick={() => map.zoomOut()}><Minus size={18} /></Button>
      <Button variant="outline" size="icon" className="map-tool" title="Volver a Casablanca" aria-label="Volver a Casablanca" onClick={() => map.flyTo([-33.3167, -71.4], 12, { duration: 1 })}><LocateFixed size={18} /></Button>
    </div>
  );
}

function MapLayer({ selected, visible }: { selected: Notice | undefined; visible: boolean }) {
  const map = useMap();
  useEffect(() => {
    setWorkerUrl(workerUrl);
    const layer = maplibreGL({ style: "https://tiles.openfreemap.org/styles/positron", attributionControl: false });
    layer.addTo(map);
    map.attributionControl.addAttribution('<a href="https://openfreemap.org/" target="_blank">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>');
    return () => { layer.remove(); };
  }, [map]);
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (selected) {
        const point = map.project([selected.lat, selected.lng], 14);
        if (window.matchMedia("(max-width: 767px)").matches) point.y += 150;
        map.flyTo(map.unproject(point, 14), 14, { duration: 1 });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [map, visible, selected]);
  return null;
}

function VenueMarker({ notice, active, onSelect }: { notice: Notice; active: boolean; onSelect: (notice: Notice) => void }) {
  const icon = useMemo(() => {
    const tone = categoryTone[notice.category];
    return L.divIcon({ className: "venue-marker", iconSize: [42, 42], iconAnchor: [21, 21], html: `<div class="marker-badge ${tone} ${active ? "active" : ""}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${iconPaths[tone] ?? iconPaths['coastal']}</svg></div>` });
  }, [notice, active]);
  return <Marker position={[notice.lat, notice.lng]} icon={icon} title={notice.establishment} eventHandlers={{ click: () => onSelect(notice) }}>
    <Tooltip direction="top" offset={[0, -22]} opacity={0.98} className="custom-map-tooltip">
      <span className="font-semibold text-xs whitespace-nowrap">{notice.establishment}</span>
    </Tooltip>
    <Popup className="custom-map-popup" closeButton={false}>
      <div className="popup-card">
        <img src={notice.image} alt={notice.establishment} className="popup-photo" />
        <div className="popup-content">
          <span className={`category-label text-[10px] tone-${categoryTone[notice.category]}`}><CategoryIcon category={notice.category} size={10} />{notice.category}</span>
          <h4 className="font-bold text-xs mt-1 mb-0.5">{notice.establishment}</h4>
          <p className="text-[10px] text-muted-foreground line-clamp-2">{notice.summary}</p>
        </div>
      </div>
    </Popup>
  </Marker>;
}

export default function CasablancaMap({ notices, selected, onSelect, onClose, visible }: {
  notices: Notice[]; selected: Notice | undefined; onSelect: (notice: Notice) => void; onClose: () => void; visible: boolean;
}) {
  const [ready, setReady] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  useEffect(() => { setReady(true); }, []);
  return <>
    {ready && <MapContainer center={[-33.3167, -71.4]} zoom={12} minZoom={8} maxZoom={18} zoomControl={false} scrollWheelZoom>
      <MapLayer selected={selected} visible={visible} />
      <LocationControl setUserLocation={setUserLocation} />
      {notices.map(n => <VenueMarker key={n.id} notice={n} active={n.id === selected?.id} onSelect={onSelect} />)}
      {userLocation && (
        <Marker position={userLocation} icon={L.divIcon({ className: "user-location-marker", iconSize: [30, 30], iconAnchor: [15, 15], html: `<div class="user-pulse-dot" title="Estás aquí"></div>` })}>
          <Popup className="custom-map-popup" closeButton={false}>
            <div className="popup-card p-3 text-center">
              <h4 className="font-bold text-xs mb-1">¡Estás aquí!</h4>
              <p className="text-[10px] text-muted-foreground">Ubicación obtenida por GPS</p>
            </div>
          </Popup>
        </Marker>
      )}
    </MapContainer>}
    <div className="map-location"><Compass size={23} className="text-primary" /><div><strong>Casablanca y sus alrededores</strong><small>Valle, campo y mar · Región de Valparaíso</small></div></div>
    <div className="map-legend"><h3>Un valle, muchas experiencias</h3><div className="legend-items">
      <span className="legend-item tone-vineyard"><CategoryIcon category="Viñas" size={13} />Viñas</span>
      <span className="legend-item tone-market"><CategoryIcon category="Mercados" size={13} />Mercados</span>
      <span className="legend-item tone-gastronomy"><CategoryIcon category="Gastronomía" size={13} />Sabores</span>
      <span className="legend-item tone-coastal"><MapPin size={13} />Comunidad</span>
    </div></div>
    <div className="map-count"><span className="live-dot" />{notices.length} lugares por descubrir</div>
    {selected && <section className="map-detail" aria-label={`Detalles de ${selected.establishment}`}>
      <img className="detail-photo" src={selected.image} alt={selected.establishment} />
      <div className="detail-close"><Button size="icon" variant="ghost" className="close-button" aria-label="Cerrar detalles" onClick={onClose}><X size={16} /></Button></div>
      <div className="detail-body">
        <span className={`category-label text-[10px] tone-${categoryTone[selected.category]}`}><CategoryIcon category={selected.category} size={12} />{selected.category}</span>
        <h3>{selected.establishment}</h3>
        <p className="detail-line"><MapPin size={14} className="shrink-0 mt-0.5" />{selected.address}</p>
        <p className="detail-line"><Clock size={14} className="shrink-0 mt-0.5" />{selected.schedule}</p>
        <Button asChild className="directions-button"><a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`}>Abrir en Google Maps<ArrowUpRight /></a></Button>
      </div>
    </section>}
  </>;
}