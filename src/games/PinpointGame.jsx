import React from "react";
import BaseGame from "./BaseGame";

export default function PinpointGame({ onExit }) {
  return <BaseGame mode="pinpoint" onExit={onExit} />;
}
