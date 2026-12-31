import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';

/**
 * The privacy notice (FR-REG-05, NFR-SEC-11). It must stay true: change it when the app stores something
 * new, keeps it for another time or shares it with another service.
 */
@Component({
  selector: 'app-privacy-page',
  imports: [RouterLink],
  templateUrl: './privacy-page.html',
  styleUrl: './privacy-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyPage {
  protected readonly responsibleParty = environment.responsibleParty;
  protected readonly contactEmail = environment.contactEmail;
}
