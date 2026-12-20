import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Reassignment } from './reassignment';

describe('Reassignment', () => {
  let component: Reassignment;
  let fixture: ComponentFixture<Reassignment>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Reassignment]
    })
    .compileComponents();

    fixture = TestBed.createComponent(Reassignment);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
