import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.css']
})
export class LoginComponent {
  email = signal('admin@happyeveryday.com');
  password = signal('admin123');
  error = signal('');
  isLoading = signal(false);

  constructor(private authService: AuthService, private router: Router) {}

  goHome() {
    this.router.navigate(['/']);
  }

  onSubmit() {
    this.error.set('');
    this.isLoading.set(true);

    const success = this.authService.login(this.email(), this.password());
    if (!success) {
      this.error.set('Invalid admin credentials. Access Denied.');
      this.isLoading.set(false);
    }
  }
}
