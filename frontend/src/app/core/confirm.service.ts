import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly state = signal<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);

  ask(opts: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) => this.state.set({ ...opts, resolve }));
  }

  answer(ok: boolean): void {
    this.state()?.resolve(ok);
    this.state.set(null);
  }
}
