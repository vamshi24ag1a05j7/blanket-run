
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth';
import {
  LucideAngularModule,
  HeartHandshake,
  LayoutDashboard,
  Package,
  MapPin,
  House,
  Users,
  Truck,
  Sparkles
} from 'lucide-angular';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    LucideAngularModule
  ],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})
export class Sidebar {

  readonly logo = HeartHandshake;
  private readonly auth = inject(AuthService);
private readonly router = inject(Router);

readonly currentUser = this.auth.currentUser;
readonly loggingOut = this.auth.loading;

async logout(): Promise<void> {
  try {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  } catch {
    alert('Unable to sign out. Please try again.');
  }
}

  menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Inventory', path: '/inventory', icon: Package },
    { name: 'Collection Points', path: '/collection-points', icon: MapPin },
    { name: 'Shelters', path: '/shelters', icon: House },
    { name: 'Volunteers', path: '/volunteers', icon: Users },
    { name: 'Deliveries', path: '/deliveries', icon: Truck },
    { name: 'Smart Match', path: '/smart-match', icon: Sparkles }
    
  ];
}
