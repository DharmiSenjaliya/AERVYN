import React, { useState, useEffect } from 'react';
import {
  Monitor,
  CheckCircle,
  XCircle,
  RefreshCw,
  Cpu,
  Zap,
  Info,
  ClipboardList,
  ArrowRight
} from 'lucide-react';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';

const REQUIREMENT_ITEMS = [
  { id: 'source_code', label: 'Source Code', bucket: 'configuration', note: 'Delivered according to selected package & contract' },
  { id: 'commercial_license', label: 'Commercial License', bucket: 'configuration', note: 'Usage rights defined by signed agreement' },
  { id: 'white_label', label: 'White-Label Branding', bucket: 'configuration', note: 'Built-in title, logo, colors & CMS configuration' },
  { id: 'admin', label: 'Admin Panel', bucket: 'included', note: 'Included in existing platform' },
  { id: 'analytics', label: 'Product / Demo Analytics', bucket: 'included', note: 'Included real-data analytics endpoints' },
  { id: 'customization', label: 'Custom Feature Development', bucket: 'customization', note: 'New development requiring separate scope' },
  { id: 'deployment', label: 'Deployment Setup Assistance', bucket: 'support', note: 'Deployment templates included; managed install scoped' },
  { id: 'maintenance', label: 'Ongoing Maintenance', bucket: 'support', note: 'Optional post-delivery support agreement' },
  { id: 'mobile', label: 'Mobile Native Packaging / Optimization', bucket: 'customization', note: 'Browser touch HUD included; native wrappers separately scoped' },
  { id: 'additional_worlds', label: 'Additional Worlds', bucket: 'new_content', note: 'Uses v1.2 expansion framework; new scenes scoped separately' },
  { id: 'additional_characters', label: 'Additional Characters', bucket: 'new_content', note: 'Requires new asset/dialogue commissioning' },
  { id: 'additional_missions', label: 'Additional Missions', bucket: 'new_content', note: 'Requires new mission scripting & QA' }
];

/**
 * Interactive Buyer Browser Diagnostics & Requirements Scope Checker
 * Evaluates active WebGL 2.0 compatibility without inventing FPS guarantees,
 * and allows prospective buyers to select capabilities with clear scope protection.
 */
