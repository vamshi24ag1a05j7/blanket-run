
import {
  Component,
  inject,
  signal,
  computed
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import {
  LucideAngularModule,
  Users,
  UserRound,
  UserCheck,
  UserX,
  Plus,
  Search,
  Pencil,
  MapPin,
  Phone,
  Truck,
  Package,
  X
} from 'lucide-angular';

import { VolunteerService } from '../../services/volunteer';

import {
  Volunteer,
  VolunteerInput
} from '../../models/volunteer.model';

import { getApiError } from '../../utils/api-error';

@Component({
  selector: 'app-volunteers',
  standalone: true,
  imports: [
    FormsModule,
    LucideAngularModule
  ],
  templateUrl: './volunteers.html',
  styleUrl: './volunteers.scss'
})
export class Volunteers {

  readonly service: VolunteerService =
    inject(VolunteerService);

  // Icons

  readonly users = Users;
  readonly user = UserRound;
  readonly userCheck = UserCheck;
  readonly userX = UserX;
  readonly plus = Plus;
  readonly search = Search;
  readonly pencil = Pencil;
  readonly mapPin = MapPin;
  readonly phone = Phone;
  readonly truck = Truck;
  readonly packageIcon = Package;
  readonly close = X;

  // State

  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly searchTerm = signal('');
  readonly statusFilter = signal('All');
  readonly error = signal('');
  readonly message = signal('');

  readonly editingId =
    signal<string | null>(null);

  readonly editingVersion =
    signal<number | null>(null);

  volunteer: VolunteerInput =
    this.emptyVolunteer();

  // Search and filter

  readonly filteredVolunteers = computed(() => {

    const term =
      this.searchTerm().trim().toLowerCase();

    return this.service.volunteers()
      .filter((volunteer: Volunteer) => {

        const matchesSearch =
          volunteer.name.toLowerCase().includes(term) ||
          volunteer.location.toLowerCase().includes(term) ||
          volunteer.vehicleType.toLowerCase().includes(term) ||
          volunteer.phone.includes(term);

        const matchesStatus =
          this.statusFilter() === 'All' ||
          volunteer.status === this.statusFilter();

        return matchesSearch && matchesStatus;

      });

  });

  // Default form values

  private emptyVolunteer(): VolunteerInput {

    return {
      name: '',
      phone: '',
      location: '',
      vehicleType: 'Bike',
      capacity: 10,
      status: 'Available'
    };

  }

  // Open registration form

  openForm(): void {

    if (this.saving()) {
      return;
    }

    this.editingId.set(null);
    this.editingVersion.set(null);

    this.volunteer = this.emptyVolunteer();

    this.error.set('');
    this.message.set('');
    this.showForm.set(true);

  }

  // Open edit form

  editVolunteer(v: Volunteer): void {

    if (
      this.saving() ||
      v.status === 'Busy'
    ) {
      return;
    }

    this.editingId.set(v.id);
    this.editingVersion.set(v.version);

    this.volunteer = {
      name: v.name,
      phone: v.phone,
      location: v.location,
      vehicleType: v.vehicleType,
      capacity: v.capacity,
      status: v.status === 'Inactive'
        ? 'Inactive'
        : 'Available'
    };

    this.error.set('');
    this.message.set('');
    this.showForm.set(true);

  }

  // Close modal

  closeForm(): void {

    if (this.saving()) {
      return;
    }

    this.showForm.set(false);
    this.error.set('');

    this.editingId.set(null);
    this.editingVersion.set(null);

  }

  // Save volunteer

  async saveVolunteer(): Promise<void> {

    if (this.saving()) {
      return;
    }

    this.error.set('');
    this.message.set('');

    const payload: VolunteerInput = {
      ...this.volunteer,
      name: this.volunteer.name.trim(),
      phone: this.volunteer.phone.trim(),
      location: this.volunteer.location.trim(),
      capacity: Number(this.volunteer.capacity)
    };

    // Validate name

    if (
      payload.name.length < 2 ||
      payload.name.length > 100
    ) {

      this.error.set(
        'Name must contain between 2 and 100 characters.'
      );

      return;

    }

    // Validate location

    if (
      payload.location.length < 3 ||
      payload.location.length > 300
    ) {

      this.error.set(
        'Enter a valid location.'
      );

      return;

    }

    // Validate phone number

    if (!/^\+?[0-9]{10,15}$/.test(payload.phone)) {

      this.error.set(
        'Enter a valid phone number.'
      );

      return;

    }

    // Validate carrying capacity

    if (
      !Number.isSafeInteger(payload.capacity) ||
      payload.capacity < 1 ||
      payload.capacity > 10000
    ) {

      this.error.set(
        'Capacity must be between 1 and 10000.'
      );

      return;

    }

    this.saving.set(true);

    try {

      const id = this.editingId();

      if (id) {

        const version = this.editingVersion();

        if (version === null) {

          throw new Error(
            'Missing volunteer version. Reopen the profile.'
          );

        }

        await this.service.updateVolunteer(
          id,
          payload,
          version
        );

        this.message.set(
          'Volunteer updated successfully!'
        );

      } else {

        await this.service.addVolunteer(payload);

        this.message.set(
          'Volunteer registered successfully!'
        );

      }

      this.showForm.set(false);
      this.editingId.set(null);
      this.editingVersion.set(null);

      this.volunteer = this.emptyVolunteer();

    } catch (error) {

      if (
        error instanceof HttpErrorResponse &&
        error.status === 409
      ) {

        this.error.set(
          'Volunteer availability or profile has changed. ' +
          'Close this form and reopen the latest profile.'
        );

      } else {

        this.error.set(getApiError(error));

      }

    } finally {

      this.saving.set(false);

    }

  }

}
