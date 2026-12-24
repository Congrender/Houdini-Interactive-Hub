// Phần tương tác của bài "keyframe", tải khi cần.
import MotionCurve from "../../hub/MotionCurve.tsx";
import { tr } from "../lib/i18n.js";

export default function CurveDemo() {
  return <MotionCurve names={{ linear: "Linear", smooth: tr("Bezier, tay nắm ngang", "Bezier, level handles"), hold: "Constant", fps: 24, software: "Houdini" }} />;
}
