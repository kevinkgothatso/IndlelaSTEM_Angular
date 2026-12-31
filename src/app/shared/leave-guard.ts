import { inject } from '@angular/core';
import { CanDeactivateFn, Router } from '@angular/router';
import { Observable } from 'rxjs';

export interface CanLeave {
  /** Asks the user first when there are changes that are not saved. */
  canLeave(): boolean | Observable<boolean>;
}

/** Navigation info for when the user was already asked, so that they are not asked twice. */
export const LEAVE_CONFIRMED = 'leave-confirmed';

/** Lets a page with a form stop the user from leaving with unsaved changes. */
export const leaveGuard: CanDeactivateFn<CanLeave> = (page) =>
  inject(Router).currentNavigation()?.extras.info === LEAVE_CONFIRMED || page.canLeave();
