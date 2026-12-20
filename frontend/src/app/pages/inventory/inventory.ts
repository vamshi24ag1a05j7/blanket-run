import { getApiError } from '../../utils/api-error';
import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
  LucideAngularModule,
  Package,
  Plus,
  Search,
  Truck,
  CheckCircle,
  Clock,
  X
} from 'lucide-angular';

import { InventoryService } from '../../services/inventory';
import { ItemType } from '../../models/inventory.model';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [FormsModule, LucideAngularModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.scss'
})
export class Inventory {

  readonly service = inject(InventoryService);
  readonly saving = signal(false);

  readonly packageIcon = Package;
  readonly plus = Plus;
  readonly searchIcon = Search;
  readonly truck = Truck;
  readonly check = CheckCircle;
  readonly clock = Clock;
  readonly close = X;

  showForm = signal(false);
  searchTerm = signal('');
  itemFilter = signal('All');
  message = signal('');
  error = signal('');

  donation = {
    collectionPointId: '',
    itemType: 'Blanket' as ItemType,
    quantity: 1
  };

  filteredInventory = computed(() => {

    const search = this.searchTerm().toLowerCase();

    return this.service.inventory().filter(item => {

      const name = this.service
        .getCollectionPointName(item.collectionPointId)
        .toLowerCase();

      const matchesSearch =
        name.includes(search) ||
        item.itemType.toLowerCase().includes(search);

      const matchesType =
        this.itemFilter() === 'All' ||
        item.itemType === this.itemFilter();

      return matchesSearch && matchesType;
    });
  });

  openForm(): void {
    this.error.set('');
    this.message.set('');
    this.showForm.set(true);
  }

 
async addDonation(): Promise<void> {

  if (this.saving()) {
    return;
  }

  this.saving.set(true);
  this.error.set('');
  this.message.set('');

  try {

    await this.service.addDonation(
      this.donation.collectionPointId,
      this.donation.itemType,
      this.donation.quantity
    );

    this.message.set('Donation added successfully!');
    this.error.set('');
    this.showForm.set(false);

    this.donation = {
      collectionPointId: '',
      itemType: 'Blanket',
      quantity: 1
    };

  } catch (error) {

    this.error.set(getApiError(error));

  } finally {

    this.saving.set(false);

  }
}

}
