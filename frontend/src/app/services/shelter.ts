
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
  ShelterRequest,
  ShelterRequestInput,
  ShelterRequestUpdate
} from '../models/shelter.model';

import { getApiError } from '../utils/api-error';


@Injectable({
  providedIn: 'root'
})
export class ShelterService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/shelters`;

  private readonly requestState =
    signal<ShelterRequest[]>([]);

  readonly requests =
    this.requestState.asReadonly();

  readonly loading = signal(false);

  readonly error = signal('');

  private pendingRequests = 0;

  private loadSequence = 0;


  readonly activeRequests = computed(() =>
    this.requests().filter(request =>
      request.deliveredQuantity <
        request.requestedQuantity ||
      request.excessQuantity > 0
    )
  );


  readonly criticalRequests = computed(() =>
    this.activeRequests().filter(
      request => request.priority === 'Critical'
    )
  );


  readonly totalPending = computed(() =>
    this.requests().reduce(
      (sum, request) =>
        sum + this.getPendingQuantity(request),
      0
    )
  );


  readonly totalDelivered = computed(() =>
    this.requests().reduce(
      (sum, request) =>
        sum + request.deliveredQuantity,
      0
    )
  );


  constructor() {
    void this.loadRequests();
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


  // Load all shelter requests

  async loadRequests(): Promise<void> {

    const sequence = ++this.loadSequence;

    this.startLoading();
    this.error.set('');

    try {

      const requests = await firstValueFrom(

        this.http.get<ShelterRequest[]>(
          this.apiUrl
        )

      );

      if (sequence === this.loadSequence) {
        this.requestState.set(requests);
      }

    } catch (error) {

      if (sequence === this.loadSequence) {
        this.error.set(getApiError(error));
      }

    } finally {

      this.stopLoading();

    }
  }


  getPendingQuantity(
    request: ShelterRequest
  ): number {

    return request.pendingQuantity;
  }


  getStatus(
    request: ShelterRequest
  ): string {

    return request.status;
  }


  private saveRequest(
    request: ShelterRequest
  ): void {

    this.loadSequence++;

    this.requestState.update(requests => {

      const existing = requests.find(
        item => item.id === request.id
      );

      if (
        existing &&
        existing.version > request.version
      ) {
        return requests;
      }

      return [
        ...requests.filter(
          item => item.id !== request.id
        ),
        request
      ];

    });
  }


  // Create shelter request

  async addRequest(
    data: ShelterRequestInput
  ): Promise<ShelterRequest> {

    this.startLoading();
    this.error.set('');

    try {

      const request = await firstValueFrom(

        this.http.post<ShelterRequest>(
          this.apiUrl,
          data
        )

      );

      this.saveRequest(request);

      return request;

    } catch (error) {

      this.error.set(getApiError(error));
      throw error;

    } finally {

      this.stopLoading();

    }
  }


  // Update shelter request

  async updateRequest(
    id: string,
    data: ShelterRequestInput,
    version: number
  ): Promise<ShelterRequest> {

    const payload: ShelterRequestUpdate = {
      ...data,
      version
    };

    this.startLoading();
    this.error.set('');

    try {

      const request = await firstValueFrom(

        this.http.put<ShelterRequest>(
          `${this.apiUrl}/${encodeURIComponent(id)}`,
          payload
        )

      );

      this.saveRequest(request);

      return request;

    } catch (error) {

      if (
        error instanceof HttpErrorResponse &&
        error.status === 409
      ) {

        // Fetch the latest backend data.
        await this.loadRequests();

      }

      this.error.set(getApiError(error));

      throw error;

    } finally {

      this.stopLoading();

    }
  }

}
