
import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';

import {
  from,
  switchMap,
  catchError,
  throwError
} from 'rxjs';

import { AuthService } from '../services/auth';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const auth = inject(AuthService);
  const router = inject(Router);

  const apiUrl = environment.apiUrl.replace(/\/+$/, '');

  if (
    req.url !== apiUrl &&
    !req.url.startsWith(apiUrl + '/')
  ) {
    return next(req);
  }

  return from(auth.getToken()).pipe(

    switchMap(token => {

      if (!token) {
        void router.navigateByUrl('/login');

        return throwError(
          () => new Error('Authentication required.')
        );
      }

      return next(
        req.clone({
          setHeaders: {
            Authorization: token
          }
        })
      );

    }),

    catchError(error => {

      if (error.status === 401) {

        void auth.logout()
          .catch(() => undefined)
          .finally(() => {
            void router.navigateByUrl('/login');
          });

      }

      return throwError(() => error);

    })

  );

};
