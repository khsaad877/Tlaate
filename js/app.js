import { Store } from './store.js';
import { UI } from './ui.js';

document.addEventListener('DOMContentLoaded', () => {
  const store = new Store();
  const ui = new UI(store);
  ui.setCloudStatus('connecting');
  ui.render();

  store.subscribe(
    () => ui.render(),
    (status) => ui.setCloudStatus(status)
  );
});
