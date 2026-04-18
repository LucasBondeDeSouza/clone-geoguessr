import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from "react";
import { importLibrary } from "@googlemaps/js-api-loader";

// Simplified zones with higher coverage for testing
const COVERAGE_ZONES = [
  { name: "Brasil", minLat: -30, maxLat: 5, minLng: -70, maxLng: -35 },
  { name: "Europa Central", minLat: 45, maxLat: 55, minLng: 5, maxLng: 20 },
  { name: "EUA Nordeste", minLat: 35, maxLat: 45, minLng: -85, maxLng: -70 }
];

const StreetView = forwardRef(({ onLocationFound }, ref) => {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const panoramaRef = useRef(null);
  const serviceRef = useRef(null);
  const constantsRef = useRef(null);

  useImperativeHandle(ref, () => ({
    findNew: findRandomLocation
  }));

  useEffect(() => {
    let isMounted = true;

    async function init() {
      setLoading(true);
      try {
        const lib = await importLibrary("streetView");
        if (!isMounted) return;

        constantsRef.current = lib;
        serviceRef.current = new lib.StreetViewService();
        panoramaRef.current = new lib.StreetViewPanorama(containerRef.current, {
          addressControl: false,
          showRoadLabels: false,
          zoomControl: true,
          panControl: true
        });

        await findRandomLocation();
      } catch (err) {
        console.error("StreetView init error:", err);
        if (isMounted) setError("Falha ao carregar Street View.");
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    init();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (panoramaRef.current && window.google && window.google.maps) {
        window.google.maps.event.trigger(panoramaRef.current, 'resize');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  async function findRandomLocation() {
    if (!serviceRef.current || !constantsRef.current) return;

    setLoading(true);
    setError(null);

    let attempts = 0;
    while (attempts < 20) {
      attempts++;
      const zone = COVERAGE_ZONES[Math.floor(Math.random() * COVERAGE_ZONES.length)];
      const lat = Math.random() * (zone.maxLat - zone.minLat) + zone.minLat;
      const lng = Math.random() * (zone.maxLng - zone.minLng) + zone.minLng;

      try {
        const result = await new Promise((resolve, reject) => {
          serviceRef.current.getPanorama({
            location: { lat, lng },
            radius: 100000,
            source: constantsRef.current.StreetViewSource.OUTDOOR
          }, (data, status) => {
            if (status === constantsRef.current.StreetViewStatus.OK) resolve(data);
            else reject(status);
          });
        });

        if (result && panoramaRef.current) {
          const location = result.location.latLng;
          
          // Use setOptions with both pano and position for maximum compatibility
          panoramaRef.current.setOptions({
            position: location,
            visible: true
          });

          // Trigger resize to ensure canvas fills container
          setTimeout(() => {
            if (window.google && window.google.maps) {
              window.google.maps.event.trigger(panoramaRef.current, 'resize');
            }
          }, 100);

          if (onLocationFound) onLocationFound(result.location);
          setLoading(false);
          return;
        }
      } catch (e) { /* retry */ }
    }

    setError("Clique em 'Próximo Local' para tentar novamente.");
    setLoading(false);
  }

  return (
    <div className="relative w-full h-full bg-slate-900 overflow-hidden shadow-2xl">
      <div ref={containerRef} className="w-full h-full" />
      
      {loading && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="mt-4 text-white font-bold tracking-widest uppercase text-xs">Teletransportando...</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 p-8 text-center">
          <p className="text-white mb-6 underline decoration-red-500">{error}</p>
          <button 
            onClick={findRandomLocation}
            className="px-6 py-3 bg-indigo-600 rounded-xl text-white font-bold"
          >
            Tentar Novamente
          </button>
        </div>
      )}
    </div>
  );
});

export default StreetView;