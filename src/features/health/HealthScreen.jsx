import { DailyScreen } from '../daily/DailyScreen';

/**
 * Legacy `/health` route alias cleanly rendering the upgraded V5 Daily Hub
 * so any existing bookmarks or links stay 100% functional.
 */
export function HealthScreen() {
  return <DailyScreen initialSubTab="recovery" />;
}

export default HealthScreen;
