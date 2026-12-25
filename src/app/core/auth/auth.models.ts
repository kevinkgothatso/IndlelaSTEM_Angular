export interface CurrentUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  /** yyyy-MM-dd */
  dateOfBirth: string | null;
  schoolGrade: number | null;
  province: string | null;
  /** Shows Test yourself in the menu. Off until the user turns it on. */
  testYourselfEnabled: boolean;
  roles: string[];
}

export interface MeResponse {
  isAuthenticated: boolean;
  user: CurrentUser | null;
}

export interface MessageResponse {
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  /** yyyy-MM-dd */
  dateOfBirth: string;
  acceptPrivacy: boolean;
  schoolGrade: number | null;
  province: string | null;
  /** From the Turnstile widget; the API verifies it with Cloudflare. */
  turnstileToken: string;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  password: string;
  confirmPassword: string;
}

/** Grade 9 to 12, or 13 for Post-school (SRS 9.1). */
export const SCHOOL_GRADES: { value: number; label: string }[] = [
  { value: 9, label: 'Grade 9' },
  { value: 10, label: 'Grade 10' },
  { value: 11, label: 'Grade 11' },
  { value: 12, label: 'Grade 12' },
  { value: 13, label: 'Post-school' },
];

export const PROVINCES: string[] = [
  'Eastern Cape',
  'Free State',
  'Gauteng',
  'KwaZulu-Natal',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
  'Western Cape',
];

/** Must match RegisterRequest.MinimumAge / MaximumAge in the API. */
export const MINIMUM_AGE = 10;
export const MAXIMUM_AGE = 100;
