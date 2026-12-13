import { FormControl, FormGroup } from '@angular/forms';
import { passwordsMatch, strongPassword } from './password.validators';

describe('password validators', () => {
  it('accepts a password with 8+ characters, upper case, lower case and a digit', () => {
    expect(strongPassword(new FormControl('Password1'))).toBeNull();
  });

  it.each(['Pass1', 'password1', 'PASSWORD1', 'Passwordx'])('rejects %s', (value) => {
    expect(strongPassword(new FormControl(value))).toEqual({ strongPassword: true });
  });

  it('flags confirmPassword when the passwords differ', () => {
    const group = new FormGroup(
      { password: new FormControl('Password1'), confirmPassword: new FormControl('Password2') },
      { validators: passwordsMatch },
    );
    expect(group.get('confirmPassword')?.hasError('mismatch')).toBe(true);

    group.get('confirmPassword')?.setValue('Password1');
    expect(group.get('confirmPassword')?.hasError('mismatch')).toBe(false);
  });
});
