
export type VehicleType =
  | 'Walking'
  | 'Bicycle'
  | 'Bike'
  | 'Car'
  | 'Van';

export type VolunteerStatus =
  | 'Available'
  | 'Busy'
  | 'Inactive';

export type EditableVolunteerStatus =
  | 'Available'
  | 'Inactive';

export interface Volunteer {

  id: string;
  name: string;
  phone: string;
  location: string;
  vehicleType: VehicleType;
  capacity: number;
  status: VolunteerStatus;
  version: number;
  createdAt: string;
  updatedAt: string;

}

export interface VolunteerInput {

  name: string;
  phone: string;
  location: string;
  vehicleType: VehicleType;
  capacity: number;
  status: EditableVolunteerStatus;

}

export interface VolunteerUpdate extends VolunteerInput {

  version: number;

}
