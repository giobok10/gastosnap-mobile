import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Preferences } from '@capacitor/preferences';
import { concatMap, firstValueFrom, tap } from 'rxjs';
import { API_CONFIG } from './api.config';

export interface SessionUser {
  id: number;
  nombre: string;
  email: string;
  carneUltimos4?: string;
}

export interface AuthResponse {
  token: string;
  id: number;
  nombre: string;
  email: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private currentToken: string | null = null;
  private currentUser: SessionUser | null = null;

  async initSession(): Promise<void> {
    const [{ value: token }, { value: userRaw }] = await Promise.all([
      Preferences.get({ key: API_CONFIG.tokenKey }),
      Preferences.get({ key: API_CONFIG.userKey }),
    ]);
    this.currentToken = token ?? null;
    this.currentUser = userRaw ? (JSON.parse(userRaw) as SessionUser) : null;
  }

  getToken(): string | null {
    return this.currentToken;
  }

  getUser(): SessionUser | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    return !!this.currentToken;
  }

  registro(payload: { nombre: string; email: string; password: string; carneUltimos4?: string }) {
    return this.http
      .post<AuthResponse>(`${API_CONFIG.baseUrl}/auth/registro`, {
        nombre: payload.nombre,
        email: payload.email,
        password: payload.password,
      })
      .pipe(
        concatMap(async (res) => {
          await this.saveSession(res, payload.carneUltimos4);
          return res;
        }),
      );
  }

  login(payload: { email: string; password: string; carneUltimos4?: string }) {
    return this.http
      .post<AuthResponse>(`${API_CONFIG.baseUrl}/auth/login`, {
        email: payload.email,
        password: payload.password,
      })
      .pipe(
        tap(async (res) => {
          const prevCarne = this.currentUser?.carneUltimos4;
          await this.saveSession(res, payload.carneUltimos4 || prevCarne);
        }),
      );
  }

  async logout(): Promise<void> {
    this.currentToken = null;
    this.currentUser = null;
    await Promise.all([
      Preferences.remove({ key: API_CONFIG.tokenKey }),
      Preferences.remove({ key: API_CONFIG.userKey }),
    ]);
  }

  async ensureLoaded(): Promise<boolean> {
    if (!this.currentToken) {
      await this.initSession();
    }
    return this.isAuthenticated();
  }

  private async saveSession(res: AuthResponse, carneUltimos4?: string): Promise<void> {
    const cleanCarne = carneUltimos4?.replace(/\D/g, '').slice(-4) || undefined;
    const user: SessionUser = {
      id: res.id,
      nombre: res.nombre,
      email: res.email,
      carneUltimos4: cleanCarne,
    };
    this.currentToken = res.token;
    this.currentUser = user;

    await Promise.all([
      Preferences.set({ key: API_CONFIG.tokenKey, value: res.token }),
      Preferences.set({ key: API_CONFIG.userKey, value: JSON.stringify(user) }),
    ]);
  }
}
