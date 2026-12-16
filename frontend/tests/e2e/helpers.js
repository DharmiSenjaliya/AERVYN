import { expect } from '@playwright/test';

export function attachErrorCollectors(page) {
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  return { pageErrors, consoleErrors };
}

export async function probeWebGL(page) {
  return page.evaluate(() => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return { available: false, renderer: null, vendor: null };
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      available: true,
      renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)
    };
  });
}

export async function mockOfflineGuestApi(page) {
  await page.route('**/api/**', (route) => {
    route.abort('connectionrefused');
  });
}

export async function seedCompletedWorldsLocalStorage(page) {
  await page.addInitScript(() => {
    const worlds = [
      { id: 'world_1', totalSteps: 10 },
      { id: 'world_2', totalSteps: 8 },
      { id: 'world_3', totalSteps: 7 }
    ];
    for (const w of worlds) {
      localStorage.setItem(
        `aervyn_game_save_slot_1_${w.id}`,
        JSON.stringify({
          worldId: w.id,
          saveSlot: 1,
          campaignCompleted: true,
          mission: { currentStep: w.totalSteps, totalSteps: w.totalSteps }
        })
      );
    }
  });
}

export async function enterWorldFromMenu(page, worldLabel = null, { mockOfflineApi = true } = {}) {
  if (mockOfflineApi) {
    await mockOfflineGuestApi(page);
  }
  await page.goto('/play', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'New Game', exact: true })).toBeVisible({ timeout: 25000 });

  if (worldLabel) {
    await page.getByRole('button', { name: 'Select World', exact: true }).click();
    await expect(page.getByText('TIMELINE NAVIGATION & WORLD SELECT')).toBeVisible({ timeout: 10000 });
    await page.getByText(worldLabel).first().click();
    await page.getByRole('button', { name: 'Enter Timeline', exact: true }).click();
  } else {
    await page.getByRole('button', { name: 'New Game', exact: true }).click();
  }

  // Dismiss intro cinematic cleanly if shown
  const skipBtn = page.getByRole('button', { name: /Skip/i });
  if (await skipBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
    await skipBtn.click();
  }

  // Give lazy scene & Rapier Physics Suspense a moment to enter LoadingScreen before polling readiness
  await expect(page.locator('.aervyn-hud-root')).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(1200);
  await expect(async () => {
    const statusVisible = await page.getByText('INITIALIZING ENGINE & ASSETS...').isVisible().catch(() => false);
    const canvas = page.locator('.aervyn-game-canvas-wrap canvas');
    const canvasVisible = await canvas.isVisible().catch(() => false);
    const box = canvasVisible ? await canvas.boundingBox().catch(() => null) : null;
    expect(statusVisible).toBe(false);
    expect(canvasVisible).toBe(true);
    expect(box?.width || 0).toBeGreaterThan(100);
  }).toPass({ timeout: 45000, intervals: [400, 600, 1000] });
  await page.waitForTimeout(400);
}

export async function openDevProfiler(page) {
  const profilerTitle = page.getByText('AERVYN DEV PROFILER');
  if (!(await profilerTitle.isVisible().catch(() => false))) {
    const devBtn = page.getByRole('button', { name: /DEV \[F3\]/i });
    if (await devBtn.isVisible().catch(() => false)) {
      await devBtn.click();
    } else {
      await page.keyboard.press('F3');
    }
  }
  await expect(profilerTitle).toBeVisible({ timeout: 5000 });
}

export async function readProfilerPerf(page) {
  await openDevProfiler(page);
  await page.getByRole('button', { name: 'PERF', exact: true }).click();
  await page.waitForTimeout(900);
  const text = await page.getByTestId('aervyn-dev-profiler').innerText();

  const matchNum = (re) => {
    const m = text.match(re);
    return m ? Number(String(m[1]).replace(/,/g, '')) : null;
  };
  return {
    raw: text,
    fps: matchNum(/FPS:\s*(\d+)/),
    avgMs: matchNum(/avg\s*([\d.]+)\s*ms/),
    lastMs: matchNum(/last\s*([\d.]+)\s*ms/),
    drawCalls: matchNum(/Draw Calls:\s*(\d+)/),
    triangles: matchNum(/Tris:\s*([\d,]+)/),
    geometries: matchNum(/Geometries\s*(\d+)/),
    textures: matchNum(/Textures\s*(\d+)/),
    heapMb: matchNum(/JS Heap:\s*([\d.]+)\s*MB/)
  };
}

export async function readProfilerPhysics(page) {
  await openDevProfiler(page);
  const profiler = page.getByTestId('aervyn-dev-profiler');
  const currentText = await profiler.innerText();
  if (!currentText.includes('Player Pos:')) {
    await page.getByRole('button', { name: 'PHYS', exact: true }).click();
    await page.waitForTimeout(250);
  }
  const text = await profiler.innerText();

  const parseVec = (re) => {
    const m = text.match(re);
    if (!m) return null;
    return [Number(m[1]), Number(m[2]), Number(m[3])];
  };
  return {
    raw: text,
    scene: text.match(/Scene:\s*(\S+)/)?.[1] || null,
    world: text.match(/World:\s*(\S+)/)?.[1] || null,
    epoch: text.match(/Epoch:\s*(\S+)/)?.[1] || null,
    missionStep: text.match(/Mission Step:\s*(\d+\/\d+)/)?.[1] || null,
    pos: parseVec(/Player Pos:\s*\[\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)\s*\]/),
    vel: parseVec(/Velocity:\s*\[\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)\s*\]/),
    grounded: text.includes('Grounded: YES'),
    camera: parseVec(/Camera:\s*\[\s*([-\d.]+),\s*([-\d.]+),\s*([-\d.]+)\s*\]/),
    bodies: Number(text.match(/Rapier Bodies:\s*(\d+)/)?.[1] || 0),
    colliders: Number(text.match(/Colliders:\s*(\d+)/)?.[1] || 0)
  };
}

export function rectsOverlap(a, b, tolerance = 2) {
  if (!a || !b) return false;
  return !(
    a.x + a.width <= b.x + tolerance ||
    b.x + b.width <= a.x + tolerance ||
    a.y + a.height <= b.y + tolerance ||
    b.y + b.height <= a.y + tolerance
  );
}
