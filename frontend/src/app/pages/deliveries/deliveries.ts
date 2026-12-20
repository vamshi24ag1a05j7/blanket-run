
import {
  Component,
  inject,
  signal,
  computed
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import {
  LucideAngularModule,
  Truck,
  Package,
  MapPin,
  CheckCircle,
  Plus,
  Search,
  X,
  RefreshCw,
  UserRound,
  House,
  Warehouse
} from 'lucide-angular';

import { DeliveryService } from '../../services/delivery';
import { InventoryService } from '../../services/inventory';
import { ShelterService } from '../../services/shelter';
import { VolunteerService } from '../../services/volunteer';

import {
  Delivery,
  DeliveryClaim,
  DeliveryActionType
} from '../../models/delivery.model';

import { getApiError } from '../../utils/api-error';


@Component({
  selector: 'app-deliveries',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule
  ],
  templateUrl: './deliveries.html',
  styleUrl: './deliveries.scss'
})
export class Deliveries {

  // Services

  readonly service = inject(DeliveryService);

  readonly inventoryService = inject(InventoryService);

  readonly shelterService = inject(ShelterService);

  readonly volunteerService = inject(VolunteerService);


  // Icons

  readonly truck = Truck;
  readonly packageIcon = Package;
  readonly mapPin = MapPin;
  readonly checkCircle = CheckCircle;
  readonly plus = Plus;
  readonly search = Search;
  readonly close = X;
  readonly refreshIcon = RefreshCw;
  readonly user = UserRound;
  readonly house = House;
  readonly warehouse = Warehouse;


  // UI state

  readonly showForm = signal(false);

  readonly saving = signal(false);

  readonly refreshing = signal(false);

  readonly searchTerm = signal('');

  readonly statusFilter = signal('All');

  readonly error = signal('');

  readonly message = signal('');


  // Delivery action state

  readonly processingDeliveryId =
    signal<string | null>(null);

  readonly selectedDelivery =
    signal<Delivery | null>(null);

  readonly selectedAction =
    signal<DeliveryActionType | null>(null);

  readonly actionError = signal('');


  // Confirmation modal title

  readonly actionTitle = computed(() => {

    switch (this.selectedAction()) {

      case 'pickup':
        return 'Confirm Pickup';

      case 'complete':
        return 'Confirm Delivery';

      case 'cancel':
        return 'Cancel Claim';

      default:
        return '';

    }

  });


  // Confirmation modal description

  readonly actionDescription = computed(() => {

    switch (this.selectedAction()) {

      case 'pickup':

        return 'Confirm that the volunteer has ' +
          'collected the supplies from the collection point.';

      case 'complete':

        return 'Confirm that the shelter has received ' +
          'the supplies. The volunteer will become available.';

      case 'cancel':

        return 'Cancel this claim and release the ' +
          'reserved inventory and volunteer.';

      default:

        return '';

    }

  });


  // Claim form state

  readonly shelterId = signal('');

  readonly collectionPointId = signal('');

  readonly volunteerId = signal('');

  readonly quantity = signal(1);


  // Available shelter requests

  readonly availableShelters = computed(() =>

    this.shelterService.requests().filter(

      request =>
        this.shelterService.getPendingQuantity(
          request
        ) > 0

    )

  );


  // Selected shelter

  readonly selectedShelter = computed(() =>

    this.availableShelters().find(

      request =>
        request.id === this.shelterId()

    )

  );


  // Automatically determine item type

  readonly selectedItemType = computed(() =>

    this.selectedShelter()?.itemType ?? null

  );


  // Collection points with matching stock

  readonly availablePoints = computed(() => {

    const itemType = this.selectedItemType();

    if (!itemType) {

      return [];

    }

    return this.inventoryService

      .collectionPoints()

      .map(point => {

        const availableQuantity =
          this.inventoryService.inventory()

            .filter(item =>

              item.collectionPointId === point.id &&

              item.itemType === itemType

            )

            .reduce(

              (sum, item) =>
                sum + item.availableQuantity,

              0

            );

        return {

          ...point,

          availableQuantity

        };

      })

      .filter(point =>
        point.availableQuantity > 0
      );

  });


