declare module "troika-three-text" {
  import { Material, Mesh, Object3DEventMap } from "three";

  export class Text extends Mesh {
    anchorX: string | number;
    anchorY: string | number;
    color: string | number;
    depthOffset: number;
    font?: string;
    fontSize: number;
    material: Material & {
      depthTest: boolean;
      depthWrite: boolean;
      toneMapped: boolean;
      transparent: boolean;
    };
    maxWidth: number;
    text: string;
    textAlign: "left" | "center" | "right" | "justify";
    sync(callback?: () => void): void;
    dispose(): void;
  }

  export default Text;
}
