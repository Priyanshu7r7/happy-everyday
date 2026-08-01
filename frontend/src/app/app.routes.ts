import { Routes } from '@angular/router';
import { AlbumGridComponent } from './components/album-grid/album-grid';
import { AdminPanelComponent } from './components/admin-panel/admin-panel';
import { LoginComponent } from './pages/login/login';
import { AuthGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: '', component: AlbumGridComponent },
  { path: 'album/:id', component: AlbumGridComponent },
  { path: 'login', component: LoginComponent },
  { path: 'admin', component: AdminPanelComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: '' }
];
