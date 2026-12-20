
import { ItemType } from './inventory.model';

export type Priority =
  | 'Critical'
  | 'High'
  | 'Medium'
  | 'Low';


export interface ShelterRequest {

  id: string;

  name: string;
  address: string;
  contact: string;

  itemType: ItemType;

  requestedQuantity: number;
  allocatedQuantity: number;
  deliveredQuantity: number;

  pendingQuantity: number;
  excessQuantity: number;

  priority: Priority;
  status: string;

  version: number;

  createdAt: string;
  updatedAt: string;
}


export interface ShelterRequestInput {

  name: string;
  address: string;
  contact: string;

  itemType: ItemType;

  requestedQuantity: number;
  priority: Priority;
}


export interface ShelterRequestUpdate
  extends ShelterRequestInput {

  version: number;
}
