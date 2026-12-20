import {
  Component,
  computed,
  inject,
  signal,
  OnInit
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { FormsModule } from '@angular/forms';

import {
  LucideAngularModule,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  X,
  Truck,
  History
} from 'lucide-angular';

import {
  ReassignmentService
} from '../../services/reassignment';

import {
  ShelterService
} from '../../services/shelter';

import {
  DeliveryService
} from '../../services/delivery';

import {
  VolunteerService
} from '../../services/volunteer';

import {
  ReassignmentAlert,
  ShelterRecommendation
} from '../../models/reassignment.model';

import {
  getApiError
} from '../../utils/api-error';


@Component({

  selector: 'app-reassignment',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule
  ],

  templateUrl: './reassignment.html',

  styleUrl: './reassignment.scss'

})
export class Reassignment implements OnInit {

  readonly service = inject(ReassignmentService);

  private readonly shelterService =
    inject(ShelterService);

  private readonly deliveryService =
    inject(DeliveryService);

  private readonly volunteerService =
    inject(VolunteerService);


  readonly alertIcon = AlertTriangle;
  readonly arrowRight = ArrowRight;
  readonly refreshIcon = RefreshCw;
  readonly closeIcon = X;
  readonly truckIcon = Truck;
  readonly historyIcon = History;


  readonly loading = signal(false);

  readonly saving = signal(false);

  readonly error = signal('');

  readonly message = signal('');

  readonly showHistory = signal(false);

  readonly selectedAlert =
    signal<ReassignmentAlert | null>(null);

  readonly recommendations =
    signal<ShelterRecommendation[]>([]);

  readonly deliveryId = signal('');

  readonly targetId = signal('');

  readonly quantity = signal(1);


  readonly totalExcess = computed(() =>

    this.service.alerts().reduce(
      (sum, alert) => sum + alert.excessQuantity,
      0
    )

  );


  readonly selectedDelivery = computed(() =>

    this.selectedAlert()?.affectedDeliveries.find(

      delivery =>
        delivery.deliveryId === this.deliveryId()

    ) ?? null

  );


  readonly selectedTarget = computed(() =>

    this.recommendations().find(

      target =>
        target.shelterRequestId === this.targetId()

    ) ?? null

  );


  readonly maxQuantity = computed(() => {

    const alert = this.selectedAlert();

    const delivery = this.selectedDelivery();

    const target = this.selectedTarget();

    if (!alert || !delivery || !target) {
      return 0;
    }

    return Math.min(

      alert.excessQuantity,

      delivery.quantity,

      delivery.suggestedReassignmentQuantity,

      target.pendingQuantity

    );

  });


  readonly canReassign = computed(() =>

    !this.saving()

    && !this.loading()

    && !!this.selectedDelivery()

    && !!this.selectedTarget()

    && Number.isSafeInteger(this.quantity())

    && this.quantity() > 0

    && this.quantity() <= this.maxQuantity()

  );


  ngOnInit(): void {

    void this.refresh();

  }


  async refresh(): Promise<void> {

    if (this.loading() || this.saving()) {
      return;
    }

    this.loading.set(true);

    this.error.set('');

    try {

      await Promise.all([

        this.service.loadAlerts(),

        this.service.loadHistory()

      ]);

    } catch (error) {

      this.error.set(getApiError(error));

    } finally {

      this.loading.set(false);

    }

  }


  async openReassignment(
    alert: ReassignmentAlert
  ): Promise<void> {

    if (this.loading() || this.saving()) {
      return;
    }

    this.error.set('');

    this.message.set('');

    this.recommendations.set([]);

    this.deliveryId.set('');

    this.targetId.set('');

    this.quantity.set(1);

    this.selectedAlert.set(alert);

    this.loading.set(true);

    try {

      const result =
        await this.service.getRecommendations(
          alert.shelterRequestId
        );

      this.recommendations.set(
        result.recommendations
      );

    } catch (error) {

      this.error.set(getApiError(error));

    } finally {

      this.loading.set(false);

    }

  }


  closeModal(): void {

    if (this.saving() || this.loading()) {
      return;
    }

    this.selectedAlert.set(null);

    this.error.set('');

  }


  selectDelivery(id: string): void {

    this.deliveryId.set(id);

    this.targetId.set('');

    this.quantity.set(1);

  }


  selectTarget(id: string): void {

    this.targetId.set(id);

    this.quantity.set(
      Math.max(1, this.maxQuantity())
    );

  }


  useMaximum(): void {

    this.quantity.set(this.maxQuantity());

  }


  async confirmReassignment(): Promise<void> {

    if (!this.canReassign()) {
      return;
    }

    const alert = this.selectedAlert();

    const delivery = this.selectedDelivery();

    const target = this.selectedTarget();

    if (!alert || !delivery || !target) {
      return;
    }

    this.saving.set(true);

    this.error.set('');

    this.message.set('');

    try {

      const result = await this.service.reassign({

        deliveryId: delivery.deliveryId,

        targetShelterId: target.shelterRequestId,

        quantity: this.quantity(),

        deliveryVersion: delivery.version,

        sourceShelterVersion: alert.shelterVersion,

        targetShelterVersion: target.version

      });

      this.selectedAlert.set(null);

      this.message.set(

        `${result.quantity} ${alert.itemType}(s) ` +
        `successfully reassigned to ${target.shelterName}.`

      );

      try {

        await Promise.all([

          this.service.loadAlerts(),

          this.service.loadHistory(),

          this.shelterService.loadRequests(),

          this.deliveryService.loadDeliveries(),

          this.volunteerService.loadVolunteers()

        ]);

      } catch {

        this.error.set(
          'Reassignment succeeded. Refresh to see the latest data.'
        );

      }

    } catch (error) {

      this.selectedAlert.set(null);

      this.error.set(

        getApiError(error) +
        ' Refresh the alerts before trying again.'

      );

    } finally {

      this.saving.set(false);

    }

  }

}