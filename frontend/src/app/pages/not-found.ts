import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `<div class="state"><h1>404</h1><p>La página que buscas no existe.</p><a class="btn btn-primary" routerLink="/dashboard">Ir al panel</a></div>`,
})
export class NotFoundPage {}
