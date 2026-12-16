import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import type { SiteSettings } from '../types';

interface ShowroomMapProps {
  settings: SiteSettings;
}

const MarkerWithInfo: React.FC<{
  position: { lat: number; lng: number };
  settings: SiteSettings;
}> = ({ position, settings }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(true);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={settings.companyName}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Pin background="#0B1B36" borderColor="#C89D48" glyphColor="#DFBD76" scale={1.25} />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setOpen(false)}>
          <div className="p-1 text-[#0B1B36]">
            <p className="font-semibold text-sm">{settings.companyName}</p>
            <p className="text-xs text-slate-600 mt-0.5">{settings.mapAddressLabel}</p>
            <p className="text-xs font-mono text-slate-700 mt-1.5">
              {settings.phone1} · {settings.phone2}
            </p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${position.lat},${position.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#0B1B36] underline"
            >
              Ouvrir dans Google Maps
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const ShowroomMap: React.FC<ShowroomMapProps> = ({ settings }) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const lat = Number.parseFloat(settings.mapLat) || 12.6606;
  const lng = Number.parseFloat(settings.mapLng) || -7.9163;
  const zoom = Number.parseInt(settings.mapZoom, 10) || 15;
  const position = { lat, lng };
  const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  if (!apiKey.trim()) {
    return (
      <div className="w-full h-[380px] md:h-[440px] rounded-xl border border-slate-200 bg-[#0B1B36] text-white p-8 flex flex-col justify-between">
        <div>
          <p className="text-xs text-[#DFBD76] tracking-wide">Localisation Showroom</p>
          <h3 className="font-display text-2xl font-semibold mt-1">
            {settings.companyName} — {settings.location}
          </h3>
          <p className="text-sm text-slate-300 mt-2 max-w-md">{settings.mapAddressLabel}</p>
          <p className="text-xs font-mono text-slate-400 mt-3 tabular-nums">
            GPS : {lat.toFixed(5)}, {lng.toFixed(5)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={mapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C89D48] text-[#061022] text-sm font-semibold hover:bg-[#DFBD76] transition-colors"
          >
            <MapPin className="w-4 h-4" />
            <span>Ouvrir sur Google Maps</span>
          </a>
          <a
            href={`tel:${settings.phone1.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors"
          >
            <Phone className="w-4 h-4 text-[#DFBD76]" />
            <span>{settings.phone1}</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[380px] md:h-[440px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      <APIProvider apiKey={apiKey} libraries={['marker']} language="fr" region="ML">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={position}
          center={position}
          defaultZoom={zoom}
          zoom={zoom}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <MarkerWithInfo position={position} settings={settings} />
        </GoogleMap>
      </APIProvider>

      <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-sm bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-4 py-3 shadow-sm flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#0B1B36] truncate">{settings.companyName}</p>
          <p className="text-xs text-slate-600 truncate">{settings.mapAddressLabel}</p>
        </div>
        <a
          href={mapsDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B1B36] text-white text-xs font-medium hover:bg-[#13294E] shrink-0 whitespace-nowrap"
        >
          <span>Itinéraire</span>
          <ExternalLink className="w-3.5 h-3.5 text-[#DFBD76]" />
        </a>
      </div>
    </div>
  );
};
