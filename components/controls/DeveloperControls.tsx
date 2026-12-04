'use client';
import { useState } from 'react';
import { appearance, type Appearance } from '@/lib/configuration/defaults';
import { defaults, type MovementConfig } from '@/lib/movement/engine.mjs';
type Props = {
  config: Appearance;
  setConfig: React.Dispatch<React.SetStateAction<Appearance>>;
  movementConfig: MovementConfig;
  setMovementConfig: React.Dispatch<React.SetStateAction<MovementConfig>>;
  inspection: string;
  setInspection: (s: string) => void;
  original: boolean;
  setOriginal: (b: boolean) => void;
};
const sections: Record<string, Array<[keyof Appearance, string, number, number, number]>> = {
  Character: [
    ['scale', 'Scale', 0.4, 1.8, 0.01],
    ['positionX', 'Horizontal position', -1, 1, 0.01],
    ['positionY', 'Vertical position', -0.5, 0.5, 0.01],
    ['orientation', 'Default orientation', -3.14, 3.14, 0.02],
    ['rotationSpeed', 'Turning speed', 1, 15, 0.1],
    ['playback', 'Playback speed', 0.2, 2, 0.05],
    ['crossfade', 'Crossfade seconds', 0.05, 1, 0.05],
  ],
  Camera: [
    ['cameraDistance', 'Distance', 2, 10, 0.1],
    ['cameraHeight', 'Height', 0.2, 3, 0.05],
    ['fov', 'Field of view', 15, 60, 1],
  ],
  Lighting: [
    ['ambient', 'Ambient', 0, 4, 0.1],
    ['directional', 'Key light', 0, 6, 0.1],
    ['lightX', 'Light X', -8, 8, 0.1],
    ['lightY', 'Light Y', 0, 10, 0.1],
    ['lightZ', 'Light Z', -8, 8, 0.1],
    ['environment', 'Sky fill', 0, 3, 0.1],
    ['shadow', 'Contact shadow', 0, 0.6, 0.01],
    ['exposure', 'Exposure', 0.4, 2, 0.05],
  ],
  Gallery: [
    ['galleryScale', 'Image dimensions', 0.5, 1.5, 0.05],
    ['spacing', 'Spacing', 30, 300, 5],
    ['curvature', 'Curvature', 0, 5, 0.1],
    ['depth', 'Depth', 0, 1200, 20],
    ['vertical', 'Vertical offsets', 0, 1.5, 0.1],
    ['gallerySpeed', 'Movement speed', 0.2, 2, 0.05],
  ],
  Background: [
    ['backgroundSpeed', 'Animation speed', 0, 2, 0.05],
    ['backgroundIntensity', 'Smoke density', 0, 2, 0.05],
    ['backgroundOpacity', 'Opacity', 0, 1, 0.05],
    ['backgroundDirection', 'Direction', -1, 1, 2],
  ],
};
export function DeveloperControls(p: Props) {
  const [open, setOpen] = useState(false),
    [message, setMessage] = useState('');
  async function copy() {
    const json = JSON.stringify({ appearance: p.config, movement: p.movementConfig }, null, 2);
    try {
      await navigator.clipboard.writeText(json);
      setMessage('Configuration copied');
    } catch {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = 'teddy-settings.json';
      a.click();
      URL.revokeObjectURL(a.href);
      setMessage('Configuration exported');
    }
  }
  return (
    <aside className="dev-controls" data-controls>
      <button className="dev-toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? 'Close studio' : 'Studio settings'}
      </button>
      {open && (
        <div className="dev-panel">
          <div className="dev-heading">
            LIVE STUDIO <span>LOCAL / DEVELOPMENT</span>
          </div>
          <label>
            Motion preview
            <select
              aria-label="Motion preview"
              value={p.inspection}
              onChange={(e) => p.setInspection(e.target.value)}
            >
              {['auto', 'idle', 'walk', 'jog', 'run'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="check">
            Compare original asset
            <input
              type="checkbox"
              checked={p.original}
              onChange={(e) => p.setOriginal(e.target.checked)}
            />
          </label>
          <label className="check">
            Beanie
            <input
              type="checkbox"
              checked={p.config.hat}
              onChange={(e) => p.setConfig((c) => ({ ...c, hat: e.target.checked }))}
            />
          </label>
          <label className="check">
            Orbit inspection
            <input
              type="checkbox"
              checked={p.config.orbit}
              onChange={(e) => p.setConfig((c) => ({ ...c, orbit: e.target.checked }))}
            />
          </label>
          {Object.entries(sections).map(([name, items]) => (
            <details key={name}>
              <summary>{name}</summary>
              {items.map(([key, label, min, max, step]) => (
                <label key={key}>
                  {label}
                  <output>{Number(p.config[key]).toFixed(step >= 1 ? 0 : 2)}</output>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={Number(p.config[key])}
                    onChange={(e) => p.setConfig((c) => ({ ...c, [key]: +e.target.value }))}
                  />
                </label>
              ))}
              {name === 'Character' &&
                (['idle', 'walk', 'jog', 'run'] as const).map((key) => (
                  <label key={key}>
                    {key} clip
                    <select
                      value={p.config[key]}
                      onChange={(e) => p.setConfig((c) => ({ ...c, [key]: e.target.value }))}
                    >
                      {['idle', 'look_around', 'walk', 'wave', 'jog', 'run'].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                ))}
              {name === 'Gallery' && (
                <label className="check">
                  Seamless looping
                  <input
                    type="checkbox"
                    checked={p.config.loop}
                    onChange={(e) => p.setConfig((c) => ({ ...c, loop: e.target.checked }))}
                  />
                </label>
              )}
              {name === 'Background' && (
                <>
                  <label className="check">
                    Pause background
                    <input
                      type="checkbox"
                      checked={p.config.backgroundPaused}
                      onChange={(e) =>
                        p.setConfig((c) => ({ ...c, backgroundPaused: e.target.checked }))
                      }
                    />
                  </label>
                  <label className="check">
                    Background only
                    <input
                      type="checkbox"
                      checked={p.config.backgroundPreview}
                      onChange={(e) =>
                        p.setConfig((c) => ({ ...c, backgroundPreview: e.target.checked }))
                      }
                    />
                  </label>
                </>
              )}
            </details>
          ))}
          <details>
            <summary>Movement</summary>
            {Object.entries(defaults).map(([key, value]) => (
              <label key={key}>
                {key}
                <output>{p.movementConfig[key as keyof MovementConfig]}</output>
                <input
                  type="range"
                  min={key.includes('Threshold') ? 1 : 0.1}
                  max={
                    key.includes('Threshold')
                      ? 1800
                      : key === 'maxSpeed'
                        ? 4000
                        : key === 'sensitivity'
                          ? 3
                          : 20
                  }
                  step={key.includes('Threshold') || key === 'maxSpeed' ? 10 : 0.1}
                  value={p.movementConfig[key as keyof MovementConfig]}
                  onChange={(e) => p.setMovementConfig((c) => ({ ...c, [key]: +e.target.value }))}
                />
              </label>
            ))}
          </details>
          <div className="dev-actions">
            <button onClick={copy}>Copy configuration</button>
            <button
              onClick={() => {
                p.setConfig({ ...appearance });
                p.setMovementConfig({ ...defaults });
                p.setInspection('auto');
                p.setOriginal(false);
              }}
            >
              Reset
            </button>
          </div>
          <p aria-live="polite">{message}</p>
        </div>
      )}
    </aside>
  );
}
