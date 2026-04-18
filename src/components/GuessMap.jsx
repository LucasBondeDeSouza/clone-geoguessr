import { importLibrary } from "@googlemaps/js-api-loader";
import React, { useEffect, useRef, useState } from "react";

export default ({ onGuess, mode }) => {
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const containerRef = useRef(null);
  const mapObj = useRef(null);
  const markerObj = useRef(null);
  const dataLayer = useRef(null);
  const [guessLocation, setGuessLocation] = useState(null);
  const [selectedCountryName, setSelectedCountryName] = useState(null);
  const clickWasOnFeature = useRef(false);

  useEffect(() => {
    const initMap = async () => {
      try {
        const mapsLib = await importLibrary("maps");
        const markerLib = await importLibrary("marker");

        const { Map, Data } = mapsLib;
        const MarkerClass = markerLib.Marker || window.google.maps.Marker;
        const AnimationClass = markerLib.Animation || window.google.maps.Animation;
        const SymbolPathClass = markerLib.SymbolPath || window.google.maps.SymbolPath;

        if (mapObj.current) return;

        mapObj.current = new Map(containerRef.current, {
          center: { lat: 20, lng: 0 },
          zoom: 1,
          disableDefaultUI: true,
          zoomControl: false,
          backgroundColor: "#05070a",
          styles: [
            { "elementType": "geometry", "stylers": [{ "color": "#111827" }] },
            { "elementType": "labels.text.fill", "stylers": [{ "color": "#6b7280" }] },
            { "elementType": "labels.text.stroke", "stylers": [{ "color": "#030712" }] },
            { "featureType": "administrative.country", "elementType": "geometry.stroke", "stylers": [{ "color": "#1f2937" }, { "weight": 1 }] },
            { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#020617" }] }
          ],
        });

        // Initialize Data Layer - This is the key to identifying countries WITHOUT the Geocoding API
        dataLayer.current = new Data();
        dataLayer.current.setMap(mapObj.current);

        // Load World GeoJSON (110m resolution for performance)
        dataLayer.current.loadGeoJson(
          "https://raw.githubusercontent.com/datasets/geo-boundaries-world-110m/master/countries.geojson"
        );

        // Style the Data Layer
        const updateDataStyle = () => {
          dataLayer.current.setStyle((feature) => {
            const name = feature.getProperty('name') || feature.getProperty('admin');
            const isSelected = name === selectedCountryName;
            return {
              fillColor: isSelected ? "#6366f1" : "transparent",
              fillOpacity: isSelected ? 0.6 : 0, // Increased opacity
              strokeWeight: isSelected ? 2 : 0,
              strokeColor: "#ffffff",
              cursor: 'pointer', // Better cursor for countries
              visible: true
            };
          });
        };
        
        updateDataStyle();

        // The Data Layer captures clicks on countries
        dataLayer.current.addListener("click", (event) => {
          clickWasOnFeature.current = true;
          setTimeout(() => { clickWasOnFeature.current = false; }, 100);

          const clickedLocation = event.latLng;
          const feature = event.feature;
          const countryName = feature.getProperty('name') || feature.getProperty('admin');

          setGuessLocation(clickedLocation);

          if (modeRef.current === "country") {
            setSelectedCountryName(countryName);
            // Ensure no marker is visible in country mode
            if (markerObj.current) {
              markerObj.current.setMap(null);
              markerObj.current = null;
            }
          } else {
            setSelectedCountryName(null);
            placeMarker(clickedLocation, MarkerClass, AnimationClass, SymbolPathClass);
          }
        });

        // Also listen to map clicks for water/unmapped areas
        mapObj.current.addListener("click", (e) => {
          // If the click was already handled by the data layer, do nothing here
          if (clickWasOnFeature.current) return;

          const clickedLocation = e.latLng;
          setGuessLocation(clickedLocation);

          if (modeRef.current === "country") {
            setSelectedCountryName(null);
            if (markerObj.current) {
              markerObj.current.setMap(null);
              markerObj.current = null;
            }
          } else {
            placeMarker(clickedLocation, MarkerClass, AnimationClass, SymbolPathClass);
            setSelectedCountryName(null);
          }
        });

      } catch (err) {
        console.error("Error loading Guess Map", err);
      }
    };

    initMap();
  }, []); // Run once

  // Keep track of mode and onGuess with refs for use in listeners
  const modeRef = useRef(mode);
  const onGuessRef = useRef(onGuess);

  useEffect(() => {
    onGuessRef.current = onGuess;
  }, [onGuess]);

  useEffect(() => {
    modeRef.current = mode;
    // Clear selection when mode changes
    setGuessLocation(null);
    setSelectedCountryName(null);
    if (markerObj.current) {
      markerObj.current.setMap(null);
      markerObj.current = null;
    }
  }, [mode]);

  // Re-apply style whenever selectedCountryName changes to update the highlight
  useEffect(() => {
    if (dataLayer.current) {
      dataLayer.current.setStyle((feature) => {
        const name = feature.getProperty('name') || feature.getProperty('admin');
        const isSelected = name === selectedCountryName;
        return {
          fillColor: isSelected ? "#6366f1" : "transparent",
          fillOpacity: isSelected ? 0.5 : 0,
          strokeWeight: isSelected ? 2 : 0.5, // Subtle border even when not selected
          strokeColor: isSelected ? "#ffffff" : "#312e81",
          cursor: 'pointer'
        };
      });
    }
  }, [selectedCountryName]);

  const placeMarker = (location, Marker, Animation, SymbolPath) => {
    try {
      if (markerObj.current) {
        markerObj.current.setPosition(location);
      } else if (Marker) {
        markerObj.current = new Marker({
          position: location,
          map: mapObj.current,
          animation: Animation ? Animation.DROP : null,
          icon: SymbolPath ? {
            path: SymbolPath.BACKWARD_CLOSED_ARROW,
            scale: modeRef.current === "pinpoint" ? 6 : 4,
            fillColor: "#6366f1",
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
          } : null
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleConfirm = () => {
    if (guessLocation && onGuessRef.current) {
      onGuessRef.current(guessLocation);
    }
  };

  return (
    <div
      className={`absolute bottom-6 right-6 z-40 transition-all duration-500 ease-out origin-bottom-right shadow-2xl overflow-hidden ${isMapExpanded
        ? 'w-[600px] max-w-[92vw] h-[650px] max-h-[85vh]'
        : 'w-[180px] aspect-square cursor-pointer'
        }`}
      onMouseEnter={() => setIsMapExpanded(true)}
      onMouseLeave={() => setIsMapExpanded(false)}
      onClick={() => setIsMapExpanded(true)}
    >
      <div className="flex flex-col w-full h-full bg-[#0a0d14]/90 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
        {/* Map Area */}
        <div className="relative flex-1 group min-h-0">
          <div ref={containerRef} className="w-full h-full grayscale-[0.5] hover:grayscale-0 transition-all duration-700" />
          <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_80px_rgba(0,0,0,0.6)]" />
        </div>

        {/* Button & Info Area */}
        <div className="p-4 bg-black/40 border-t border-white/5 flex flex-col items-center gap-3">
          {mode === "country" && guessLocation && (
            <div className="bg-indigo-600/20 px-4 py-1.5 rounded-full border border-indigo-500/30 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                <span className="text-[11px] font-black text-white uppercase tracking-tight">{selectedCountryName || "Mar clicado"}</span>
              </div>
            </div>
          )}

          <button
            onClick={handleConfirm}
            disabled={!guessLocation}
            className={`w-full py-3 rounded-xl font-black uppercase tracking-[0.2em] text-[10px] transition-all flex items-center justify-center gap-2 shadow-lg ${guessLocation
              ? "bg-white text-slate-950 hover:bg-slate-200 hover:scale-[1.02] active:scale-95"
              : "bg-white/5 text-white/20 cursor-not-allowed"
              }`}
          >
            Confirmar Palpite
          </button>
        </div>
      </div>
    </div>
  )
}