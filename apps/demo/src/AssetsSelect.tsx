import beanSpriteUrl from "./assets/sprites/bean.png";
import beanVoiceUrl from "./assets/sound/bean_voice.wav";
import burpSoundUrl from "./assets/sound/burp.mp3";
import markVoiceUrl from "./assets/sound/mark_voice.wav";
import { useState } from "react";

type DemoAsset = {
  kind: "sound" | "sprite";
  name: string;
  src: string;
};

const demoAssets: DemoAsset[] = [
  {
    kind: "sprite",
    name: "bean",
    src: beanSpriteUrl,
  },
  {
    kind: "sound",
    name: "beanVoice",
    src: beanVoiceUrl,
  },
  {
    kind: "sound",
    name: "burp",
    src: burpSoundUrl,
  },
  {
    kind: "sound",
    name: "markVoice",
    src: markVoiceUrl,
  },
];

const spriteAssets = demoAssets.filter((asset) => asset.kind === "sprite");
const soundAssets = demoAssets.filter((asset) => asset.kind === "sound");

const createAssetId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `asset-${Math.random().toString(36).slice(2, 10)}`;
};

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
  const [assetStatus, setAssetStatus] = useState("Pick an asset to copy JSON");

  const handleAssetSelect = (value: string) => {
    setAssetPickerValue(value);

    if (!value) {
      return;
    }

    const asset = demoAssets.find(
      (candidate) => `${candidate.kind}:${candidate.name}` === value,
    );

    if (!asset) {
      setAssetStatus("Asset not found");
      setAssetPickerValue("");
      return;
    }

    const clipboardValue = JSON.stringify(
      {
        id: createAssetId(),
        name: asset.name,
        src: asset.src,
      },
      null,
      2,
    );

    void copyText(clipboardValue)
      .then(() => {
        setAssetStatus(`Copied ${asset.kind} "${asset.name}"`);
      })
      .catch((copyError) => {
        setAssetStatus(
          copyError instanceof Error ? copyError.message : "Copy failed",
        );
      })
      .finally(() => {
        setAssetPickerValue("");
      });
  };

  return (
    <>
      <select
        aria-label="Copy asset JSON"
        onChange={(e) => handleAssetSelect(e.target.value)}
        value={assetPickerValue}
      >
        <option value="">Copy asset JSON...</option>
        <optgroup label="Sprites">
          {spriteAssets.map((asset) => (
            <option
              key={`${asset.kind}:${asset.name}`}
              value={`${asset.kind}:${asset.name}`}
            >
              {asset.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Sounds">
          {soundAssets.map((asset) => (
            <option
              key={`${asset.kind}:${asset.name}`}
              value={`${asset.kind}:${asset.name}`}
            >
              {asset.name}
            </option>
          ))}
        </optgroup>
      </select>
    </>
  );
};

export default AssetsSelect;
