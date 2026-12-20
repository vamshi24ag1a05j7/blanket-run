import {
  Injectable,
  inject
} from '@angular/core';

import {
  HttpClient,
  HttpParams
} from '@angular/common/http';

import { firstValueFrom } from 'rxjs';

import {
  environment
} from '../../environments/environment';

import {
  SmartMatchResult
} from '../models/smart-match.model';


@Injectable({
  providedIn: 'root'
})
export class SmartMatchService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/smart-match`;


  async getRecommendations(

    itemType: string = 'All',

    priority: string = 'All',

    limit: number = 20

  ): Promise<SmartMatchResult> {

    let params = new HttpParams()
      .set('limit', limit.toString());

    if (itemType !== 'All') {

      params = params.set(
        'itemType',
        itemType
      );

    }

    if (priority !== 'All') {

      params = params.set(
        'priority',
        priority
      );

    }

    return firstValueFrom(

      this.http.get<SmartMatchResult>(

        `${this.apiUrl}/recommendations`,

        { params }

      )

    );

  }

}