export default function RequirementsChecker({ onApplyChecklist }) {
  const [specs, setSpecs] = useState({
    webgl2: null,
    renderer: '',
    vendor: '',
    screenRes: '',
    devicePixelRatio: 1,
    touchSupported: false,
    audioContextSupported: false,
    recommendedTier: 'Evaluating...',
    checkedAt: null
  });

  const [selectedReqs, setSelectedReqs] = useState(['source_code', 'commercial_license', 'admin', 'analytics']);

  const runDiagnostics = () => {
    let hasWebGL2 = false;
    let glRenderer = 'Standard Integrated / Software';
    let glVendor = 'Generic';

    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2');
      if (gl) {
        hasWebGL2 = true;
        const dbgRenderInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbgRenderInfo) {
          glRenderer = gl.getParameter(dbgRenderInfo.UNMASKED_RENDERER_WEBGL) || glRenderer;
          glVendor = gl.getParameter(dbgRenderInfo.UNMASKED_VENDOR_WEBGL) || glVendor;
        }
      }
    } catch {
      hasWebGL2 = false;
    }

    const hasAudio = !!(window.AudioContext || window.webkitAudioContext);
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const dpr = window.devicePixelRatio || 1;
    const resString = `${window.screen.width} x ${window.screen.height}`;

    let tier = 'Compatible Desktop Browser (WebGL 2.0 Ready)';
    if (!hasWebGL2) {
      tier = 'Unsupported (WebGL 2.0 required)';
    } else if (window.screen.width < 768) {
      tier = 'Mobile Responsive Touch Viewport (WebGL 2.0 Detected)';
    }

    setSpecs({
      webgl2: hasWebGL2,
      renderer: glRenderer,
      vendor: glVendor,
      screenRes: resString,
      devicePixelRatio: dpr,
      touchSupported: hasTouch,
      audioContextSupported: hasAudio,
      recommendedTier: tier,
      checkedAt: new Date().toLocaleTimeString()
    });
  };

  useEffect(() => {
    runDiagnostics();
  }, []);

  const toggleReq = (id) => {
    setSelectedReqs((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const chosenItems = REQUIREMENT_ITEMS.filter((item) => selectedReqs.includes(item.id));
  const includedList = chosenItems.filter((i) => i.bucket === 'included');
  const configList = chosenItems.filter((i) => i.bucket === 'configuration');
  const customList = chosenItems.filter((i) => i.bucket === 'customization' || i.bucket === 'new_content');
  const supportList = chosenItems.filter((i) => i.bucket === 'support');

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-xl bg-[#090e1c] border border-cyan-500/30 text-gray-200">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">
                Client Browser & Hardware Compatibility Checker
              </h3>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Evaluates your active browser environment for WebGL 2.0 rendering, touch controls, and Web Audio synthesis.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={specs.webgl2 ? 'green' : 'danger'} size="sm">
              {specs.webgl2 ? 'WEBGL 2.0 READY' : 'WEBGL 2.0 UNAVAILABLE'}
            </Badge>
            <Button variant="ghost" size="sm" icon={RefreshCw} onClick={runDiagnostics} className="text-xs">
              Re-run Check
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 font-mono uppercase tracking-wider text-[11px]">3D WebGL Support</span>
                {specs.webgl2 ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-rose-400" />}
              </div>
              <strong className="text-white text-sm block mb-1">
                {specs.webgl2 ? 'WebGL 2.0 Active' : 'WebGL 2.0 Missing'}
              </strong>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Required for Three.js procedural scene rendering and shaders.
              </p>
            </div>
            <span className="mt-3 text-[10px] text-gray-500 font-mono">Status: Detected Locally</span>
          </div>

          <div className="p-4 rounded-lg bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 font-mono uppercase tracking-wider text-[11px]">Graphics Adapter</span>
                <Zap className="w-4 h-4 text-amber-400" />
              </div>
              <strong className="text-white text-sm block mb-1 truncate" title={specs.renderer}>
                {specs.renderer ? (specs.renderer.length > 28 ? specs.renderer.substring(0, 28) + '...' : specs.renderer) : 'Detecting...'}
              </strong>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Actual frame rates depend on client GPU hardware and viewport scale.
              </p>
            </div>
            <span className="mt-3 text-[10px] text-gray-500 font-mono">WebGL Adapter Checked</span>
          </div>

          <div className="p-4 rounded-lg bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 font-mono uppercase tracking-wider text-[11px]">Viewport Resolution</span>
                <Monitor className="w-4 h-4 text-cyan-400" />
              </div>
              <strong className="text-white text-sm block mb-1">
                {specs.screenRes} ({specs.devicePixelRatio}x DPR)
              </strong>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Adaptive quality presets adjust pixel density cleanly per device.
              </p>
            </div>
            <span className="mt-3 text-[10px] text-gray-500 font-mono">Input: {specs.touchSupported ? 'Touch + Pointer' : 'Mouse / Keyboard'}</span>
          </div>

          <div className="p-4 rounded-lg bg-gray-900/60 border border-gray-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 font-mono uppercase tracking-wider text-[11px]">Spatial Audio Engine</span>
                <CheckCircle className="w-4 h-4 text-purple-400" />
              </div>
              <strong className="text-white text-sm block mb-1">
                {specs.audioContextSupported ? 'Web Audio API Ready' : 'Muted Fallback'}
              </strong>
              <p className="text-gray-400 text-[11px] leading-relaxed">
                Procedural audio synthesis without heavy external sound downloads.
              </p>
            </div>
            <span className="mt-3 text-[10px] text-gray-500 font-mono">External Assets: 0 Bytes</span>
          </div>
        </div>

        <div className="mt-4 p-3 rounded bg-cyan-950/20 border border-cyan-500/20 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <span className="text-gray-300">
              <strong>Assessment:</strong> {specs.recommendedTier}. Chrome and Edge desktop/mobile responsiveness verified (`360px`–`1920px`); Firefox/Safari not verified in automated CI.
            </span>
          </div>
          <span className="text-[11px] font-mono text-gray-500 hidden sm:inline">
            Checked: {specs.checkedAt}
          </span>
        </div>
      </div>

      {/* Buyer Requirements Checklist & Scope Protection Summary */}
      <div className="p-6 rounded-xl bg-[#090e1c] border border-purple-500/30 text-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-gray-800">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">
                Buyer Requirements &amp; Scope Protection Checker
              </h3>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Select the capabilities your organization needs. Existing platform items are separated cleanly from custom development and separately contracted support.
            </p>
          </div>
          {onApplyChecklist && (
            <Button
              variant="cyan"
              size="sm"
              icon={ArrowRight}
              onClick={() => onApplyChecklist(chosenItems)}
            >
              Send Selection to Inquiry ({chosenItems.length})
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mb-5">
          {REQUIREMENT_ITEMS.map((item) => {
            const active = selectedReqs.includes(item.id);
            return (
              <label
                key={item.id}
                className={`p-3 rounded-lg border cursor-pointer flex items-start gap-2.5 text-xs transition-all ${
                  active
                    ? 'bg-cyan-950/30 border-cyan-500/50 text-white'
                    : 'bg-gray-900/40 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleReq(item.id)}
                  className="mt-0.5 accent-cyan-400"
                />
                <div>
                  <strong className="block">{item.label}</strong>
                  <span className="text-[11px] text-gray-400">{item.note}</span>
                </div>
              </label>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
            <strong className="text-emerald-400 block mb-1 uppercase font-mono text-[10px]">Included In Base Platform</strong>
            {includedList.length > 0 ? includedList.map((i) => <div key={i.id}>• {i.label}</div>) : <span className="text-gray-500">None selected</span>}
          </div>
          <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
            <strong className="text-cyan-400 block mb-1 uppercase font-mono text-[10px]">Configuration &amp; Licensing</strong>
            {configList.length > 0 ? configList.map((i) => <div key={i.id}>• {i.label}</div>) : <span className="text-gray-500">None selected</span>}
          </div>
          <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
            <strong className="text-purple-400 block mb-1 uppercase font-mono text-[10px]">Custom Dev / New Content</strong>
            {customList.length > 0 ? customList.map((i) => <div key={i.id}>• {i.label}</div>) : <span className="text-gray-500">None selected</span>}
          </div>
          <div className="p-3 rounded bg-gray-900/60 border border-gray-800">
            <strong className="text-amber-400 block mb-1 uppercase font-mono text-[10px]">Deployment &amp; Support</strong>
            {supportList.length > 0 ? supportList.map((i) => <div key={i.id}>• {i.label}</div>) : <span className="text-gray-500">None selected</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