  // Selected collection point

  readonly selectedPoint = computed(() =>

    this.availablePoints().find(

      point =>
        point.id === this.collectionPointId()

    )

  );


  // Available volunteers

  readonly availableVolunteers = computed(() =>

    this.volunteerService

      .availableVolunteers()

      .filter(volunteer =>
        volunteer.capacity > 0
      )

  );


  // Selected volunteer

  readonly selectedVolunteer = computed(() =>

    this.availableVolunteers().find(

      volunteer =>
        volunteer.id === this.volunteerId()

    )

  );


  // Maximum claimable quantity

  readonly maxQuantity = computed(() => {

    const shelter = this.selectedShelter();

    const point = this.selectedPoint();

    const volunteer = this.selectedVolunteer();

    if (!shelter || !point || !volunteer) {

      return 0;

    }

    return Math.min(

      this.shelterService.getPendingQuantity(shelter),

      point.availableQuantity,

      volunteer.capacity

    );

  });


  // Claim form validation

  readonly canClaim = computed(() =>

    !!this.selectedShelter() &&

    !!this.selectedPoint() &&

    !!this.selectedVolunteer() &&

    Number.isSafeInteger(this.quantity()) &&

    this.quantity() > 0 &&

    this.quantity() <= this.maxQuantity() &&

    !this.saving() &&

    !this.refreshing() &&

    !this.processingDeliveryId()

  );


  // Search and filter deliveries

  readonly filteredDeliveries = computed(() => {

    const term =
      this.searchTerm().trim().toLowerCase();

    return this.service.deliveries().filter(
      delivery => {

        const matchesSearch =

          delivery.volunteerName
            .toLowerCase().includes(term) ||

          delivery.shelterName
            .toLowerCase().includes(term) ||

          delivery.collectionPointName
            .toLowerCase().includes(term) ||

          delivery.itemType
            .toLowerCase().includes(term);

        const matchesStatus =

          this.statusFilter() === 'All' ||

          delivery.status === this.statusFilter();

        return matchesSearch && matchesStatus;

      }

    );

  });


  // Refresh all related data

  async refreshData(): Promise<void> {

    if (this.refreshing()) return;

    this.refreshing.set(true);

    try {

      await Promise.all([

        this.service.loadDeliveries(),

        this.inventoryService.loadData(),

        this.shelterService.loadRequests(),

        this.volunteerService.loadVolunteers()

      ]);

    } finally {

      this.refreshing.set(false);

    }

  }


  // Open claim form

  async openForm(): Promise<void> {

    if (

      this.saving() ||

      this.refreshing() ||

      this.processingDeliveryId() ||

      this.selectedDelivery()

    ) {

      return;

    }

    this.resetForm();

    this.error.set('');

    this.message.set('');

    this.showForm.set(true);

    await this.refreshData();

  }


  // Close claim form

  closeForm(): void {

    if (this.saving()) return;

    this.showForm.set(false);

    this.error.set('');

    this.resetForm();

  }


  // Reset claim form

  private resetForm(): void {

    this.shelterId.set('');

    this.collectionPointId.set('');

    this.volunteerId.set('');

    this.quantity.set(1);

  }


  // Shelter selection

  selectShelter(id: string): void {

    this.shelterId.set(id);

    this.collectionPointId.set('');

    this.volunteerId.set('');

    this.quantity.set(1);

    this.error.set('');

  }


  // Collection point selection

  selectPoint(id: string): void {

    this.collectionPointId.set(id);

    this.volunteerId.set('');

    this.quantity.set(1);

    this.error.set('');

  }


  // Volunteer selection

  selectVolunteer(id: string): void {

    this.volunteerId.set(id);

    this.quantity.set(1);

    this.error.set('');

  }


  // Set maximum claimable quantity

  useMaximum(): void {

    if (this.maxQuantity() > 0) {

      this.quantity.set(
        this.maxQuantity()
      );

    }

  }


  // Claim delivery

