import { getApiError } from '../../utils/api-error';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  LucideAngularModule,
  MapPin,
  Plus,
  Package,
  Shirt,
  X
} from 'lucide-angular';

import { InventoryService } from '../../services/inventory';
import { ItemType } from '../../models/inventory.model';

@Component({
  selector: 'app-collection-points',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './collection-points.html',
  styleUrl: './collection-points.scss'
})
export class CollectionPoints {

  readonly service = inject(InventoryService);
  readonly saving = signal(false);

  readonly mapPin = MapPin;
  readonly plus = Plus;
  readonly packageIcon = Package;
  readonly shirt = Shirt;
  readonly close = X;

  showForm = signal(false);
  error = signal('');

  point = {
    name: '',
    address: '',
    contact: ''
  };

  getStock(id: string, type: ItemType): number {

    return this.service.inventory()
      .filter(item =>
        item.collectionPointId === id &&
        item.itemType === type
      )
      .reduce(
        (sum, item) => sum + item.availableQuantity, 0
      );
  }

  
async addPoint(): Promise<void> {

  if (this.saving()) {
    return;
  }

  this.saving.set(true);
  this.error.set('');

  try {

    await this.service.addCollectionPoint(
      this.point.name,
      this.point.address,
      this.point.contact
    );

    this.point = {
      name: '',
      address: '',
      contact: ''
    };

    this.error.set('');
    this.showForm.set(false);

  } catch (error) {

    this.error.set(getApiError(error));

  } finally {

    this.saving.set(false);

  }
}

}
