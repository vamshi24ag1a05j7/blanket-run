
import {
  Injectable,
  inject,
  signal
} from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment';

import {
  ReassignmentAlert,
  ReassignmentRecommendations,
  ReassignmentInput,
  ReassignmentResult,
  ReassignmentHistory
} from '../models/reassignment.model';


@Injectable({
  providedIn: 'root'
})
export class ReassignmentService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/reassignments`;

  private readonly alertState =
    signal<ReassignmentAlert[]>([]);

  private readonly historyState =
    signal<ReassignmentHistory[]>([]);

  readonly alerts =
    this.alertState.asReadonly();

  readonly history =
    this.historyState.asReadonly();


  async loadAlerts(): Promise<void> {

    const response = await firstValueFrom(

      this.http.get<ReassignmentAlert[]>(
        `${this.apiUrl}/alerts`
      )

    );

    this.alertState.set(response);

  }


  async getRecommendations(
    shelterId: string
  ): Promise<ReassignmentRecommendations> {

    return firstValueFrom(

      this.http.get<ReassignmentRecommendations>(

        `${this.apiUrl}/recommendations/` +
        encodeURIComponent(shelterId)

      )

    );

  }


  async reassign(
    data: ReassignmentInput
  ): Promise<ReassignmentResult> {

    return firstValueFrom(

      this.http.post<ReassignmentResult>(
        this.apiUrl,
        data
      )

    );

  }


  async loadHistory(): Promise<void> {

    const response = await firstValueFrom(

      this.http.get<ReassignmentHistory[]>(
        `${this.apiUrl}/history`
      )

    );

    this.historyState.set(response);

  }

}