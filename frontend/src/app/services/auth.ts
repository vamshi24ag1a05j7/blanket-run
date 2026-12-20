
import { Injectable, signal } from '@angular/core';

import {
  signIn,
  signOut,
  confirmSignIn,
  getCurrentUser,
  fetchAuthSession
} from 'aws-amplify/auth';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly authenticatedState = signal(false);
  private readonly userState = signal<string | null>(null);
  private readonly loadingState = signal(false);

  readonly isAuthenticated =
    this.authenticatedState.asReadonly();

  readonly currentUser =
    this.userState.asReadonly();

  readonly loading =
    this.loadingState.asReadonly();

  async login(email: string, password: string) {
    this.loadingState.set(true);

    try {
      const result = await signIn({
        username: email.trim(),
        password
      });

      if (result.isSignedIn) {
        await this.checkSession();
      }

      return result;

    } finally {
      this.loadingState.set(false);
    }
  }

  async completeNewPassword(newPassword: string) {
    this.loadingState.set(true);

    try {
      const result = await confirmSignIn({
        challengeResponse: newPassword
      });

      if (result.isSignedIn) {
        await this.checkSession();
      }

      return result;

    } finally {
      this.loadingState.set(false);
    }
  }

  async checkSession(): Promise<boolean> {
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();

      if (!session.tokens?.idToken) {
        this.clearSession();
        return false;
      }

      const email = session.tokens.idToken.payload['email'];

      this.userState.set(
        typeof email === 'string' ? email : user.username
      );

      this.authenticatedState.set(true);

      return true;

    } catch {
      this.clearSession();
      return false;
    }
  }

  async getToken(): Promise<string | null> {
    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) {
        this.clearSession();
        return null;
      }

      return token;

    } catch {
      this.clearSession();
      return null;
    }
  }

  async logout(): Promise<void> {
    this.loadingState.set(true);

    try {
      await signOut();
      this.clearSession();

    } finally {
      this.loadingState.set(false);
    }
  }

  private clearSession(): void {
    this.authenticatedState.set(false);
    this.userState.set(null);
  }
}
