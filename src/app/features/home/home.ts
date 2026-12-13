import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FieldsService } from '../../core/fields/fields.service';

/** Home page: a card for every visible STEM field (FR-FLD-01, FR-FLD-05, FR-FLD-07). */
@Component({
  selector: 'app-home',
  imports: [MatButtonModule, MatProgressSpinnerModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  protected readonly auth = inject(AuthService);
  private readonly fieldsService = inject(FieldsService);

  protected readonly fields = rxResource({ stream: () => this.fieldsService.getFields() });
}
