import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, MapPin, Navigation, Trophy, ArrowRight, Target, Map as MapIcon } from "lucide-react";
import StreetView from "../components/StreetView";
import GuessMap from "../components/GuessMap";
import ResultView from "../components/ResultView";
import { importLibrary } from "@googlemaps/js-api-loader";

export default function BaseGame({ mode, onExit }) {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [gameResult, setGameResult] = useState(null);
  const [showGuessMap, setShowGuessMap] = useState(true);
  const [totalScore, setTotalScore] = useState(0);

  const streetViewRef = useRef(null);
  const geometryLib = useRef(null);
  const geocoder = useRef(null);

  useEffect(() => {
    const initLibs = async () => {
      try {
        geometryLib.current = await importLibrary("geometry");
        const { Geocoder } = await importLibrary("geocoding");
        geocoder.current = new Geocoder();
      } catch (err) {
        console.error("Error loading libraries", err);
      }
    };
    initLibs();
  }, []);

  const handleNextRound = () => {
    setGameResult(null);
    setShowGuessMap(true);
    if (streetViewRef.current) {
      streetViewRef.current.findNew();
    }
  };

  const getCountryFromLocation = async (latLng) => {
    if (!geocoder.current) return "Serviço Indisponível";
    try {
      const response = await geocoder.current.geocode({ location: latLng });
      const countryComponent = response.results
        .flatMap(r => r.address_components)
        .find(c => c.types.includes("country"));
      return countryComponent ? countryComponent.long_name : "Desconhecido";
    } catch (e) {
      console.warn("Geocoding API failed. Please enable 'Geocoding API' in your Google Cloud Console.", e);
      return "Erro de API (Ver Console)";
    }
  };

  const handleGuess = async (guessLatLng) => {
    if (!currentLocation || !geometryLib.current) return;

    const { spherical } = geometryLib.current;
    const actual = currentLocation.latLng;
    const distanceInMeters = spherical.computeDistanceBetween(actual, guessLatLng);
    const distanceKm = distanceInMeters / 1000;

    let points = 0;
    let extraInfo = null;

    if (mode === "pinpoint") {
      points = Math.round(5000 * Math.exp(-distanceKm / 2000));
    } else {
      // Country Mode
      const [actualCountry, guessCountry] = await Promise.all([
        getCountryFromLocation(actual),
        getCountryFromLocation(guessLatLng)
      ]);

      if (actualCountry === guessCountry && actualCountry !== "Desconhecido") {
        points = 5000;
        extraInfo = `Você acertou! O país é ${actualCountry}.`;
      } else {
        points = 0;
        extraInfo = `Errou! Você marcou ${guessCountry}, mas o local real é ${actualCountry}.`;
      }
    }

    setGameResult({
      distance: distanceKm.toFixed(2),
      points,
      actual,
      guess: guessLatLng,
      mode: mode,
      info: extraInfo
    });

    setTotalScore(prev => prev + points);
    setShowGuessMap(false);
  }

  return (
    <div className="h-screen w-screen bg-[#07090e] text-slate-200 font-sans selection:bg-indigo-500/30 overflow-hidden relative">
      <AnimatePresence mode="wait">
        <motion.div
          key="game-play-main"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="w-full h-full relative"
        >
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
          </div>

          <AnimatePresence>
            {!gameResult ? (
              <motion.div
                key="game-play"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="relative z-10 w-full h-full"
              >
                <section className="absolute inset-0 z-0">
                  <StreetView
                    ref={streetViewRef}
                    onLocationFound={setCurrentLocation}
                  />
                </section>

                <div className="absolute top-6 left-6 z-30 pointer-events-none flex flex-col sm:flex-row gap-3">
                  <div
                    className="flex items-center gap-4 bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-2xl pointer-events-auto shadow-2xl cursor-pointer hover:bg-black/80 transition-all border-b-2 border-b-indigo-500/50"
                    onClick={onExit}
                  >
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                      <Globe className="text-white w-6 h-6" />
                    </div>
                    <div>
                      <h1 className="text-lg font-black tracking-tighter text-white leading-none">TerraExplorer</h1>
                      <p className="text-[8px] uppercase tracking-[0.2em] text-indigo-400 font-bold mt-1">Sair do Jogo</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-black/60 backdrop-blur-xl px-5 py-3 rounded-2xl border border-white/10 shadow-2xl pointer-events-auto">
                    <div className={`p-1 rounded-md ${mode === 'pinpoint' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-amber-500/20 text-amber-400'}`}>
                      {mode === 'pinpoint' ? <Target size={14} /> : <MapIcon size={14} />}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[8px] text-slate-500 uppercase font-black leading-none mb-1">Score Total</span>
                      <span className="text-lg font-black text-white leading-none tabular-nums">{totalScore.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <GuessMap onGuess={handleGuess} mode={mode} />
              </motion.div>
            ) : (
              <ResultView
                result={gameResult}
                onNext={handleNextRound}
              />
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{
        __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
}
