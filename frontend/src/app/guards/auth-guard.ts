import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router, @Inject(PLATFORM_ID) private platformId: Object) {}

  canActivate(): boolean {
    if (this.auth.isAdminLoggedIn()) {
      return true;
    }
    if (isPlatformBrowser(this.platformId)) {
      if (localStorage.getItem('happy_everyday_admin') === 'true') {
        this.auth.isAdminLoggedIn.set(true);
        return true;
      }
    }
    this.router.navigate(['/login']);
    return false;
  }
}
