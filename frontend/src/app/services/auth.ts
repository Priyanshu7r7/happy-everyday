import { Injectable, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  isAdminLoggedIn = signal<boolean>(false);

  constructor(@Inject(PLATFORM_ID) private platformId: Object, private router: Router) {
    if (isPlatformBrowser(this.platformId)) {
      const savedAdmin = localStorage.getItem('happy_everyday_admin');
      if (savedAdmin === 'true') {
        this.isAdminLoggedIn.set(true);
      }
    }
  }

  login(email: string, pass: string): boolean {
    if (email.trim().toLowerCase() === 'admin@happyeveryday.com' && pass.trim() === 'admin123') {
      this.isAdminLoggedIn.set(true);
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem('happy_everyday_admin', 'true');
        window.location.href = '/admin';
      } else {
        this.router.navigate(['/admin']);
      }
      return true;
    }
    return false;
  }

  logout() {
    this.isAdminLoggedIn.set(false);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('happy_everyday_admin');
    }
    this.router.navigate(['/login']);
  }
}
