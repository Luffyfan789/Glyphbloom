// All times are seconds. The pulse that enters the throat owns a disjoint
// set of vertices. Nothing on the flower has a separate reveal timeline.
export const flight = .90;
export const firstHit = flight + .035;
export const lastHit = firstHit + 3.5;
export const returnAt = lastHit + .87;
export const duration = returnAt + .76;

export function volleyFor({ petals, layers }) {
  const blades = petals * layers;
  const shots = Math.max(18, Math.min(22, blades));
  const spacing = (lastHit - firstHit) / (shots - 1);
  const hit = index => firstHit + spacing * index;

  // Jump around each whorl rather than scanning adjacent blades. These steps
  // are coprime with their petal counts, so each blade is visited exactly once.
  const step = { 5: 2, 6: 5, 7: 3, 8: 3, 9: 4, 10: 3, 11: 5, 16: 7 }[petals] ?? petals - 1;
  const routes = new Array(blades);
  for (let order = 0; order < blades; order++) {
    const ring = Math.floor(order / petals);
    const blade = ring * petals + (order * step + ring) % petals;
    const first = Math.floor(order * shots / blades);
    const parts = Math.max(1, Math.floor((order + 1) * shots / blades) - first);
    routes[blade] = { first, parts };
  }
  return { shots, spacing, hit, routes };
}

// The leading particles draw the midrib. Later grains follow the folds toward
// the two rims. Small flowers use several shots to finish the longer blades.
export function petalDelivery(plan, route, reach, across, salt) {
  const section = Math.min(route.parts - 1, Math.floor(reach * route.parts));
  const impact = plan.hit(route.first + section);
  const path = .085 + .34 * reach + .066 * across ** 2
    + .014 * Math.sin(across * 7 + reach * 4 + salt * 9);
  return [impact, impact + path];
}

export function pollenDelivery(plan, component, height) {
  const phase = component * .61803398875;
  const impact = plan.hit(Math.floor((phase - Math.floor(phase)) * plan.shots));
  return [impact, impact + .065 + .58 * Math.max(0, height)];
}
