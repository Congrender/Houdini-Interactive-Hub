// Hai phần tương tác của bài "solaris-karma": đèn chính (Light LOP) và ánh sáng môi trường (Dome Light LOP).
import LampShadow from "../../hub/LampShadow.tsx";
import SkyLight from "../../hub/SkyLight.tsx";
import { tr } from "../lib/i18n.js";

const exposure = { label: "Exposure", unit: "", min: -4, max: 4, step: 0.5, start: 0 };
const radius = { label: "Radius", unit: " m", min: 0, max: 1, step: 0.05, start: 0.1 };
const LAMP = {
  types: { point: "Sphere", sun: "Distant", spot: "Sphere + Spotlight", area: "Rectangle" },
  size: {
    point: radius,
    spot: radius,
    sun: { label: "Angle", unit: "°", min: 0, max: 30, step: 0.5, start: 0.5 },
    area: { label: "Width / Height", unit: " m", min: 0.1, max: 2, step: 0.1, start: 0.5 },
  },
  power: { point: exposure, sun: exposure, spot: exposure, area: exposure },
  stops: true,
  normalize: "Normalize Power",
  cone: "Cone Angle",
  softness: "Softness",
  software: "Karma",
};
const dome = () => ({
  rotate: "Rotate Y",
  power: exposure,
  stops: true,
  background: { label: "Render Light Geometry", shown: tr("Bật", "On"), hidden: tr("Tắt", "Off") },
  software: "Karma",
});

export default function SolarisDemo() {
  return <>
    <h3 className="font-semibold mt-2">{tr("Đèn chính: Light LOP", "Key light: Light LOP")}</h3>
    <LampShadow names={LAMP} start="area" />
    <h3 className="font-semibold mt-8">{tr("Ánh sáng môi trường: Dome Light LOP", "Environment light: Dome Light LOP")}</h3>
    <SkyLight names={dome()} />
  </>;
}
