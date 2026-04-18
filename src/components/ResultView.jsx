import React, { useEffect, useRef } from "react";
import { importLibrary } from "@googlemaps/js-api-loader";
import { motion } from "framer-motion";
import { ArrowRight, Trophy, MapPin, Navigation } from "lucide-react";

export default ({ result, onNext }) => {
  const mapRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const initResultMap = async () => {
      try {
        const mapsLib = await importLibrary("maps");
        const coreLib = await importLibrary("core");
        const markerLib = await importLibrary("marker");

        const { Map, Polyline } = mapsLib;
        const LatLngBoundsClass = coreLib.LatLngBounds || window.google.maps.LatLngBounds;
        const MarkerClass = markerLib.Marker || window.google.maps.Marker;

        if (!Map || !LatLngBoundsClass || !MarkerClass) {
          throw new Error("Essential Maps classes not loaded");
        }

        const maps = new Map(containerRef.current, {
          center: result.actual,
          zoom: 2,
          disableDefaultUI: true,
          backgroundColor: "#0a0d14",
          styles: [
            { "elementType": "geometry", "stylers": [{ "color": "#1d2c4d" }] },
            { "elementType": "labels.text.fill", "stylers": [{ "color": "#8ec3b9" }] },
            { "elementType": "labels.text.stroke", "stylers": [{ "color": "#1a3646" }] },
            { "featureType": "administrative.country", "elementType": "geometry.stroke", "stylers": [{ "color": "#4b6878" }] },
            { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#0e1626" }] }
          ]
        });

        // Guess Marker (Person Icon Style)
        new MarkerClass({
          position: result.guess,
          map: maps,
          icon: {
            path: "M12,2C6.48,2,2,6.48,2,12s4.48,10,10,10s10-4.48,10-10S17.52,2,12,2z M12,6c1.93,0,3.5,1.57,3.5,3.5S13.93,13,12,13 s-3.5-1.57-3.5-3.5S10.07,6,12,6z M12,20c-2.03,0-4.43-0.82-6.14-2.27c1.71-1.61,4.18-2.23,6.14-2.23s4.43,0.62,6.14,2.23 C16.43,19.18,14.03,20,12,20z",
            scale: 1.8,
            fillColor: "#6366f1",
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#ffffff",
            anchor: new window.google.maps.Point(12, 12)
          },
        });

        // Actual Location Marker (Flag Icon Style)
        new MarkerClass({
          position: result.actual,
          map: maps,
          icon: {
            path: "M12,2C6.47,2,2,6.47,2,12c0,5.53,4.47,10,10,10s10-4.47,10-10C22,6.47,17.53,2,12,2z M14.5,14.2l-0.3-0.6H17v-6h-3.4 l-0.3-0.6H9v7.2h2.2V17h1.1v-2.8H14.5z",
            scale: 1.8,
            fillColor: "#fbbf24",
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: "#000000",
            anchor: new window.google.maps.Point(12, 12)
          },
        });

        // Connection Line (Straight and Dashed)
        new Polyline({
          path: [result.guess, result.actual],
          geodesic: false,
          strokeColor: "#ffffff",
          strokeOpacity: 0,
          strokeWeight: 2,
          map: maps,
          icons: [{
            icon: {
              path: "M 0,-1 0,1",
              strokeOpacity: 0.8,
              scale: 2,
              strokeColor: "#ffffff"
            },
            offset: "0",
            repeat: "10px"
          }]
        });

        // Fit bounds to show both points
        const bounds = new LatLngBoundsClass();
        bounds.extend(result.guess);
        bounds.extend(result.actual);
        maps.fitBounds(bounds, { top: 100, bottom: 150, left: 100, right: 100 });

      } catch (err) {
        console.error("Error loading result map:", err);
      }
    };

    initResultMap();
  }, [result]);

  return (
    <div className="fixed inset-0 z-[100] bg-[#07090e] flex flex-col">
      {/* Result Map Background */}
      <div ref={containerRef} className="flex-1 w-full h-full" />

      {/* Footer Interface */}
      <div className="min-h-[140px] md:h-28 bg-[#0a0d14]/95 backdrop-blur-3xl border-t border-white/10 relative z-10 flex flex-col md:flex-row items-center justify-between px-6 py-6 md:py-0 md:px-24 gap-6 md:gap-0">
        
        {/* Distance and Info */}
        <div className="flex flex-col items-center flex-1 order-2 md:order-1">
          {result.info ? (
            <div className="text-center px-4">
              <h2 className={`text-xl md:text-2xl font-black tracking-tight mb-1 ${result.points > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {result.points > 0 ? "ACERTOU!" : "ERROU!"}
              </h2>
              <p className="text-[9px] md:text-[10px] text-white opacity-60 uppercase font-bold tracking-widest max-w-[250px]">
                {result.info}
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-2xl md:text-4xl font-black text-white tracking-tighter shadow-indigo-500/20 drop-shadow-lg">
                {parseFloat(result.distance).toLocaleString('pt-BR')} km
              </h2>
              <p className="text-[9px] md:text-[10px] text-indigo-400 font-bold uppercase tracking-[0.2em] mt-1">
                DISTÂNCIA DO LOCAL
              </p>
            </>
          )}
        </div>

        {/* Next Button Container */}
        <div className="flex flex-col items-center gap-2 flex-1 order-1 md:order-2 w-full md:w-auto">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={onNext}
            className="w-full md:w-auto px-10 md:px-14 py-3 md:py-4 bg-[#8cc63f] hover:bg-[#a2d149] rounded-full flex items-center justify-center gap-3 text-white font-black text-lg md:text-2xl shadow-[0_4px_20px_rgba(140,198,63,0.4)] transition-all"
          >
            PRÓXIMO
            <ArrowRight size={20} className="md:w-6 md:h-6" />
          </motion.button>
          <div className="hidden md:flex text-[9px] text-white/30 font-bold uppercase tracking-widest px-4 py-1.5 rounded-full border border-white/5 bg-black/20">
            CLIQUE EM <span className="text-white">SPACE</span> PARA CONTINUAR
          </div>
        </div>

        {/* Score Info */}
        <div className="flex flex-col items-center flex-1 order-3">
          <h2 className="text-2xl md:text-4xl font-black text-[#f7931e] drop-shadow-lg leading-none">
            {result.points}
          </h2>
          <p className="text-[9px] md:text-[10px] text-[#f7931e]/70 font-bold uppercase tracking-[0.2em] mt-1">
            PONTOS OBTIDOS
          </p>
        </div>
      </div>

      {/* Space key listener overlay (invisible) */}
      <button 
        autoFocus
        onKeyDown={(e) => { if (e.code === "Space") onNext(); }}
        className="fixed inset-0 opacity-0 pointer-events-none"
      />
    </div>
  );
};