  async claimDelivery(): Promise<void> {

    if (!this.canClaim()) {

      this.error.set(
        'Please select valid delivery details and quantity.'
      );

      return;

    }

    const itemType = this.selectedItemType();

    if (!itemType) return;

    this.saving.set(true);

    this.error.set('');

    this.message.set('');

    const payload: DeliveryClaim = {

      volunteerId: this.volunteerId(),

      collectionPointId:
        this.collectionPointId(),

      shelterRequestId: this.shelterId(),

      itemType,

      quantity: this.quantity()

    };

    try {

      await this.service.claimDelivery(
        payload
      );

      this.showForm.set(false);

      this.resetForm();

      this.message.set(
        'Delivery claimed successfully!'
      );

      await this.refreshData();

    } catch (error) {

      if (

        error instanceof HttpErrorResponse &&

        error.status === 409

      ) {

        await this.refreshData();

        this.error.set(

          'Inventory, shelter demand or volunteer ' +

          'availability has changed. Please review ' +

          'the updated details and try again.'

        );

      } else {

        this.error.set(
          getApiError(error)
        );

      }

    } finally {

      this.saving.set(false);

    }

  }


  // Status CSS class

  getStatusClass(status: string): string {

    return status

      .toLowerCase()

      .replace(/\s+/g, '-');

  }


  // Open delivery action confirmation modal

  openAction(

    delivery: Delivery,

    action: DeliveryActionType

  ): void {

    if (

      this.processingDeliveryId() ||

      this.saving() ||

      this.refreshing() ||

      this.showForm() ||

      this.selectedDelivery()

    ) {

      return;

    }

    this.selectedDelivery.set(delivery);

    this.selectedAction.set(action);

    this.actionError.set('');

    this.message.set('');

  }


  // Close action confirmation modal

  closeAction(): void {

    if (this.processingDeliveryId()) {

      return;

    }

    this.selectedDelivery.set(null);

    this.selectedAction.set(null);

    this.actionError.set('');

  }


  // Execute selected delivery action

  async confirmAction(): Promise<void> {

    if (!this.canConfirmAction()) {

      return;

    }

    const delivery = this.selectedDelivery();

    const action = this.selectedAction();

    if (!delivery || !action) {

      return;

    }

    this.processingDeliveryId.set(delivery.id);

    this.actionError.set('');

    this.message.set('');

    try {

      switch (action) {

        // Confirm pickup

        case 'pickup':

          await this.service.confirmPickup(

            delivery.id,

            delivery.version

          );

          this.message.set(
            'Pickup confirmed successfully!'
          );

          break;


        // Confirm delivery

        case 'complete':

          await this.service.confirmDelivery(

            delivery.id,

            delivery.version

          );

          this.message.set(
            'Delivery completed successfully!'
          );

          break;


        // Cancel claim

        case 'cancel':

          await this.service.cancelDelivery(

            delivery.id,

            delivery.version

          );

          this.message.set(
            'Delivery claim cancelled successfully!'
          );

          break;

      }

      this.selectedDelivery.set(null);

      this.selectedAction.set(null);

      await this.refreshData();

    } catch (error) {

      if (

        error instanceof HttpErrorResponse &&

        error.status === 409

      ) {

        await this.refreshData();

        const latestDelivery =
          this.service.deliveries().find(

            item => item.id === delivery.id

          );

        if (latestDelivery) {

          this.selectedDelivery.set(latestDelivery);

        }

        this.actionError.set(

          getApiError(error) +

          ' Review the latest delivery details.'

        );

      } else {

        this.actionError.set(
          getApiError(error)
        );

      }

    } finally {

      this.processingDeliveryId.set(null);

    }

  }


  // Validate whether an action is permitted

  canConfirmAction(): boolean {

    const delivery = this.selectedDelivery();

    const action = this.selectedAction();

    if (

      !delivery ||

      !action ||

      this.processingDeliveryId() ||

      this.refreshing() ||

      this.saving()

    ) {

      return false;

    }

    if (

      action === 'pickup' ||

      action === 'cancel'

    ) {

      return delivery.status === 'Claimed';

    }

    if (action === 'complete') {

      return delivery.status === 'In Transit';

    }

    return false;

  }

}
