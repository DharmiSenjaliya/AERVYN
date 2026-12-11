import { useState, useEffect } from 'react';
import { Gamepad2, RotateCcw, Vibrate, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import GamepadManager, { DEFAULT_GAMEPAD_CONFIG, STANDARD_BUTTON_NAMES } from '../controls/GamepadManager';
import InputDeviceManager from '../controls/InputDeviceManager';

const ACTION_LABELS = [
  { key: 'jump', label: 'Jump / Menu Confirm' },
  { key: 'dodge', label: 'Dodge / Menu Back' },
  { key: 'interact', label: 'Interact / Contextual Action' },
  { key: 'inventory', label: 'Inventory / Relic Bag' },
  { key: 'attack', label: 'Attack / Primary Strike' },
  { key: 'block', label: 'Shield Block / Secondary' },
  { key: 'prevAbility', label: 'Previous Chrono Ability' },
  { key: 'nextAbility', label: 'Next Chrono Ability' },
  { key: 'useAbility', label: 'Activate Selected Ability' },
  { key: 'sprint', label: 'Sprint Toggle (Stick)' },
  { key: 'pause', label: 'Pause / Menu' },
  { key: 'journal', label: 'Story Journal / Map View' }
];

function getButtonLabel(btnIndex, layout = 'generic') {
  const entry = STANDARD_BUTTON_NAMES[btnIndex];
  if (!entry) return `Button ${btnIndex}`;
  return entry[layout] || entry.generic || `Button ${btnIndex}`;
}

export default function ControllerSettingsPanel({ onPersist = () => {} }) {
  const [config, setConfig] = useState(() => GamepadManager.getConfig());
  const [inputSnap, setInputSnap] = useState(() => InputDeviceManager.getSnapshot());
  const [capturingKey, setCapturingKey] = useState(null);
  const [testSnap, setTestSnap] = useState(null);
  const [testingInput, setTestingInput] = useState(false);

  useEffect(() => {
    const unsub = InputDeviceManager.subscribe(setInputSnap);
    return unsub;
  }, []);

  useEffect(() => {
    if (!testingInput) {
      return undefined;
    }
    const unsub = GamepadManager.subscribeTestInput(setTestSnap);
    return unsub;
  }, [testingInput]);

  useEffect(() => {
    return () => GamepadManager.cancelButtonCapture();
  }, []);

  const updateField = (patch) => {
    const next = GamepadManager.updateConfig(patch);
    setConfig(next);
    onPersist(next);
  };

  const handleCaptureStart = (actionKey) => {
    setCapturingKey(actionKey);
    GamepadManager.startButtonCapture((btnIdx) => {
      const nextMappings = {
        ...config.mappings,
        [actionKey]: btnIdx
      };
      updateField({ mappings: nextMappings });
      setCapturingKey(null);
    });
  };

  const handleRestoreDefaults = () => {
    GamepadManager.cancelButtonCapture();
    setCapturingKey(null);
    updateField({
      ...DEFAULT_GAMEPAD_CONFIG,
      mappings: { ...DEFAULT_GAMEPAD_CONFIG.mappings }
    });
  };

  const status = inputSnap.controllerStatus;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Connection Status & Layout Card */}
      <div
        style={{
          padding: '0.9rem 1rem',
          borderRadius: 'var(--radius-sm)',
          background: status.connectedCount > 0 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(15, 23, 42, 0.7)',
          border: status.connectedCount > 0 ? '1px solid rgba(16, 185, 129, 0.45)' : '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <Gamepad2 size={18} style={{ color: status.connectedCount > 0 ? '#10B981' : 'var(--color-cyan)' }} />
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#FFFFFF' }}>
                {!status.supported
                  ? 'Gamepad API Unsupported in Current Browser'
                  : status.connectedCount > 0
                  ? status.activeName || 'Controller Connected'
                  : 'No Controller Detected — Press Any Button to Wake'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                Active Input Device: <strong>{inputSnap.activeDevice.toUpperCase()}</strong> • Layout:{' '}
                {status.connectedCount > 0 ? InputDeviceManager.getLayoutDisplayName(status.layout) : 'Standard Default'}
              </div>
            </div>
          </div>

          <Badge variant={status.connectedCount > 0 ? 'success' : status.supported ? 'cyan' : 'warning'} size="sm">
            {status.connectedCount > 0 ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle2 size={12} /> {status.connectedCount} CONNECTED
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <AlertTriangle size={12} /> {status.supported ? 'STANDBY' : 'UNSUPPORTED'}
              </span>
            )}
          </Badge>
        </div>

        {/* Multi-Controller Active Selector */}
        {status.controllers.length > 1 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.35rem', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <span style={{ fontSize: '0.76rem', color: '#E2E8F0' }}>Active Controller Slot</span>
            <select
              value={config.preferredControllerIndex ?? ''}
              onChange={(e) => {
                const val = e.target.value === '' ? null : Number(e.target.value);
                updateField({ preferredControllerIndex: val });
                GamepadManager.syncConnectedList();
              }}
              style={{
                background: 'rgba(8, 11, 24, 0.9)',
                border: '1px solid var(--border-cyan)',
                color: '#FFFFFF',
                padding: '0.3rem 0.6rem',
                borderRadius: '4px',
                fontSize: '0.76rem'
              }}
            >
              <option value="">Auto-Switch on Input</option>
              {status.controllers.map((ctrl) => (
                <option key={ctrl.index} value={ctrl.index}>
                  #{ctrl.index + 1}: {ctrl.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Enable / Vibration / Inversion Toggles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.7rem' }}>
        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: 'rgba(15,23,42,0.6)', borderRadius: '6px', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>Enable Controller Support</span>
          <input
            type="checkbox"
            checked={Boolean(config.enabled)}
            onChange={(e) => updateField({ enabled: e.target.checked })}
            style={{ width: '17px', height: '17px', accentColor: 'var(--color-cyan)' }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: 'rgba(15,23,42,0.6)', borderRadius: '6px', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>Controller Vibration / Haptics</div>
            <div style={{ fontSize: '0.68rem', color: 'var(--color-text-muted)' }}>
              {status.vibrationSupported ? 'Supported on active controller' : 'Supported browsers/devices only'}
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(config.vibrationEnabled)}
            onChange={(e) => updateField({ vibrationEnabled: e.target.checked })}
            style={{ width: '17px', height: '17px', accentColor: 'var(--color-cyan)' }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: 'rgba(15,23,42,0.6)', borderRadius: '6px', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>Invert Right Stick X-Axis</span>
          <input
            type="checkbox"
            checked={Boolean(config.invertX)}
            onChange={(e) => updateField({ invertX: e.target.checked })}
            style={{ width: '17px', height: '17px', accentColor: 'var(--color-cyan)' }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0.85rem', background: 'rgba(15,23,42,0.6)', borderRadius: '6px', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF' }}>Invert Right Stick Y-Axis</span>
          <input
            type="checkbox"
            checked={Boolean(config.invertY)}
            onChange={(e) => updateField({ invertY: e.target.checked })}
            style={{ width: '17px', height: '17px', accentColor: 'var(--color-cyan)' }}
          />
        </label>
      </div>

      {/* Sensitivity & Deadzone Sliders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.85rem' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#E2E8F0', marginBottom: '0.25rem' }}>
            <span>Left Stick Movement Sensitivity</span>
            <span>{Number(config.moveSensitivity).toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min="0.4"
            max="2.0"
            step="0.05"
            value={config.moveSensitivity}
            onChange={(e) => updateField({ moveSensitivity: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--color-cyan)' }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#E2E8F0', marginBottom: '0.25rem' }}>
            <span>Left Stick Deadzone</span>
            <span>{Math.round(config.moveDeadzone * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.05"
            max="0.40"
            step="0.01"
            value={config.moveDeadzone}
            onChange={(e) => updateField({ moveDeadzone: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--color-cyan)' }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#E2E8F0', marginBottom: '0.25rem' }}>
            <span>Right Stick Camera Sensitivity</span>
            <span>{Number(config.cameraSensitivity).toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="0.6"
            max="4.5"
            step="0.1"
            value={config.cameraSensitivity}
            onChange={(e) => updateField({ cameraSensitivity: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--color-cyan)' }}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#E2E8F0', marginBottom: '0.25rem' }}>
            <span>Right Stick Camera Deadzone</span>
            <span>{Math.round(config.cameraDeadzone * 100)}%</span>
          </div>
          <input
            type="range"
            min="0.05"
            max="0.40"
            step="0.01"
            value={config.cameraDeadzone}
            onChange={(e) => updateField({ cameraDeadzone: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--color-cyan)' }}
          />
        </div>
      </div>

      {/* Interactive Controller Button Mappings */}
      <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(15,23,42,0.55)', border: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--color-cyan)' }}>
            Controller Button Mappings (Click to Rebind)
          </span>
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleRestoreDefaults}>
            Restore Default Mappings
          </Button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.45rem' }}>
          {ACTION_LABELS.map((item) => {
            const btnIdx = config.mappings[item.key];
            const isCapturing = capturingKey === item.key;
            return (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.35rem 0.55rem',
                  background: 'rgba(8, 11, 24, 0.7)',
                  borderRadius: '4px',
                  border: '1px solid rgba(255,255,255,0.08)'
                }}
              >
                <span style={{ fontSize: '0.74rem', color: '#E2E8F0' }}>{item.label}</span>
                <button
                  type="button"
                  onClick={() => handleCaptureStart(item.key)}
                  style={{
                    minWidth: '82px',
                    padding: '0.22rem 0.45rem',
                    borderRadius: '4px',
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: isCapturing ? 'rgba(245, 185, 66, 0.25)' : 'rgba(0, 217, 255, 0.12)',
                    border: isCapturing ? '1px solid var(--color-gold)' : '1px solid var(--border-cyan)',
                    color: isCapturing ? 'var(--color-gold)' : 'var(--color-cyan)'
                  }}
                >
                  {isCapturing ? 'Press Button...' : getButtonLabel(btnIdx, status.layout)}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Controller Tester & Vibration Test */}
      <div style={{ padding: '0.75rem', borderRadius: 'var(--radius-sm)', background: 'rgba(8, 11, 24, 0.7)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Activity size={15} style={{ color: 'var(--color-cyan)' }} />
            Test Controller Input & Vibration
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={Vibrate}
              disabled={!status.vibrationSupported || !config.vibrationEnabled}
              onClick={() => GamepadManager.vibrate({ duration: 220, weakMagnitude: 0.6, strongMagnitude: 0.6 })}
            >
              Test Rumble
            </Button>
            <Button
              type="button"
              variant={testingInput ? 'gold' : 'cyan'}
              size="sm"
              onClick={() => setTestingInput(!testingInput)}
            >
              {testingInput ? 'Stop Tester' : 'Start Input Test'}
            </Button>
          </div>
        </div>

        {testingInput && (
          <div style={{ fontSize: '0.74rem', color: 'var(--color-text-secondary)', fontFamily: 'monospace' }}>
            {testSnap ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.4rem' }}>
                <div>L-Stick: ({testSnap.leftStick.x.toFixed(2)}, {testSnap.leftStick.y.toFixed(2)})</div>
                <div>R-Stick: ({testSnap.rightStick.x.toFixed(2)}, {testSnap.rightStick.y.toFixed(2)})</div>
                <div>LT: {testSnap.lt.toFixed(2)} | RT: {testSnap.rt.toFixed(2)}</div>
                <div>Pressed: {testSnap.pressedIndices.length ? testSnap.pressedIndices.map((i) => getButtonLabel(i, testSnap.layout)).join(', ') : 'None'}</div>
              </div>
            ) : (
              <span>Waiting for controller input... Connect a controller and move any stick or press any button.</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
