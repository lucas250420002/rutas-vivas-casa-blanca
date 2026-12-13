import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import {
  MapPin,
  Plus,
  Minus,
  LocateFixed,
  Navigation,
  Clock,
  ArrowUpRight,
  X,
  Compass,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/category-icon";
import { NoticeGallery } from "@/components/notice-gallery";
import { categoryTone, getNoticeImages, type Notice } from "@/lib/rutas";
import { categoryLabel, type AppTranslations } from "@/lib/i18n";

const CASABLANCA_CENTER: [number, number] = [-33.3167, -71.4];
const MAP_MAX_BOUNDS = L.latLngBounds([-34.05, -72.35], [-32.55, -70.45]);

const iconPaths: Record<string, string> = {
  vineyard:
    '<circle cx="10" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><circle cx="7" cy="13" r="3"/><circle cx="13" cy="13" r="3"/><circle cx="10" cy="18" r="3"/><path d="M13 5V2m0 1c3-2 6-1 6-1"/>',
  market: '<path d="m5 10 4-7m10 7-4-7M3 10h18l-2 10H5L3 10ZM9 13v4m6-4v4"/>',
  coastal: '<path d="M5 3h14v18H5zM8 7h8m-8 4h8m-8 4h3m3 0h2m-8 3h8"/>',
  gastronomy: '<path d="M5 3v5a3 3 0 0 0 6 0V3M8 3v18M19 3c-4 2-4 8 0 8V3Zm0 8v10"/>',
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function geolocationMessage(code: number | undefined, t: AppTranslations) {
  if (!window.isSecureContext) return t.locationRequiresSecureContext;
  if (code === 1) return t.locationPermissionDenied;
  if (code === 2) return t.locationUnavailable;
  if (code === 3) return t.locationTimeout;
  return t.locationFailed;
}

function LocationControl({
  setUserLocation,
  onStatus,
  colorful,
  onToggleColors,
  t,
}: {
  setUserLocation: (pos: [number, number]) => void;
  onStatus: (message: string) => void;
  colorful: boolean;
  onToggleColors: () => void;
  t: AppTranslations;
}) {
  const map = useMap();
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      onStatus(t.unsupportedLocation);
      return;
    }
    onStatus(t.locationLoading);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setUserLocation([lat, lng]);
        map.flyTo([lat, lng], 15, { duration: 1.5 });
        onStatus(t.locationSuccess);
      },
      (error) => {
        onStatus(geolocationMessage(error.code, t));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  };

  return (
    <div className="map-tools">
      <Button
        variant="outline"
        size="icon"
        className="map-tool"
        title={t.myLocation}
        aria-label={t.myLocation}
        onClick={handleLocateUser}
      >
        <Navigation size={18} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="map-tool"
        title={t.zoomIn}
        aria-label={t.zoomIn}
        onClick={() => map.zoomIn()}
      >
        <Plus size={18} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="map-tool"
        title={t.zoomOut}
        aria-label={t.zoomOut}
        onClick={() => map.zoomOut()}
      >
        <Minus size={18} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="map-tool"
        title={t.resetMap}
        aria-label={t.resetMap}
        onClick={() => map.flyTo(CASABLANCA_CENTER, 12, { duration: 1 })}
      >
        <LocateFixed size={18} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="map-tool"
        title={colorful ? t.mapNaturalColors : t.mapColorful}
        aria-label={colorful ? t.mapNaturalColors : t.mapColorful}
        aria-pressed={colorful}
        onClick={onToggleColors}
      >
        <Palette size={18} />
      </Button>
    </div>
  );
}

