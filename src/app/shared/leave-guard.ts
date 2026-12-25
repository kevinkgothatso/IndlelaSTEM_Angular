import { CanDeactivateFn } from '@angular/router';
import { Observable } from 'rxjs';

export interface CanLeave {
  /** Asks the user first when there are changes that are not saved. */
  canLeave(): boolean | Observable<boolean>;
}

/** Lets a page with a form stop the user from leaving with unsaved changes. */
export const leaveGuard: CanDeactivateFn<CanLeave> = (page) => page.canLeave();
