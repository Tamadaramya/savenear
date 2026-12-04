import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { divIcon } from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const markerIcon = divIcon({
  className: 'savenear-map-marker',
  html: '<span aria-hidden="true">📍</span>',
  iconSize: [32, 38],
  iconAnchor: [16, 36],
});

function RecenterMap({ center, location, shops }) {
  const map = useMap();
  useEffect(() => {
    const points = shops
      .map((shop) => shop.location?.coordinates)
      .filter(Boolean)
      .map(([lng, lat]) => [lat, lng]);
    if (!location && points.length > 1) {
      map.fitBounds(points, { padding: [24, 24], maxZoom: 13 });
    } else {
      map.setView(center, location ? 11 : points.length ? 13 : 5);
    }
  }, [center, location, map, shops]);
  return null;
}

export default function ShopMap({ shops, location }) {
  const center = useMemo(() => {
    if (location) return [location.lat, location.lng];
    const coordinates = shops[0]?.location?.coordinates;
    return coordinates ? [coordinates[1], coordinates[0]] : [20.5937, 78.9629];
  }, [shops, location]);

  return (
    <div className="h-[min(65vh,36rem)] overflow-hidden rounded-2xl ring-1 ring-gray-200">
      <MapContainer center={center} zoom={location ? 11 : shops.length ? 13 : 5} scrollWheelZoom={false} className="h-full w-full">
        <RecenterMap center={center} location={location} shops={shops} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {shops.map((shop) => {
          const coordinates = shop.location?.coordinates;
          if (!coordinates) return null;
          return (
            <Marker key={shop._id} position={[coordinates[1], coordinates[0]]} icon={markerIcon}>
              <Popup>
                <div className="min-w-36">
                  <p className="font-semibold">{shop.name}</p>
                  <p className="text-xs">{shop.availableProducts || 0} deals available</p>
                  <Link className="text-sm font-semibold text-emerald-700" to={`/shops/${shop._id}`}>View shop</Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