function MapLayer({
  selected,
  visible,
  colorful,
}: {
  selected: Notice | undefined;
  visible: boolean;
  colorful: boolean;
}) {
  const map = useMap();
  const dark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  useEffect(() => {
    setWorkerUrl(workerUrl);
    const style = colorful
      ? "https://tiles.openfreemap.org/styles/liberty"
      : dark
        ? "https://tiles.openfreemap.org/styles/dark"
        : "https://tiles.openfreemap.org/styles/positron";
    const layer = maplibreGL({ style, attributionControl: false });
    layer.addTo(map);
    map.attributionControl.addAttribution(
      '<a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
    );
    return () => {
      layer.remove();
    };
  }, [map, colorful, dark]);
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

function VenueMarker({
  notice,
  active,
  onSelect,
  t,
}: {
  notice: Notice;
  active: boolean;
  onSelect: (notice: Notice) => void;
  t: AppTranslations;
}) {
  const icon = useMemo(() => {
    const tone = categoryTone[notice.category];
    const label = escapeHtml(notice.establishment);
    return L.divIcon({
      className: "venue-marker",
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<div class="marker-badge ${tone} ${active ? "active" : ""}" title="${label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${iconPaths[tone] ?? iconPaths["coastal"]}</svg></div>`,
    });
  }, [notice, active]);
  return (
    <Marker
      position={[notice.lat, notice.lng]}
      icon={icon}
      title={notice.establishment}
      eventHandlers={{ click: () => onSelect(notice) }}
    >
      <Tooltip direction="top" offset={[0, -22]} opacity={0.98} className="custom-map-tooltip">
        <span className="font-semibold text-xs whitespace-nowrap">{notice.establishment}</span>
      </Tooltip>
      <Popup className="custom-map-popup" closeButton={false}>
        <div className="popup-card">
          <img src={notice.image} alt={notice.establishment} className="popup-photo" />
          <div className="popup-content">
            <span className={`category-label text-[10px] tone-${categoryTone[notice.category]}`}>
              <CategoryIcon category={notice.category} size={10} />
              {categoryLabel(notice.category, t)}
            </span>
            <h4 className="font-bold text-xs mt-1 mb-0.5">{notice.establishment}</h4>
            <p className="text-[10px] text-muted-foreground line-clamp-2">{notice.summary}</p>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export default function CasablancaMap({
  notices,
  selected,
  onSelect,
  onClose,
  visible,
  colorful = false,
  onToggleColors,
  t,
}: {
  notices: Notice[];
  selected: Notice | undefined;
  onSelect: (notice: Notice) => void;
  onClose: () => void;
  visible: boolean;
  colorful?: boolean;
  onToggleColors?: () => void;
  t: AppTranslations;
}) {
  const [ready, setReady] = useState(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(""), 4000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <>
      {ready && (
        <MapContainer
          center={CASABLANCA_CENTER}
          zoom={12}
          minZoom={9}
          maxZoom={18}
          maxBounds={MAP_MAX_BOUNDS}
          maxBoundsViscosity={0.85}
          zoomControl={false}
          scrollWheelZoom
          className={colorful ? "map-colorful" : "map-neutral"}
        >
          <MapLayer selected={selected} visible={visible} colorful={colorful} />
          <LocationControl
            setUserLocation={setUserLocation}
            onStatus={setStatus}
            colorful={colorful}
            onToggleColors={() => onToggleColors?.()}
            t={t}
          />
          {notices.map((n) => (
            <VenueMarker key={n.id} notice={n} active={n.id === selected?.id} onSelect={onSelect} t={t} />
          ))}
          {userLocation && (
            <Marker
              position={userLocation}
              icon={L.divIcon({
                className: "user-location-marker",
                iconSize: [30, 30],
                iconAnchor: [15, 15],
                html: `<div class="user-pulse-dot" title="${escapeHtml(t.youAreHere)}"></div>`,
              })}
            >
              <Popup className="custom-map-popup" closeButton={false}>
                <div className="popup-card p-3 text-center">
                  <h4 className="font-bold text-xs mb-1">{t.youAreHere}</h4>
                  <p className="text-[10px] text-muted-foreground">{t.gpsLocation}</p>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      )}
      <div className="map-location">
        <Compass size={23} className="text-primary" />
        <div>
          <strong>{t.mapArea}</strong>
          <small>{t.mapRegion}</small>
        </div>
      </div>
      {status && (
        <div className="map-status" role="status">
          <span>{status}</span>
          <Button size="icon" variant="ghost" aria-label={t.cerrar} onClick={() => setStatus("")}>
            <X size={14} />
          </Button>
        </div>
      )}
      <div className="map-legend">
        <h3>{t.mapLegend}</h3>
        <div className="legend-items">
          <span className="legend-item tone-vineyard">
            <CategoryIcon category="Viñas" size={13} />
            {categoryLabel("Viñas", t)}
          </span>
          <span className="legend-item tone-market">
            <CategoryIcon category="Mercados" size={13} />
            {categoryLabel("Mercados", t)}
          </span>
          <span className="legend-item tone-gastronomy">
            <CategoryIcon category="Gastronomía" size={13} />
            {t.mapFlavors}
          </span>
          <span className="legend-item tone-coastal">
            <MapPin size={13} />
            {t.mapCommunity}
          </span>
        </div>
      </div>
      <div className="map-count">
        <span className="live-dot" />
        {notices.length} {t.placesToDiscover}
      </div>
      {selected && (
        <section className="map-detail" aria-label={`${selected.establishment}`}>
          <NoticeGallery
            images={getNoticeImages(selected)}
            alt={selected.establishment}
            previousLabel={t.previousImage}
            nextLabel={t.nextImage}
            className="detail-gallery"
            imageClassName="detail-photo"
          />
          <div className="detail-close">
            <Button
              size="icon"
              variant="ghost"
              className="close-button"
              aria-label={t.closeDetails}
              onClick={onClose}
            >
              <X size={16} />
            </Button>
          </div>
          <div className="detail-body">
            <span className={`category-label text-[10px] tone-${categoryTone[selected.category]}`}>
              <CategoryIcon category={selected.category} size={12} />
              {categoryLabel(selected.category, t)}
            </span>
            <h3>{selected.establishment}</h3>
            <p className="detail-line">
              <MapPin size={14} className="shrink-0 mt-0.5" />
              {selected.address}
            </p>
            <p className="detail-line">
              <Clock size={14} className="shrink-0 mt-0.5" />
              {selected.schedule}
            </p>
            <Button asChild className="directions-button">
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={`https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`}
              >
                {t.openGoogleMaps}
                <ArrowUpRight />
              </a>
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
