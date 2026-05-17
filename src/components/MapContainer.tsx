import { useEffect, useState, useRef } from 'react';
import { 
  Map, 
  useMap, 
  AdvancedMarker, 
  useMapsLibrary
} from '@vis.gl/react-google-maps';
import { TripStop, Photo } from '../types';

interface MapContainerProps {
  stops: TripStop[];
  photos: Photo[];
  activeIndex: number;
  darkMode?: boolean;
}

export default function MapContainer({ stops, photos, activeIndex, darkMode }: MapContainerProps) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const [polyline, setPolyline] = useState<google.maps.Polyline | null>(null);

  // Filter photos that have location metadata
  const geoPhotos = photos.filter(p => p.mediaMetadata?.location?.latitude);

  // Zoom controls handlers
  const zoomIn = () => {
    if (map) map.setZoom((map.getZoom() || 0) + 1);
  };

  const zoomOut = () => {
    if (map) map.setZoom((map.getZoom() || 0) - 1);
  };

  // Pan to active stop
  useEffect(() => {
    if (!map || activeIndex < 0 || activeIndex >= stops.length) return;
    const stop = stops[activeIndex];
    map.panTo({ lat: stop.lat, lng: stop.lng });
    map.setZoom(14);
  }, [map, activeIndex, stops]);

  // Draw Polyline
  useEffect(() => {
    if (!map || !mapsLib || stops.length < 2) return;

    if (polyline) polyline.setMap(null);

    const path = stops.map(stop => ({ lat: stop.lat, lng: stop.lng }));
    
    const newPolyline = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: '#3b82f6',
      strokeOpacity: 0,
      icons: [{
        icon: {
          path: 'M 0,-1 0,1',
          strokeOpacity: 1,
          scale: 3,
          strokeColor: '#3b82f6',
          strokeWeight: 3
        },
        offset: '0',
        repeat: '15px'
      }],
      map: map
    });

    setPolyline(newPolyline);

    // Initial fit bounds
    const bounds = new google.maps.LatLngBounds();
    
    // Include stops in bounds
    stops.forEach(s => bounds.extend({ lat: s.lat, lng: s.lng }));
    
    // Include individual geo-tagged photos in bounds
    geoPhotos.forEach(p => {
      if (p.mediaMetadata?.location) {
        bounds.extend({ 
          lat: p.mediaMetadata.location.latitude, 
          lng: p.mediaMetadata.location.longitude 
        });
      }
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 100);
    }
  }, [map, mapsLib, stops, geoPhotos]);

  return (
    <div className="relative w-full h-full">
      <Map
        defaultCenter={stops.length > 0 ? { lat: stops[0].lat, lng: stops[0].lng } : { lat: 0, lng: 0 }}
        defaultZoom={stops.length > 0 ? 4 : 2}
        disableDefaultUI={true}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
        styles={darkMode ? [
          { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
          {
            featureType: 'administrative.locality',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#d59563' }]
          },
          {
            featureType: 'poi',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#d59563' }]
          },
          {
            featureType: 'poi.park',
            elementType: 'geometry',
            stylers: [{ color: '#263c3f' }]
          },
          {
            featureType: 'poi.park',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#6b9a76' }]
          },
          {
            featureType: 'road',
            elementType: 'geometry',
            stylers: [{ color: '#38414e' }]
          },
          {
            featureType: 'road',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#212a37' }]
          },
          {
            featureType: 'road',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#9ca5b3' }]
          },
          {
            featureType: 'road.highway',
            elementType: 'geometry',
            stylers: [{ color: '#746855' }]
          },
          {
            featureType: 'road.highway',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#1f2835' }]
          },
          {
            featureType: 'road.highway',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#f3d19c' }]
          },
          {
            featureType: 'transit',
            elementType: 'geometry',
            stylers: [{ color: '#2f3948' }]
          },
          {
            featureType: 'transit.station',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#d59563' }]
          },
          {
            featureType: 'water',
            elementType: 'geometry',
            stylers: [{ color: '#17263c' }]
          },
          {
            featureType: 'water',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#515c6d' }]
          },
          {
            featureType: 'water',
            elementType: 'labels.text.stroke',
            stylers: [{ color: '#17263c' }]
          }
        ] : []}
      >
        {stops.map((stop, index) => (
          <AdvancedMarker
            key={stop.id}
            position={{ lat: stop.lat, lng: stop.lng }}
            zIndex={index === activeIndex ? 20 : 10}
          >
            <div className="flex flex-col items-center">
              <div className={`
                relative w-14 h-14 rounded-full border-4 border-white dark:border-slate-800 shadow-2xl 
                overflow-hidden transition-all duration-500 transform
                ${index === activeIndex ? 'scale-125 ring-4 ring-blue-600/20 dark:ring-blue-400/20' : 'scale-100 grayscale-[0.3] hover:grayscale-0 hover:scale-110'}
              `}>
                <img 
                  src={stop.image} 
                  alt={stop.name} 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className={`
                mt-2 px-2 py-0.5 rounded shadow-sm text-[10px] font-bold text-center uppercase tracking-wider transition-colors
                ${index === activeIndex 
                  ? 'bg-blue-600 text-white ring-4 ring-blue-600/20 dark:ring-blue-400/20' 
                  : 'bg-white dark:bg-slate-900 dark:text-slate-200 text-slate-800'}
              `}>
                {index === activeIndex ? 'Current Stop' : stop.name.split(',')[0]}
              </div>
            </div>
          </AdvancedMarker>
        ))}

        {geoPhotos.map((photo) => (
          <AdvancedMarker
            key={photo.id}
            position={{ 
              lat: photo.mediaMetadata!.location!.latitude, 
              lng: photo.mediaMetadata!.location!.longitude 
            }}
            zIndex={5}
          >
            <div className="w-10 h-10 rounded-full border-2 border-white dark:border-slate-800 shadow-lg overflow-hidden transition-transform hover:scale-150 hover:z-50 cursor-zoom-in bg-slate-200 dark:bg-slate-700">
              <img 
                src={`${photo.baseUrl}=w100-h100-c`} 
                alt="Cloud Memory" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </AdvancedMarker>
        ))}
      </Map>

      {/* Zoom Controls */}
      <div className="absolute right-6 bottom-32 flex flex-col gap-2 z-[200]">
        <button 
          onClick={zoomIn}
          className="w-12 h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 dark:border-slate-700/50 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all pointer-events-auto"
          title="Zoom In"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4"/></svg>
        </button>
        <button 
          onClick={zoomOut}
          className="w-12 h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 dark:border-slate-700/50 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition-all pointer-events-auto"
          title="Zoom Out"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M20 12H4"/></svg>
        </button>
      </div>
    </div>
  );
}
