/**
 * Lightweight route chunk prefetchers triggered on BottomTabBar hover/touchstart
 * so tab transitions feel instantaneous without bloating the initial boot bundle.
 */

const prefetched = new Set();

const ROUTE_IMPORTERS = {
  '/roadmap': () => import('../features/roadmap/RoadmapScreen'),
  '/health': () => import('../features/health/HealthScreen'),
  '/strength': () => import('../features/strength/StrengthScreen'),
  '/profile': () => import('../features/profile/ProfileScreen'),
};

export function prefetchRouteChunk(path) {
  const loader = ROUTE_IMPORTERS[path];
  if (!loader || prefetched.has(path)) return;
  prefetched.add(path);
  loader().catch(() => {
    prefetched.delete(path);
  });
}
