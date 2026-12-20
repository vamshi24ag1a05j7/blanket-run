
import {
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';

import { CommonModule } from '@angular/common';

import { FormsModule } from '@angular/forms';

import {
  LucideAngularModule,
  Sparkles,
  House,
  Package,
  Truck,
  Users,
  RefreshCw,
  ArrowRight,
  CheckCircle,
  X,
  Info
} from 'lucide-angular';

import {
  SmartMatchService
} from '../../services/smart-match';

import {
  DeliveryService
} from '../../services/delivery';

import {
  InventoryService
} from '../../services/inventory';

import {
  ShelterService
} from '../../services/shelter';

import {
  VolunteerService
} from '../../services/volunteer';

import {
  SmartMatch
} from '../../models/smart-match.model';

import {
  getApiError
} from '../../utils/api-error';


@Component({

  selector: 'app-smart-match',

  standalone: true,

  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule
  ],

  templateUrl: './smart-match.html',

  styleUrl: './smart-match.scss'

})
export class SmartMatchPage implements OnInit {

  private readonly smartMatchService =
    inject(SmartMatchService);

  private readonly deliveryService =
    inject(DeliveryService);

  private readonly inventoryService =
    inject(InventoryService);

  private readonly shelterService =
    inject(ShelterService);

  private readonly volunteerService =
    inject(VolunteerService);


  readonly sparkles = Sparkles;
  readonly house = House;
  readonly packageIcon = Package;
  readonly truck = Truck;
  readonly users = Users;
  readonly refreshIcon = RefreshCw;
  readonly arrowRight = ArrowRight;
  readonly checkCircle = CheckCircle;
  readonly closeIcon = X;
  readonly infoIcon = Info;


  readonly matches = signal<SmartMatch[]>([]);

  readonly totalMatches = signal(0);

  readonly generatedAt = signal('');

  readonly loading = signal(false);

  readonly saving = signal(false);

  readonly error = signal('');

  readonly message = signal('');

  readonly itemTypeFilter = signal('All');

  readonly priorityFilter = signal('All');

  readonly selectedMatch =
    signal<SmartMatch | null>(null);

  readonly expandedMatchId = signal('');

  readonly quantity = signal(1);


  readonly bestScore = computed(() =>

    this.matches()[0]?.score.totalScore ?? 0

  );


  readonly criticalMatches = computed(() =>

    this.matches().filter(

      match => match.priority === 'Critical'

    ).length

  );


  readonly matchedVolunteers = computed(() =>

    new Set(

      this.matches().map(
        match => match.volunteerId
      )

    ).size

  );


  readonly canClaim = computed(() => {

    const match = this.selectedMatch();

    return (

      !!match

      && !this.loading()

      && !this.saving()

      && Number.isSafeInteger(this.quantity())

      && this.quantity() > 0

      && this.quantity() <= match.recommendedQuantity

    );

  });


  ngOnInit(): void {

    void this.loadMatches();

  }


  async loadMatches(): Promise<void> {

    if (this.loading() || this.saving()) {
      return;
    }

    this.loading.set(true);

    this.error.set('');

    try {

      const result =
        await this.smartMatchService.getRecommendations(

          this.itemTypeFilter(),

          this.priorityFilter(),

          20

        );

      this.matches.set(result.matches);

      this.totalMatches.set(result.totalMatches);

      this.generatedAt.set(result.generatedAt);

    } catch (error) {

      this.error.set(getApiError(error));

      this.matches.set([]);

      this.totalMatches.set(0);

      this.generatedAt.set('');

    } finally {

      this.loading.set(false);

    }

  }


  changeItemType(value: string): void {

    this.itemTypeFilter.set(value);

    void this.loadMatches();

  }


  changePriority(value: string): void {

    this.priorityFilter.set(value);

    void this.loadMatches();

  }


  toggleReasons(id: string): void {

    this.expandedMatchId.set(

      this.expandedMatchId() === id
      ? ''
      : id

    );

  }


  openClaim(match: SmartMatch): void {

    if (this.loading() || this.saving()) {
      return;
    }

    this.error.set('');

    this.message.set('');

    this.selectedMatch.set(match);

    this.quantity.set(
      match.recommendedQuantity
    );

  }


  closeClaim(): void {

    if (this.saving()) {
      return;
    }

    this.selectedMatch.set(null);

  }


  async confirmClaim(): Promise<void> {

    const match = this.selectedMatch();

    if (!match || !this.canClaim()) {
      return;
    }

    this.saving.set(true);

    this.error.set('');

    this.message.set('');

    try {

      await this.deliveryService.claimDelivery({

        volunteerId: match.volunteerId,

        collectionPointId: match.collectionPointId,

        shelterRequestId: match.shelterRequestId,

        itemType: match.itemType,

        quantity: this.quantity()

      });

      this.message.set(

        `Delivery successfully claimed for ` +
        `${match.shelterName}.`

      );

      this.selectedMatch.set(null);

      await Promise.allSettled([

        this.inventoryService.loadData(),

        this.shelterService.loadRequests(),

        this.volunteerService.loadVolunteers(),

        this.deliveryService.loadDeliveries()

      ]);

    } catch (error) {

      this.error.set(

        getApiError(error) +
        ' Check Deliveries and refresh recommendations.'

      );

      this.selectedMatch.set(null);

    } finally {

      this.saving.set(false);

    }

    const claimError = this.error();

    await this.loadMatches();

    if (claimError) {
      this.error.set(claimError);
    }

  }


  getScoreClass(score: number): string {

    if (score >= 85) {
      return 'excellent';
    }

    if (score >= 70) {
      return 'good';
    }

    return 'standard';

  }

}
