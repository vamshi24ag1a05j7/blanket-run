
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
  CollectionPoint,
  CollectionPointCreate,
  InventoryItem,
  DonationCreate,
  ItemType
} from '../models/inventory.model';

import { getApiError } from '../utils/api-error';


@Injectable({
  providedIn: 'root'
})
export class InventoryService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  private readonly pointsState =
    signal<CollectionPoint[]>([]);

  private readonly inventoryState =
    signal<InventoryItem[]>([]);

  readonly collectionPoints =
    this.pointsState.asReadonly();

  readonly inventory =
    this.inventoryState.asReadonly();

  readonly loading = signal(false);

  readonly error = signal('');

  private pendingRequests = 0;

  private loadSequence = 0;


  // Dashboard statistics

  readonly totalBlankets = computed(() =>
    this.inventory()
      .filter(item => item.itemType === 'Blanket')
      .reduce(
        (sum, item) => sum + item.availableQuantity,
        0
      )
  );

  readonly totalJackets = computed(() =>
    this.inventory()
      .filter(item => item.itemType === 'Jacket')
      .reduce(
        (sum, item) => sum + item.availableQuantity,
        0
      )
  );

  readonly totalAvailable = computed(() =>
    this.inventory().reduce(
      (sum, item) => sum + item.availableQuantity,
      0
    )
  );

  readonly totalReserved = computed(() =>
    this.inventory().reduce(
      (sum, item) => sum + item.reservedQuantity,
      0
    )
  );

  readonly totalInTransit = computed(() =>
    this.inventory().reduce(
      (sum, item) => sum + item.inTransitQuantity,
      0
    )
  );

  readonly totalDelivered = computed(() =>
    this.inventory().reduce(
      (sum, item) => sum + item.deliveredQuantity,
      0
    )
  );


  constructor() {
    void this.loadData();
  }


  private startLoading(): void {
    this.pendingRequests++;
    this.loading.set(true);
  }

  private stopLoading(): void {
    this.pendingRequests--;

    this.loading.set(
      this.pendingRequests > 0
    );
  }


  // Load collection points and inventory

  async loadData(): Promise<void> {

    const sequence = ++this.loadSequence;

    this.startLoading();
    this.error.set('');

    try {

      const [points, inventory] = await Promise.all([

        firstValueFrom(
          this.http.get<CollectionPoint[]>(
            `${this.apiUrl}/collection-points`
          )
        ),

        firstValueFrom(
          this.http.get<InventoryItem[]>(
            `${this.apiUrl}/inventory`
          )
        )

      ]);

      if (sequence === this.loadSequence) {
        this.pointsState.set(points);
        this.inventoryState.set(inventory);
      }

    } catch (error) {

      if (sequence === this.loadSequence) {
        this.error.set(getApiError(error));
      }

    } finally {

      this.stopLoading();

    }
  }


  // Get collection point name

  getCollectionPointName(id: string): string {

    return this.collectionPoints()
      .find(point => point.id === id)
      ?.name ?? 'Unknown Collection Point';
  }


  // Create collection point

  async addCollectionPoint(
    name: string,
    address: string,
    contact: string
  ): Promise<CollectionPoint> {

    const payload: CollectionPointCreate = {
      name: name.trim(),
      address: address.trim(),
      contact: contact.trim()
    };

    this.startLoading();
    this.error.set('');

    try {

      const point = await firstValueFrom(

        this.http.post<CollectionPoint>(
          `${this.apiUrl}/collection-points`,
          payload
        )

      );

      // Invalidate older pending loads.
      this.loadSequence++;

      this.pointsState.update(points => [
        ...points.filter(p => p.id !== point.id),
        point
      ]);

      return point;

    } catch (error) {

      this.error.set(getApiError(error));
      throw error;

    } finally {

      this.stopLoading();

    }
  }


  // Register donation

  async addDonation(
    collectionPointId: string,
    itemType: ItemType,
    quantity: number
  ): Promise<InventoryItem> {

    if (
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      throw new Error(
        'Enter a valid positive quantity.'
      );
    }

    const payload: DonationCreate = {
      collectionPointId,
      itemType,
      quantity
    };

    this.startLoading();
    this.error.set('');

    try {

      const updatedItem = await firstValueFrom(

        this.http.post<InventoryItem>(
          `${this.apiUrl}/inventory/donations`,
          payload
        )

      );

      this.loadSequence++;

      this.inventoryState.update(items => {

        const existing = items.find(
          item => item.id === updatedItem.id
        );

        if (
          existing &&
          existing.version > updatedItem.version
        ) {
          return items;
        }

        return [
          ...items.filter(
            item => item.id !== updatedItem.id
          ),
          updatedItem
        ];

      });

      return updatedItem;

    } catch (error) {

      this.error.set(getApiError(error));
      throw error;

    } finally {

      this.stopLoading();

    }
  }


  // Get stock at a specific collection point

  async getInventoryByPoint(
    pointId: string
  ): Promise<InventoryItem[]> {

    return firstValueFrom(

      this.http.get<InventoryItem[]>(
        `${this.apiUrl}/inventory/${encodeURIComponent(pointId)}`
      )

    );
  }

}
