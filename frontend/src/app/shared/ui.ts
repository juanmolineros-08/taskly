import { ChangeDetectionStrategy, Component, Pipe, PipeTransform, input, output, HostListener, inject } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { ConfirmService } from '../core/confirm.service';
import { LABELS } from '../core/rules';
import { ToastService } from '../core/toast.service';

@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(v: string | null | undefined): string {
    return v ? (LABELS[v] ?? v) : '';
  }
}

/** Badge genérico para roles, estados y prioridades (clase CSS b-<CODIGO>). */
@Component({
  selector: 'app-badge',
  imports: [LabelPipe],
  template: `<span [class]="'badge b-' + value()">{{ value() | label }}</span>`,
})
export class Badge {
  value = input.required<string>();
}

@Component({
  selector: 'app-stat-card',
  template: `<div class="card stat" [class]="'card stat tone-' + tone()"><span class="stat-value">{{ value() }}</span><span class="muted">{{ label() }}</span></div>`,
})
export class StatCard {
  label = input.required<string>();
  value = input.required<number | string>();
  tone = input<'default' | 'warn' | 'danger' | 'ok'>('default');
}

/** Envuelve el contenido y muestra estados de carga / error / vacío. */
@Component({
  selector: 'app-state-view',
  template: `
    @if (loading()) {
      <div class="state" role="status" aria-live="polite"><span class="spinner"></span> {{ loadingText() }}</div>
    } @else if (error()) {
      <div class="state state-error" role="alert">
        <p>{{ error() }}</p>
        <button type="button" class="btn" (click)="retry.emit()">Reintentar</button>
      </div>
    } @else if (empty()) {
      <div class="state"><p>{{ emptyText() }}</p><ng-content select="[empty-action]" /></div>
    } @else {
      <ng-content />
    }
  `,
})
export class StateView {
  loading = input(false);
  error = input<string | null>(null);
  empty = input(false);
  loadingText = input('Cargando…');
  emptyText = input('No hay resultados.');
  retry = output<void>();
}

/** Campo de formulario con etiqueta, ayuda y mensaje de validación. */
@Component({
  selector: 'app-field',
  changeDetection: ChangeDetectionStrategy.Eager, // lee estado mutable del control en cada ciclo
  template: `
    <label class="lbl" [attr.for]="for()">{{ label() }}@if (required()) {<span aria-hidden="true"> *</span>}</label>
    <ng-content />
    @if (message(); as m) {
      <small class="err" role="alert">{{ m }}</small>
    } @else if (hint()) {
      <small class="hint">{{ hint() }}</small>
    }
  `,
})
export class Field {
  label = input.required<string>();
  for = input.required<string>();
  control = input.required<AbstractControl>();
  hint = input('');
  required = input(false);
  extraError = input<string | null>(null);

  message(): string | null {
    const c = this.control();
    if (!(c.touched || c.dirty)) return null;
    const e = c.errors;
    if (e) {
      if (e['required']) return 'Este campo es obligatorio.';
      if (e['minlength']) return `Mínimo ${e['minlength'].requiredLength} caracteres.`;
      if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
      if (e['minDate']) return `La fecha no puede ser anterior a ${e['minDate'].min}.`;
      if (e['projectRange']) return `La fecha límite debe estar entre el ${e['projectRange'].start} y el ${e['projectRange'].end} (fechas del proyecto).`;
    }
    return this.extraError();
  }
}

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (svc.state(); as s) {
      <div class="overlay" (click)="svc.answer(false)">
        <div class="dialog" role="alertdialog" aria-modal="true" [attr.aria-label]="s.title" (click)="$event.stopPropagation()">
          <h3>{{ s.title }}</h3>
          <p>{{ s.message }}</p>
          <div class="actions">
            <button type="button" class="btn" (click)="svc.answer(false)">Cancelar</button>
            <button type="button" class="btn" [class.btn-danger]="s.danger" [class.btn-primary]="!s.danger" (click)="svc.answer(true)">{{ s.confirmLabel ?? 'Confirmar' }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialog {
  svc = inject(ConfirmService);
  @HostListener('document:keydown.escape') esc() {
    if (this.svc.state()) this.svc.answer(false);
  }
}

@Component({
  selector: 'app-toast-host',
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of svc.toasts(); track t.id) {
        <div class="toast" [class.toast-error]="t.kind === 'error'" role="status">
          {{ t.message }}
          <button type="button" class="icon-btn" (click)="svc.dismiss(t.id)" aria-label="Cerrar">×</button>
        </div>
      }
    </div>
  `,
})
export class ToastHost {
  svc = inject(ToastService);
}
