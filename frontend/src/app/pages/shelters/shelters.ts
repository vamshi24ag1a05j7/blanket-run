import {
  Reassignment
} from '../../components/reassignment/reassignment';
import { HttpErrorResponse } from '@angular/common/http';

import { getApiError } from '../../utils/api-error';
import {
  Component,
  inject,
  signal,
  computed
} from '@angular/core';

import { FormsModule } from '@angular/forms';

import {
  LucideAngularModule,
  House,
  Plus,
  Search,
  Pencil,
  MapPin,
  Package,
  AlertTriangle,
  CheckCircle,
  X
} from 'lucide-angular';

import { ShelterService } from '../../services/shelter';

import {
  ShelterRequest,
  ShelterRequestInput
} from '../../models/shelter.model';

@Component({
  selector: 'app-shelters',
  standalone: true,
  imports: [FormsModule, LucideAngularModule,Reassignment],
  templateUrl: './shelters.html',
  styleUrl: './shelters.scss'
})
export class Shelters {

  readonly service = inject(ShelterService);

  readonly house = House;
  readonly plus = Plus;
  readonly search = Search;
  readonly pencil = Pencil;
  readonly mapPin = MapPin;
  readonly packageIcon = Package;
  readonly alert = AlertTriangle;
  readonly check = CheckCircle;
  readonly close = X;
  readonly saving = signal(false);
  readonly editingVersion = signal<number | null>(null);

  showForm = signal(false);
  searchTerm = signal('');
  priorityFilter = signal('All');
  error = signal('');
  message = signal('');

  editingId = signal<string | null>(null);
  

  request: ShelterRequestInput = this.emptyRequest();

  filteredRequests = computed(() => {

    const term = this.searchTerm().toLowerCase();

    const priorityOrder = {
      Critical: 0,
      High: 1,
      Medium: 2,
      Low: 3
    };

    return this.service.requests()
      .filter(r => {

        const matchesSearch =
          r.name.toLowerCase().includes(term) ||
          r.address.toLowerCase().includes(term) ||
          r.itemType.toLowerCase().includes(term);

        const matchesPriority =
          this.priorityFilter() === 'All' ||
          r.priority === this.priorityFilter();

        return matchesSearch && matchesPriority;
      })
      .sort(
        (a, b) =>
          priorityOrder[a.priority] -
          priorityOrder[b.priority]
      );
  });

  private emptyRequest(): ShelterRequestInput {
    return {
      name: '',
      address: '',
      contact: '',
      itemType: 'Blanket',
      requestedQuantity: 1,
      priority: 'Medium'
    };
  }

 openForm(): void {
  this.editingId.set(null);
  this.editingVersion.set(null);

  this.request = this.emptyRequest();
  this.error.set('');
  this.message.set('');
  this.showForm.set(true);
}

  editRequest(r: ShelterRequest): void {

    this.editingId.set(r.id);
    this.editingVersion.set(r.version);

    this.request = {
      name: r.name,
      address: r.address,
      contact: r.contact,
      itemType: r.itemType,
      requestedQuantity: r.requestedQuantity,
      priority: r.priority
    };

    this.error.set('');
    this.message.set('');
    this.showForm.set(true);
  }

 

async saveRequest(): Promise<void> {

  if (this.saving()) {
    return;
  }

  this.saving.set(true);
  this.error.set('');
  this.message.set('');

  try {

    const id = this.editingId();

    if (id) {

      const version = this.editingVersion();

      if (version === null) {
        throw new Error(
          'Missing request version. Reopen the request.'
        );
      }

      await this.service.updateRequest(
        id,
        this.request,
        version
      );

      this.message.set(
        'Shelter request updated successfully!'
      );

    } else {

      await this.service.addRequest(this.request);

      this.message.set(
        'Shelter request created successfully!'
      );

    }

    this.showForm.set(false);

  } catch (error) {

    if (
      error instanceof HttpErrorResponse &&
      error.status === 409
    ) {

      this.error.set(
        'This request was modified by someone else. ' +
        'Close this form and reopen the latest request.'
      );

    } else {

      this.error.set(getApiError(error));

    }

  } finally {

    this.saving.set(false);

  }
}



 getProgress(r: ShelterRequest): number {

  if (r.requestedQuantity === 0) {
    return 100;
  }

  return Math.min(
    100,
    Math.round(
      r.deliveredQuantity / r.requestedQuantity * 100
    )
  );
}
}
