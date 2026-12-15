import MobileControls from './MobileControls';

/**
 * Unified GameControls Coordinator
 * Renders responsive touch controls on mobile/tablet and delegates desktop/gamepad input.
 */
export default function GameControls({
  isMobile = false,
  isPlaying = false,
  mobileInput = { sprint: false },
  onMobileMove,
  onMobileStop,
  onJump,
  onSprintToggle
}) {
  if (!isMobile || !isPlaying) return null;

  return (
    <MobileControls
      onMobileMove={onMobileMove}
      onMobileStop={onMobileStop}
      onJump={onJump}
      onSprintToggle={onSprintToggle}
      isSprinting={Boolean(mobileInput?.sprint)}
    />
  );
}
