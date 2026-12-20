import { TestBed } from '@angular/core/testing';

import { Reassignment } from './reassignment';

describe('Reassignment', () => {
  let service: Reassignment;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Reassignment);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
