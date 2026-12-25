// What to do when the graphics card gives up: the computer slept, its driver was updated, or something here was too much for it.
//
// The browser takes the whole 3D picture away then, and Chrome keeps a list. With one line in it, the website may start again. With two
// lines within two minutes it gets no 3D at all until the two minutes are over, or until the visitor presses reload (a reload by the
// page does not count). Every lost 3D canvas is a line, so there is only one on the page. If the graphics program of the browser ends as
// well, that is one more. So the page starts again by itself once, which often works, and when it does not, the text says what helps.
// Either way the animals stay at home if they could be the reason. After the third time Chrome uses no graphics card at all until it is
// closed and opened again.
// (Chromium: components/viz/host/gpu_host_impl.cc, content/browser/gpu/gpu_data_manager_impl_private.cc and gpu_process_host.cc)
import { store } from './ui.js';
const DAY = 864e5,
  SOON = 150000;
// are the animals staying away from this graphics card? for a day, the next time for a week, then for seven weeks
export const alone = () => Date.now() < (store.get('alone', {}).until || 0);
export function rest() {
  const n = store.get('alone', {}).n || 0;
  store.set('alone', { n: n + 1, until: Date.now() + DAY * 7 ** Math.min(n, 2) });
}
// a mistake in one part of the Moon is told like every other mistake, and the other parts go on (App.safe)
export const tell = e => (self.reportError || console.error)(e);
// may the page start again by itself? not twice in a row, not inside another page, and not where it cannot remember that it did
export function retry() {
  try {
    if (self !== top || Date.now() - sessionStorage.getItem('moon.again') < SOON) return false;
    sessionStorage.setItem('moon.again', Date.now());
    return true;
  } catch {
    return false;
  }
}
