// Phần tương tác của bài "vat-lieu", tải khi cần.
import MaterialBall from "../../hub/MaterialBall.tsx";

const NAMES = { color: "Base Color", metal: "Metalness", rough: "Specular Roughness", ior: "Index of Refraction", coat: "Coat", software: "Karma" };
export default function MaterialXDemo() {
  return <MaterialBall names={NAMES} />;
}
