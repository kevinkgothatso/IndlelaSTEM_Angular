/** What a user can change about themselves (FR-ACC-01). */
export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  schoolGrade: number | null;
  province: string | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  password: string;
  confirmPassword: string;
}

/** One line of "My enrolments" (FR-ACC-03). */
export interface MyEnrolment {
  slug: string;
  name: string;
  fieldName: string;
  enrolledAtUtc: string;
  /** False while an admin has hidden the specialization: its page does not open. */
  isAvailable: boolean;
}
