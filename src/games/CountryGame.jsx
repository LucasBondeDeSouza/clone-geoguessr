import React from "react";
import BaseGame from "./BaseGame";

export default function CountryGame({ onExit }) {
  return <BaseGame mode="country" onExit={onExit} />;
}
