import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { designStore } from './store.ts';

/** Re-renders the host whenever the design store changes. */
export class StoreController implements ReactiveController {
  private onChange = () => this.host.requestUpdate();

  constructor(private host: ReactiveControllerHost) {
    host.addController(this);
  }

  get store() {
    return designStore;
  }

  hostConnected() {
    designStore.addEventListener('change', this.onChange);
  }

  hostDisconnected() {
    designStore.removeEventListener('change', this.onChange);
  }
}
