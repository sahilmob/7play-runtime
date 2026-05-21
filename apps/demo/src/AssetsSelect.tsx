import orbModelUrl from "./assets/models/orb.glb?url";
import pedestalModelUrl from "./assets/models/pedestal.glb?url";
import burpSoundUrl from "./assets/sound/burp.mp3";
import whiteoutCampModelUrl from "./assets/whiteout/camp/building_lumbermill_green.gltf?url";
import whiteoutLumberModelUrl from "./assets/whiteout/camp/resource_lumber.gltf?url";
import whiteoutWorkerClipsUrl from "./assets/whiteout/animation/UAL1_Standard.glb?url";
import whiteoutTreeStumpModelUrl from "./assets/whiteout/nature/Tree_Bare_1_A_Color1.gltf?url";
import whiteoutTreeModelUrl from "./assets/whiteout/nature/Tree_4_A_Color1.gltf?url";
import whiteoutWorkerModelUrl from "./assets/whiteout/worker/Superhero_Male_FullBody.gltf?url";
import { useState } from "react";

type DemoAsset = {
  kind: "sound" | "model";
  name: string;
  src: string;
};

const demoAssets: DemoAsset[] = [
  {
    kind: "model",
    name: "orb",
    src: orbModelUrl,
  },
  {
    kind: "model",
    name: "pedestal",
    src: pedestalModelUrl,
  },
  {
    kind: "sound",
    name: "collect",
    src: burpSoundUrl,
  },
  {
    kind: "model",
    name: "worker",
    src: whiteoutWorkerModelUrl,
  },
  {
    kind: "model",
    name: "workerClips",
    src: whiteoutWorkerClipsUrl,
  },
  {
    kind: "model",
    name: "tree",
    src: whiteoutTreeModelUrl,
  },
  {
    kind: "model",
    name: "treeStump",
    src: whiteoutTreeStumpModelUrl,
  },
  {
    kind: "model",
    name: "camp",
    src: whiteoutCampModelUrl,
  },
  {
    kind: "model",
    name: "lumber",
    src: whiteoutLumberModelUrl,
  },
];

const modelAssets = demoAssets.filter((asset) => asset.kind === "model");
const soundAssets = demoAssets.filter((asset) => asset.kind === "sound");

const copyText = async (text: string) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "absolute";
  textarea.style.left = "-9999px";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
};

const AssetsSelect = () => {
  const [assetPickerValue, setAssetPickerValue] = useState("");
  const [assetStatus, setAssetStatus] = useState("Pick an asset to copy source");

  const handleAssetSelect = (value: string) => {
    setAssetPickerValue(value);

    if (!value) {
      return;
    }

    const asset = demoAssets.find((candidate) => `${candidate.kind}:${candidate.name}` === value);

    if (!asset) {
      setAssetStatus("Asset not found");
      setAssetPickerValue("");
      return;
    }

    const clipboardValue =
      asset.kind === "model"
        ? `const models = {\n  ${asset.name}: "${asset.src}",\n};`
        : `const sounds = {\n  ${asset.name}: "${asset.src}",\n};`;

    void copyText(clipboardValue)
      .then(() => {
        setAssetStatus(`Copied ${asset.kind} "${asset.name}"`);
      })
      .catch((copyError) => {
        setAssetStatus(copyError instanceof Error ? copyError.message : "Copy failed");
      })
      .finally(() => {
        setAssetPickerValue("");
      });
  };

  return (
    <>
      <select
        aria-label="Copy asset source"
        onChange={(e) => handleAssetSelect(e.target.value)}
        value={assetPickerValue}
      >
        <option value="">Copy asset source...</option>
        <optgroup label="Models">
          {modelAssets.map((asset) => (
            <option key={`${asset.kind}:${asset.name}`} value={`${asset.kind}:${asset.name}`}>
              {asset.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Sounds">
          {soundAssets.map((asset) => (
            <option key={`${asset.kind}:${asset.name}`} value={`${asset.kind}:${asset.name}`}>
              {asset.name}
            </option>
          ))}
        </optgroup>
      </select>
      <p role="status">{assetStatus}</p>
    </>
  );
};

export default AssetsSelect;
