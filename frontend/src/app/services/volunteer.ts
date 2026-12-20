
import {
  Injectable,
  inject,
  signal,
  computed
} from '@angular/core';

import {
  HttpClient,
  HttpErrorResponse
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  Volunteer,
  VolunteerInput,
  VolunteerUpdate
} from '../models/volunteer.model';

import { getApiError } from '../utils/api-error';

@Injectable({
  providedIn: 'root'
})
export class VolunteerService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/volunteers`;

  private readonly volunteerState =
    signal<Volunteer[]>([]);

  readonly volunteers =
    this.volunteerState.asReadonly();

  readonly loading = signal(false);
  readonly error = signal('');

  private loadSequence = 0;

  // Summary statistics

  readonly totalVolunteers = computed(() =>
    this.volunteers().length
  );

  readonly availableVolunteers = computed(() =>
    this.volunteers().filter(
      v => v.status === 'Available'
    )
  );

  readonly busyVolunteers = computed(() =>
    this.volunteers().filter(
      v => v.status === 'Busy'
    )
  );

  readonly inactiveVolunteers = computed(() =>
    this.volunteers().filter(
      v => v.status === 'Inactive'
    )
  );

  readonly totalCapacity = computed(() =>
    this.availableVolunteers().reduce(
      (sum, v) => sum + v.capacity,
      0
    )
  );

  constructor() {
    void this.loadVolunteers();
  }

  // Load volunteers

  async loadVolunteers(): Promise<void> {

    const sequence = ++this.loadSequence;

    this.loading.set(true);
    this.error.set('');

    try {

      const volunteers = await firstValueFrom(
        this.http.get<Volunteer[]>(this.apiUrl)
      );

      if (sequence === this.loadSequence) {
        this.volunteerState.set(volunteers);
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

  // Register volunteer

  async addVolunteer(
    data: VolunteerInput
  ): Promise<Volunteer> {

    const volunteer = await firstValueFrom(
      this.http.post<Volunteer>(
        this.apiUrl,
        data
      )
    );

    await this.loadVolunteers();

    return volunteer;

  }

  // Update volunteer

  async updateVolunteer(
    id: string,
    data: VolunteerInput,
    version: number
  ): Promise<Volunteer> {

    const payload: VolunteerUpdate = {
      ...data,
      version
    };

    try {

      const volunteer = await firstValueFrom(
        this.http.put<Volunteer>(
          `${this.apiUrl}/${encodeURIComponent(id)}`,
          payload
        )
      );

      await this.loadVolunteers();

      return volunteer;

    } catch (error) {

      if (
        error instanceof HttpErrorResponse &&
        error.status === 409
      ) {
        await this.loadVolunteers();
      }

      throw error;

    }

  }

  // Get volunteer by ID

  async getVolunteer(
    id: string
  ): Promise<Volunteer> {

    return firstValueFrom(
      this.http.get<Volunteer>(
        `${this.apiUrl}/${encodeURIComponent(id)}`
      )
    );

  }

}
