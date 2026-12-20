
import { Routes } from '@angular/router';

import { Dashboard } from './pages/dashboard/dashboard';
import { Inventory } from './pages/inventory/inventory';
import { CollectionPoints } from './pages/collection-points/collection-points';
import { Shelters } from './pages/shelters/shelters';
import { Volunteers } from './pages/volunteers/volunteers';
import { Deliveries } from './pages/deliveries/deliveries';
import { SmartMatchPage } from './pages/smart-match/smart-match';
import { Login } from './pages/login/login';

import { authGuard } from './guards/auth-guard';

export const routes: Routes = [

  {
    path: 'login',
    component: Login
  },

  {
    path: '',
    component: Dashboard,
    canActivate: [authGuard],
    pathMatch: 'full'
  },

  {
    path: 'inventory',
    component: Inventory,
    canActivate: [authGuard]
  },

  {
    path: 'collection-points',
    component: CollectionPoints,
    canActivate: [authGuard]
  },

  {
    path: 'shelters',
    component: Shelters,
    canActivate: [authGuard]
  },

  {
    path: 'volunteers',
    component: Volunteers,
    canActivate: [authGuard]
  },

  {
    path: 'deliveries',
    component: Deliveries,
    canActivate: [authGuard]
  },

  {
    path: 'smart-match',
    component: SmartMatchPage,
    canActivate: [authGuard]
  },

  {
    path: '**',
    redirectTo: ''
  }

];
