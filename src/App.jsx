import React, { useState } from "react";
import { setOptions } from "@googlemaps/js-api-loader";
import PinpointGame from "./games/PinpointGame";
import CountryGame from "./games/CountryGame";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

// Initialize Google Maps API once
setOptions({
  key: GOOGLE_MAPS_API_KEY,
  version: "weekly"
});

export default () => {
  const [gameStatus, setGameStatus] = useState("pinpoint"); // 'home' | 'pinpoint' | 'country'

  const handleExit = () => setGameStatus("home");

  if (gameStatus === "pinpoint") {
    return <PinpointGame onExit={handleExit} />;
  }

  if (gameStatus === "country") {
    return <CountryGame onExit={handleExit} />;
  }

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-slate-900 gap-4">
      <button
        className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors"
        onClick={() => setGameStatus("pinpoint")}
      >
        Local Exato
      </button>
      <button
        className="px-8 py-4 bg-amber-600 text-white rounded-xl font-bold hover:bg-amber-700 transition-colors"
        onClick={() => setGameStatus("country")}
      >
        Apenas o País
      </button>
    </div>
  );
};