
import {
  Injectable,
  inject,
  signal,
  computed
} from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Delivery,
  DeliveryClaim,
  DeliveryAction,
  DeliveryActionType
} from '../models/delivery.model';

import { getApiError } from '../utils/api-error';


@Injectable({
  providedIn: 'root'
})
export class DeliveryService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/deliveries`;

  private readonly deliveryState =
    signal<Delivery[]>([]);

  readonly deliveries =
    this.deliveryState.asReadonly();

  readonly loading = signal(false);

  readonly error = signal('');

  private loadSequence = 0;


  // Summary statistics

  readonly totalDeliveries = computed(() =>
    this.deliveries().length
  );

  readonly claimedDeliveries = computed(() =>
    this.deliveries().filter(
      d => d.status === 'Claimed'
    )
  );

  readonly inTransitDeliveries = computed(() =>
    this.deliveries().filter(
      d => d.status === 'In Transit'
    )
  );

  readonly completedDeliveries = computed(() =>
    this.deliveries().filter(
      d => d.status === 'Delivered'
    )
  );

  readonly cancelledDeliveries = computed(() =>
    this.deliveries().filter(
      d => d.status === 'Cancelled'
    )
  );

  readonly activeDeliveries = computed(() =>
    this.deliveries().filter(
      d =>
        d.status === 'Claimed' ||
        d.status === 'In Transit'
    )
  );


  constructor() {

    void this.loadDeliveries();

  }


  // Load all deliveries

  async loadDeliveries(): Promise<void> {

    const sequence = ++this.loadSequence;

    this.loading.set(true);

    this.error.set('');

    try {

      const deliveries = await firstValueFrom(
        this.http.get<Delivery[]>(this.apiUrl)
      );

      if (sequence === this.loadSequence) {

        this.deliveryState.set(deliveries);

      }

    } catch (error) {

      if (sequence === this.loadSequence) {

        this.error.set(getApiError(error));

      }

    } finally {

      if (sequence === this.loadSequence) {

        this.loading.set(false);

      }

    }

  }


  // Claim delivery

  async claimDelivery(
    data: DeliveryClaim
  ): Promise<Delivery> {

    const delivery = await firstValueFrom(
      this.http.post<Delivery>(
        `${this.apiUrl}/claim`,
        data
      )
    );

    await this.loadDeliveries();

    return delivery;

  }


  // Get delivery details

  async getDelivery(
    id: string
  ): Promise<Delivery> {

    return firstValueFrom(
      this.http.get<Delivery>(
        `${this.apiUrl}/${encodeURIComponent(id)}`
      )
    );

  }


  // Common delivery action

  private async executeAction(

    id: string,

    version: number,

    action: DeliveryActionType

  ): Promise<Delivery> {

    const payload: DeliveryAction = {

      version

    };

    const delivery = await firstValueFrom(

      this.http.post<Delivery>(

        `${this.apiUrl}/${encodeURIComponent(id)}/${action}`,

        payload

      )

    );

    this.deliveryState.update(deliveries =>
      deliveries.map(item =>
        item.id === delivery.id
          ? delivery
          : item
      )
    );

    await this.loadDeliveries();

    return delivery;

  }


  // Confirm pickup

  async confirmPickup(

    id: string,

    version: number

  ): Promise<Delivery> {

    return this.executeAction(
      id,
      version,
      'pickup'
    );

  }


  // Confirm delivery

  async confirmDelivery(

    id: string,

    version: number

  ): Promise<Delivery> {

    return this.executeAction(
      id,
      version,
      'complete'
    );

  }


  // Cancel delivery

  async cancelDelivery(

    id: string,

    version: number

  ): Promise<Delivery> {

    return this.executeAction(
      id,
      version,
      'cancel'
    );

  }

}
