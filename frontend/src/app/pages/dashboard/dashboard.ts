
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  LucideAngularModule,
  Package,
  Shirt,
  House,
  Truck,
  ArrowRight,
  HeartHandshake
} from 'lucide-angular';

import { InventoryService } from '../../services/inventory';
import { ShelterService } from '../../services/shelter';
import { DeliveryService } from '../../services/delivery';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [LucideAngularModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss'
})
export class Dashboard {

  // Services

  readonly inventoryService = inject(InventoryService);
  readonly shelterService = inject(ShelterService);
  readonly deliveryService = inject(DeliveryService);


  // Icons

  readonly heroIcon = HeartHandshake;
  readonly arrow = ArrowRight;
  readonly house = House;


  // Dashboard summary cards

  readonly stats = computed(() => [

    {
      title: 'Available Blankets',
      value: this.inventoryService.totalBlankets(),
      icon: Package,
      color: '#34785c',
      description: 'Ready for distribution'
    },

    {
      title: 'Available Jackets',
      value: this.inventoryService.totalJackets(),
      icon: Shirt,
      color: '#d68b45',
      description: 'Ready for distribution'
    },

    {
      title: 'Shelter Requests',
      value: this.shelterService.activeRequests().length,
      icon: House,
      color: '#587bb4',
      description: 'Active shelter requests'
    },

    {
      title: 'Active Deliveries',
      value: this.deliveryService.activeDeliveries().length,
      icon: Truck,
      color: '#9368b7',
      description: 'Claimed and in transit'
    }

  ]);


  // Priority-based shelter requests

  readonly shelterRequests = computed(() => {

    const priorityOrder = {
      Critical: 0,
      High: 1,
      Medium: 2,
      Low: 3
    };

    return this.shelterService.activeRequests()

      .filter(request =>
        request.pendingQuantity > 0
      )

      .sort((a, b) =>
        priorityOrder[a.priority] -
        priorityOrder[b.priority]
      )

      .slice(0, 3)

      .map(request => ({

        id: request.id,
        name: request.name,
        item: request.itemType + 's',
        quantity: request.pendingQuantity,
        priority: request.priority,
        address: request.address

      }));

  });


  // Refresh dashboard data from backend

  async refreshDashboard(): Promise<void> {

    await Promise.all([

      this.inventoryService.loadData(),

      this.shelterService.loadRequests(),

      this.deliveryService.loadDeliveries()

    ]);

  }


  // Weekly delivery chart (temporary demo data)

  
readonly deliveryStats = computed(() => {

  const completed =
    this.deliveryService.completedDeliveries();

  const today = new Date();

  return Array.from({ length: 7 }, (_, index) => {

    const date = new Date(today);

    date.setDate(
      today.getDate() - (6 - index)
    );

    date.setHours(0, 0, 0, 0);

    const nextDay = new Date(date);

    nextDay.setDate(nextDay.getDate() + 1);

    const value = completed.filter(delivery => {

      if (!delivery.deliveredAt) {

        return false;

      }

      const deliveredAt =
        new Date(delivery.deliveredAt).getTime();

      return (

        deliveredAt >= date.getTime() &&

        deliveredAt < nextDay.getTime()

      );

    }).length;

    return {

      day: date.toLocaleDateString(
        'en-US',
        { weekday: 'short' }
      ),

      value

    };

  });

});


readonly maxDeliveryCount = computed(() =>

  Math.max(

    1,

    ...this.deliveryStats().map(
      item => item.value
    )

  )

);


}
