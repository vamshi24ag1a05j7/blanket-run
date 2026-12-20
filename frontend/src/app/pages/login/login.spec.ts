
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  newPassword = '';
  confirmPassword = '';

  readonly loading = signal(false);
  readonly error = signal('');
  readonly showPassword = signal(false);
  readonly requiresNewPassword = signal(false);

  async login(): Promise<void> {
    if (this.loading()) return;

    this.error.set('');

    if (!this.email.trim() || !this.password) {
      this.error.set('Please enter your email and password.');
      return;
    }

    this.loading.set(true);

    try {
      const result = await this.auth.login(
        this.email,
        this.password
      );

      this.password = '';

      if (result.isSignedIn) {
        await this.router.navigateByUrl('/');
      } else if (
        result.nextStep.signInStep ===
        'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED'
      ) {
        this.requiresNewPassword.set(true);
      } else {
        this.error.set(
          'Additional authentication is required.'
        );
      }

    } catch (err) {
      this.error.set(
        err instanceof Error
          ? err.message
          : 'Unable to sign in.'
      );
    } finally {
      this.loading.set(false);
    }
  }

  async changePassword(): Promise<void> {
    if (this.loading()) return;

    this.error.set('');

    if (
      this.newPassword.length < 12 ||
      !/[A-Z]/.test(this.newPassword) ||
      !/[a-z]/.test(this.newPassword) ||
      !/[0-9]/.test(this.newPassword) ||
      !/[^A-Za-z0-9\s]/.test(this.newPassword)
    ) {
      this.error.set(
        'Password must meet all password requirements.'
      );
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.error.set('Passwords do not match.');
      return;
    }

    this.loading.set(true);

    try {
      const result = await this.auth.completeNewPassword(
        this.newPassword
      );

      if (result.isSignedIn) {
        this.newPassword = '';
        this.confirmPassword = '';

        await this.router.navigateByUrl('/');
      } else {
        this.error.set(
          'Additional authentication is required.'
        );
      }

    } catch (err) {
      this.error.set(
        err instanceof Error
          ? err.message
          : 'Unable to update password.'
      );
    } finally {
      this.loading.set(false);
    }
  }

  togglePassword(): void {
    this.showPassword.update(value => !value);
  }
}
