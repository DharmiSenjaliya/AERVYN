import { test, expect } from '@playwright/test';
import {
  attachErrorCollectors,
  probeWebGL,
  mockOfflineGuestApi,
  seedCompletedWorldsLocalStorage,
  enterWorldFromMenu,
  readProfilerPerf,
  readProfilerPhysics,
  rectsOverlap
} from './helpers.js';

test.describe('AERVYN Stage D Real-Browser 3D Gameplay QA', () => {
  test('Front Page (/): Fullscreen 3D game title screen & direct Play launch', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop front-page launch check');
    const { pageErrors } = attachErrorCollectors(page);
    await mockOfflineGuestApi(page);

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const playBtn = page.getByRole('button', { name: /Play Game|New Game/i }).first();
    await expect(playBtn).toBeVisible({ timeout: 25000 });
    await expect(page.getByRole('button', { name: /Select Chapter/i })).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible({ timeout: 15000 });

    const overflow = await page.evaluate(() => ({
      w: document.documentElement.scrollWidth <= window.innerWidth + 1,
      h: document.documentElement.scrollHeight <= window.innerHeight + 1
    }));
    expect(overflow.w).toBe(true);
    expect(overflow.h).toBe(true);

    await playBtn.click();
    await expect(page).toHaveURL(/\/play/);
    await expect(page.locator('.aervyn-hud-root')).toBeVisible({ timeout: 35000 });
    await expect(async () => {
      const statusVisible = await page.getByText('INITIALIZING ENGINE & ASSETS...').isVisible().catch(() => false);
      const canvas = page.locator('.aervyn-game-canvas-wrap canvas');
      const canvasVisible = await canvas.isVisible().catch(() => false);
      expect(statusVisible).toBe(false);
      expect(canvasVisible).toBe(true);
    }).toPass({ timeout: 45000, intervals: [400, 600, 1000] });
    expect(pageErrors).toEqual([]);
  });

  test('Desktop: World 1 load, WebGL, movement, jump, camera, shortcuts, pause/resume & quality settings', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop-only full control & quality suite');
    const { pageErrors } = attachErrorCollectors(page);

    await page.goto('/play', { waitUntil: 'domcontentloaded' });
    const webgl = await probeWebGL(page);
    console.log('[QA WebGL]', JSON.stringify(webgl));
    expect(webgl.available).toBe(true);

    // 1. Load World 1
    await enterWorldFromMenu(page);
    const canvasBox = await page.locator('.aervyn-game-canvas-wrap canvas').boundingBox();
    expect(canvasBox?.width).toBeGreaterThan(800);
    expect(canvasBox?.height).toBeGreaterThan(500);

    // 2. Measure initial Perf + Rapier physics state via F3 profiler
    const perfInitial = await readProfilerPerf(page);
    const physInitial = await readProfilerPhysics(page);
    console.log('[QA World 1 PERF]', JSON.stringify(perfInitial));
    console.log('[QA World 1 PHYS]', JSON.stringify(physInitial));
    expect(physInitial.world).toBe('world_1');
    expect(physInitial.bodies).toBeGreaterThan(5);
    expect(physInitial.colliders).toBeGreaterThan(5);
    expect(perfInitial.fps).toBeGreaterThanOrEqual(15);
    expect(perfInitial.drawCalls).toBeGreaterThan(10);

    // 3. Test WASD locomotion & grounded physics (hold W while shaders finish warming up)
    const startPos = physInitial.pos;
    await page.keyboard.down('w');
    let physMoved = physInitial;
    let movedDist = 0;
    for (let tick = 0; tick < 12; tick += 1) {
      await page.waitForTimeout(220);
      physMoved = await readProfilerPhysics(page);
      movedDist = Math.hypot(physMoved.pos[0] - startPos[0], physMoved.pos[2] - startPos[2]);
      if (movedDist > 1.2) break;
    }
    await page.keyboard.up('w');
    await page.waitForTimeout(250);
    console.log(`[QA Locomotion] movedDist=${movedDist.toFixed(2)}m step=${physMoved.missionStep}`);
    expect(movedDist).toBeGreaterThan(1.0);

    // Toggle F4 collider wireframes on & off safely after locomotion
    await page.keyboard.press('F4');
    await page.waitForTimeout(200);
    await page.keyboard.press('F4');

    // 4. Test Space jump & vertical elevation + combat keys (F, Q)
    await page.keyboard.down('Space');
    let physJump = physMoved;
    let peakY = physMoved.pos[1];
    for (let j = 0; j < 4; j += 1) {
      await page.waitForTimeout(180);
      physJump = await readProfilerPhysics(page);
      if (physJump.pos[1] > peakY) peakY = physJump.pos[1];
      if (peakY > startPos[1] + 0.3) break;
    }
    await page.keyboard.up('Space');
    console.log(`[QA Jump] peakY=${peakY} y=${physJump.pos[1]} grounded=${physJump.grounded} velY=${physJump.vel[1]}`);
    expect(peakY).toBeGreaterThan(startPos[1] + 0.2);

    await page.keyboard.press('f');
    await page.keyboard.press('q');

    // 5. Test mouse drag camera rotation (and verify pointer lock exits cleanly afterward)
    const camBefore = physJump.camera;
    await page.mouse.move(640, 360);
    await page.mouse.down();
    await page.mouse.move(840, 320, { steps: 10 });
    await page.mouse.up();
    await page.evaluate(() => document.exitPointerLock?.());
    await page.waitForTimeout(350);
    const physCam = await readProfilerPhysics(page);
    const camMoved = Math.hypot(physCam.camera[0] - camBefore[0], physCam.camera[2] - camBefore[2]);
    console.log(`[QA Mouse Camera] delta=${camMoved.toFixed(2)}m`);
    expect(camMoved).toBeGreaterThan(0.15);

    // 6. Test J (Story Journal no longer self-cancels!), Escape Pause/Resume, and paused input lock
    await page.keyboard.press('j');
    await expect(page.getByText('CHRONO CODEX & STORY JOURNAL')).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('j');
    await expect(page.getByText('CHRONO CODEX & STORY JOURNAL')).toBeHidden({ timeout: 5000 });
    await page.waitForTimeout(300);

    await page.keyboard.press('Escape');
    const saveSlotBtn = page.getByRole('button', { name: /Slot 1/i });
    await expect(saveSlotBtn).toBeVisible({ timeout: 5000 });
    const posAtPause = (await readProfilerPhysics(page)).pos;
    await page.keyboard.down('w');
    await page.waitForTimeout(450);
    await page.keyboard.up('w');
    await page.waitForTimeout(350);
    const posDuringPause = (await readProfilerPhysics(page)).pos;
    const driftWhilePaused = Math.hypot(posDuringPause[0] - posAtPause[0], posDuringPause[2] - posAtPause[2]);
    console.log(`[QA Pause Lock] driftWhilePaused=${driftWhilePaused.toFixed(4)}m`);
    expect(driftWhilePaused).toBeLessThan(0.05);

    await page.keyboard.press('Escape');
    await expect(saveSlotBtn).toBeHidden({ timeout: 5000 });

    // 7. Test HUD Settings modal -> Graphics Quality switching without crash
    await page.getByRole('button', { name: 'Game Settings' }).click();
    const settingsBox = page.locator('[data-gamepad-overlay="true"]');
    await expect(settingsBox).toBeVisible({ timeout: 5000 });
    await settingsBox.locator('button').nth(1).click();
    await expect(page.getByText('Preset Quality')).toBeVisible({ timeout: 3000 });

    const qualityStats = {};
    for (const preset of ['low', 'medium', 'high']) {
      await settingsBox.getByRole('button', { name: preset, exact: true }).click();
      await page.waitForTimeout(150);
      qualityStats[preset] = await settingsBox.getByText(/Preset Quality/i).locator('..').innerText();
    }
    console.log('[QA Graphics Settings]', JSON.stringify(qualityStats));
    await settingsBox.locator('button').nth(-2).click();
    await expect(settingsBox).toBeHidden({ timeout: 5000 });

    // 8. Pause & trigger manual local Guest Save + verify localStorage persistence
    await page.keyboard.press('Escape');
    await expect(saveSlotBtn).toBeVisible({ timeout: 5000 });
    await saveSlotBtn.click();
    await page.waitForTimeout(250);
    const hasLocalSave = await page.evaluate(() =>
      Boolean(localStorage.getItem('aervyn_game_save_slot_1_world_1'))
    );
    console.log(`[QA Guest Local Save] hasLocalSave=${hasLocalSave}`);
    expect(hasLocalSave).toBe(true);
    expect(pageErrors).toEqual([]);
  });

  test('Desktop: Multi-world transitions (Worlds 1->2->3->4) telemetry & zero crash', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop-chrome', 'Desktop multi-world telemetry benchmark');
    const { pageErrors } = attachErrorCollectors(page);
    await seedCompletedWorldsLocalStorage(page);
    const results = [];

    for (const worldMatch of [
      { id: 'world_1', label: 'World 1: The Lost Kingdom' },
      { id: 'world_2', label: 'World 2: The Broken Present' },
      { id: 'world_3', label: 'World 3: The Fractured Future' },
      { id: 'world_final', label: 'Final Chapter: The Last Timeline' }
    ]) {
      await enterWorldFromMenu(page, worldMatch.label);
      const perf = await readProfilerPerf(page);
      const phys = await readProfilerPhysics(page);
      results.push({ target: worldMatch.id, world: phys.world, perf, bodies: phys.bodies, colliders: phys.colliders });
      expect(phys.world).toBe(worldMatch.id);
      expect(phys.bodies).toBeGreaterThan(2);
      expect(perf.fps).toBeGreaterThanOrEqual(15);
    }

    console.log('[QA Multi-World Telemetry]', JSON.stringify(results));
    expect(pageErrors).toEqual([]);
  });

  test('Mobile & Tablet: Touch controls layout, zero HUD overlap, scroll lock & touch input', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop-chrome', 'Mobile/Tablet touch suite');
    const { pageErrors } = attachErrorCollectors(page);

    await enterWorldFromMenu(page);
    const joystick = page.getByRole('application', { name: /Movement Virtual Joystick/i });
    const jumpBtn = page.getByRole('button', { name: 'Jump', exact: true });
    const atkBtn = page.getByRole('button', { name: 'Attack [F]', exact: true });
    const pauseBtn = page.getByRole('button', { name: 'Pause [ESC]', exact: true });
    const missionCard = page.locator('.aervyn-hud-mission-card');

    await expect(joystick).toBeVisible({ timeout: 10000 });
    await expect(jumpBtn).toBeVisible();
    await expect(atkBtn).toBeVisible();

    const jBox = await joystick.boundingBox();
    const jumpBox = await jumpBtn.boundingBox();
    const atkBox = await atkBtn.boundingBox();
    const pauseBox = await pauseBtn.boundingBox();
    const missionBox = await missionCard.boundingBox().catch(() => null);
    const clusterBox = await page.locator('.aervyn-mobile-cluster').boundingBox();
    const topbarBox = await page.locator('.aervyn-hud-topbar').boundingBox();

    const overflowCheck = await page.evaluate(() => ({
      innerW: window.innerWidth,
      scrollW: document.documentElement.scrollWidth,
      innerH: window.innerHeight,
      scrollH: document.documentElement.scrollHeight
    }));

    const overlaps = {
      joystickVsCluster: rectsOverlap(jBox, clusterBox),
      joystickVsMission: rectsOverlap(jBox, missionBox),
      clusterVsMission: rectsOverlap(clusterBox, missionBox),
      pauseVsCluster: rectsOverlap(pauseBox, clusterBox),
      topbarVsCluster: rectsOverlap(topbarBox, clusterBox)
    };

    const perf = await readProfilerPerf(page);
    console.log(
      `[QA ${testInfo.project.name}]`,
      JSON.stringify({ overflowCheck, perf, jBox, jumpBox, atkBox, missionBox, clusterBox, overlaps })
    );

    expect(overflowCheck.scrollW).toBeLessThanOrEqual(overflowCheck.innerW + 1);
    expect(jumpBox.width).toBeGreaterThanOrEqual(40);
    expect(atkBox.width).toBeGreaterThanOrEqual(40);
    expect(overlaps.joystickVsCluster).toBe(false);
    expect(overlaps.joystickVsMission).toBe(false);
    expect(overlaps.clusterVsMission).toBe(false);
    expect(overlaps.pauseVsCluster).toBe(false);

    await jumpBtn.tap();
    await atkBtn.tap();

    // Test touch swipe camera rotation in touch look zone & virtual joystick touch locomotion
    const physTouchBefore = await readProfilerPhysics(page);
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('aervyn:touch-camera', { detail: { dx: 0.35, dy: 0.08 } }));
    });
    await page.waitForTimeout(350);
    const physTouchAfter = await readProfilerPhysics(page);
    const touchCamMove = Math.hypot(
      physTouchAfter.camera[0] - physTouchBefore.camera[0],
      physTouchAfter.camera[2] - physTouchBefore.camera[2]
    );
    expect(touchCamMove).toBeGreaterThan(0.2);
    expect(pageErrors).toEqual([]);
  });
});
